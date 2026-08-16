import { prisma } from "../../lib/prisma";
import { serializeMessage } from "../../shared/bigIntoNumber";

import { SendMessageInput, UpdateMessageInput } from "./messages.types";

export class MessageService {
  /**
   * Send message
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

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: userId,
        type: input.type,
        content: input.content ?? null,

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

      include: {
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
      },
    });

    return serializeMessage(message);
  }

  /**
   * Get messages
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

      include: {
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
      },

      orderBy: {
        createdAt: "asc",
      },
    });

    return serializeMessage(messages);
  }

  /**
   * Update message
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

    if (existingMessage.deletedAt) {
      throw new Error("Deleted messages cannot be edited");
    }

    const message = await prisma.message.update({
      where: {
        id: messageId,
      },

      data: {
        content: input.content,
        editedAt: new Date(),
      },

      include: {
        sender: {
          select: {
            id: true,
            username: true,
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
      },
    });

    return serializeMessage(message);
  }

  /**
   * Delete message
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
}
