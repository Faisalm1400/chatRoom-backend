import { prisma } from "../../lib/prisma";
import { serializeMessage } from "../../shared/bigIntoNumber";

import { SendMessageInput, UpdateMessageInput } from "./messages.types";

export class MessageService {
  private readonly MESSAGE_LIFETIME_DAYS = 7;

  private readonly ALLOWED_DELETE_AFTER_READ_MINUTES = [
    5, 10, 30, 60, 300, 1440,
  ];

  private readonly messageInclude = {
    sender: {
      select: {
        id: true,
        username: true,
        email: true,
        status: true,

        profile: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    },

    attachments: true,
    reactions: true,
  } as const;

  /**
   * Get absolute 7-day expiration.
   */
  private getMessageDeleteAt(): Date {
    return new Date(
      Date.now() + this.MESSAGE_LIFETIME_DAYS * 24 * 60 * 60 * 1000,
    );
  }

  /**
   * Calculate delete-after-read timestamp.
   */
  private getDeleteAfterReadAt(minutes: number): Date {
    return new Date(Date.now() + minutes * 60 * 1000);
  }

  private getEarlierDate(first: Date, second: Date): Date {
    return first <= second ? first : second;
  }

  /**
   * Validate conversation delete timer.
   */
  private validateDeleteAfterReadMinutes(minutes: number): void {
    if (!this.ALLOWED_DELETE_AFTER_READ_MINUTES.includes(minutes)) {
      throw new Error(
        "Invalid delete timer. Allowed values: 5, 10, 30, 60, 300, 1440 minutes",
      );
    }
  }

  /**
   * Send message.
   */
  async sendMessage(
    userId: string,
    conversationId: string,
    input: SendMessageInput,
  ) {
    const membership = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new Error("You are not a member of this conversation");
    }

    const deleteAt = this.getMessageDeleteAt();

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: userId,

        type: input.type,

        content: input.content ?? null,

        deleteAt,

        deleteAfterReadAt: null,

        ...(input.attachment && {
          attachments: {
            create: {
              fileUrl: input.attachment.url,

              fileName: input.attachment.fileName,

              mimeType: input.attachment.mimeType,

              fileSize: BigInt(input.attachment.size),

              width: input.attachment.width ?? null,

              height: input.attachment.height ?? null,
            },
          },
        }),
      },

      include: this.messageInclude,
    });

    return serializeMessage(message);
  }

  /**
   * Get conversation messages.
   */
  async getMessages(userId: string, conversationId: string) {
    const membership = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new Error("You are not a member of this conversation");
    }

    const messages = await prisma.message.findMany({
      where: {
        conversationId,
      },

      include: this.messageInclude,

      orderBy: {
        createdAt: "asc",
      },
    });

    return serializeMessage(messages);
  }

  /**
   * Mark a message as read.
   *
   * IMPORTANT:
   *
   * The delete timer comes from the conversation.
   *
   * Example:
   *
   * conversation.deleteAfterReadMinutes = 5
   *
   * Last recipient reads message at 10:00
   *
   * deleteAfterReadAt = 10:05
   */
  async markMessageAsRead(
    userId: string,
    messageId: string,
    conversationId: string,
  ) {
    const message = await prisma.message.findUnique({
      where: {
        id: messageId,
      },

      include: {
        conversation: {
          select: {
            id: true,
            deleteAfterReadMinutes: true,
          },
        },
      },
    });

    if (!message) {
      throw new Error("Message not found");
    }

    /**
     * Make sure the message actually belongs
     * to the conversation the client claims.
     */
    if (message.conversationId !== conversationId) {
      throw new Error("Message does not belong to this conversation");
    }

    /**
     * Make sure the current user belongs
     * to this conversation.
     */
    const membership = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId: message.conversationId,
          userId,
        },
      },

      include: {
        lastReadMessage: {
          select: {
            id: true,
            createdAt: true,
          },
        },
      },
    });

    if (!membership) {
      throw new Error("You are not a member of this conversation");
    }

    /**
     * Sender does not need to mark their
     * own message as read.
     */
    if (message.senderId === userId) {
      return {
        conversationId: message.conversationId,

        data: {
          messageId,
          read: true,
          allMembersRead: await this.haveAllMembersReadMessage(messageId),
          deleteAfterReadAt: message.deleteAfterReadAt,
        },
      };
    }

    /**
     * Only move the read cursor forward.
     */
    const shouldUpdateLastRead =
      !membership.lastReadMessage ||
      membership.lastReadMessage.createdAt < message.createdAt;

    if (shouldUpdateLastRead) {
      await prisma.conversationMember.update({
        where: {
          conversationId_userId: {
            conversationId: message.conversationId,
            userId,
          },
        },

        data: {
          lastReadMessageId: messageId,
        },
      });
    }

    /**
     * Check whether all recipients have
     * read this message.
     */
    const allMembersRead = await this.haveAllMembersReadMessage(messageId);

    /**
     * Not everyone has read it yet.
     */
    if (!allMembersRead) {
      return {
        conversationId: message.conversationId,

        data: {
          messageId,
          read: true,
          allMembersRead: false,
          deleteAfterReadAt: message.deleteAfterReadAt,
        },
      };
    }

    /**
     * Timer already exists.
     */
    if (message.deleteAfterReadAt) {
      return {
        conversationId: message.conversationId,

        data: {
          messageId,
          read: true,
          allMembersRead: true,
          deleteAfterReadAt: message.deleteAfterReadAt,
        },
      };
    }

    /**
     * Everyone has read the message.
     *
     * Start the conversation timer.
     */
    const deleteAfterReadAt = this.getDeleteAfterReadAt(
      message.conversation.deleteAfterReadMinutes,
    );

    /**
     * Respect the absolute 7-day lifetime.
     */
    const finalDeleteAfterReadAt = message.deleteAt
      ? this.getEarlierDate(deleteAfterReadAt, message.deleteAt)
      : deleteAfterReadAt;

    /**
     * Only set the timer if another request
     * hasn't already set it.
     *
     * This helps prevent duplicate timer
     * creation when multiple users read
     * the message at nearly the same time.
     */
    const updatedMessage = await prisma.message.updateMany({
      where: {
        id: messageId,
        deleteAfterReadAt: null,
      },

      data: {
        deleteAfterReadAt: finalDeleteAfterReadAt,
      },
    });

    /**
     * Another request may have won the race.
     * Read the current database value.
     */
    const currentMessage = await prisma.message.findUnique({
      where: {
        id: messageId,
      },

      select: {
        deleteAfterReadAt: true,
      },
    });

    return {
      conversationId: message.conversationId,

      data: {
        messageId,
        read: true,
        allMembersRead: true,
        deleteAfterReadAt: currentMessage?.deleteAfterReadAt ?? null,
      },
    };
  }

  /**
   * Check whether every recipient has
   * read the message.
   *
   * The sender is excluded.
   */
  async haveAllMembersReadMessage(messageId: string) {
    const message = await prisma.message.findUnique({
      where: {
        id: messageId,
      },

      select: {
        id: true,
        conversationId: true,
        senderId: true,
        createdAt: true,
      },
    });

    if (!message) {
      return false;
    }

    /**
     * Get all recipients.
     *
     * Sender is excluded.
     */
    const recipients = await prisma.conversationMember.findMany({
      where: {
        conversationId: message.conversationId,

        userId: {
          not: message.senderId,
        },
      },

      select: {
        userId: true,

        lastReadMessage: {
          select: {
            id: true,
            createdAt: true,
          },
        },
      },
    });

    /**
     * If there are no recipients,
     * everyone has technically read it.
     */
    if (recipients.length === 0) {
      return true;
    }

    /**
     * Every recipient must have a read
     * position at this message or later.
     */
    return recipients.every((recipient) => {
      const lastRead = recipient.lastReadMessage;

      if (!lastRead) {
        return false;
      }

      return lastRead.createdAt >= message.createdAt;
    });
  }

  /**
   * Update message.
   */
  async updateMessage(
    userId: string,
    messageId: string,
    input: UpdateMessageInput,
  ) {
    const existingMessage = await prisma.message.findUnique({
      where: {
        id: messageId,
      },
    });

    if (!existingMessage) {
      throw new Error("Message not found");
    }

    if (existingMessage.senderId !== userId) {
      throw new Error("You can only edit your own messages");
    }

    const now = new Date();

    if (existingMessage.deleteAt && existingMessage.deleteAt <= now) {
      throw new Error("Message has expired and cannot be edited");
    }

    if (
      existingMessage.deleteAfterReadAt &&
      existingMessage.deleteAfterReadAt <= now
    ) {
      throw new Error("Message has expired and cannot be edited");
    }

    const message = await prisma.message.update({
      where: {
        id: messageId,
      },

      data: {
        content: input.content,
        editedAt: now,
      },

      include: this.messageInclude,
    });

    return serializeMessage(message);
  }

  /**
   * Manually delete message.
   */
  async deleteMessage(userId: string, messageId: string) {
    const message = await prisma.message.findUnique({
      where: {
        id: messageId,
      },
    });

    if (!message) {
      throw new Error("Message not found");
    }

    if (message.senderId !== userId) {
      throw new Error("You can only delete your own messages");
    }

    await prisma.message.delete({
      where: {
        id: messageId,
      },
    });

    return {
      id: messageId,
      deleted: true,
    };
  }

  /**
   * Automatically delete expired messages.
   *
   * There are two expiration conditions:
   *
   * 1. deleteAt
   *    -> absolute 7-day limit.
   *
   * 2. deleteAfterReadAt
   *    -> conversation timer after everyone
   *       has read the message.
   */
  async autoDeleteExpiredMessages() {
    const now = new Date();

    /**
     * First delete messages that reached
     * their absolute 7-day expiration.
     */
    const result = await prisma.message.deleteMany({
      where: {
        OR: [
          {
            deleteAt: {
              lte: now,
            },
          },
          {
            deleteAfterReadAt: {
              lte: now,
            },
          },
        ],
      },
    });

    return {
      deletedCount: result.count,
    };
  }
}
