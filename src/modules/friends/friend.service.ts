import { prisma } from "../../lib/prisma";
import { FriendRepository } from "./friend.repository";

const friendRepository = new FriendRepository();

export class FriendService {
    async sendFriendRequest(
        requesterId: string,
        addresseeId: string,
    ) {
        if (requesterId === addresseeId) {
            throw new Error(
                "You cannot send a friend request to yourself",
            );
        }

        const user =
            await friendRepository.findUserById(addresseeId);

        if (!user) {
            throw new Error("User not found");
        }

        const existingFriendship =
            await friendRepository.findFriendship(
                requesterId,
                addresseeId,
            );

        if (existingFriendship) {
            switch (existingFriendship.status) {
                case "ACCEPTED":
                    throw new Error("You are already friends");

                case "PENDING":
                    throw new Error(
                        "Friend request already exists",
                    );

                case "BLOCKED":
                    throw new Error(
                        "You cannot send a friend request to this user",
                    );

                case "REJECTED":
                    throw new Error(
                        "You cannot send another request yet",
                    );
            }
        }

        return friendRepository.createFriendRequest(
            requesterId,
            addresseeId,
        );
    }

    async getFriendRequests(userId: string) {
        return friendRepository.getIncomingFriendRequests(
            userId,
        );
    }
    async getFriendRequestById(requestId: string) {
        return friendRepository.findPendingRequestById(
            requestId,
        );
    }

    async getSentFriendRequests(userId: string) {
        return friendRepository.getSentFriendRequests(userId);
    }

    async acceptFriendRequest(
        userId: string,
        requestId: string,
    ) {
        const request =
            await friendRepository.findPendingRequestById(
                requestId,
            );

        if (!request) {
            throw new Error("Friend request not found");
        }

        if (request.status !== "PENDING") {
            throw new Error(
                "Friend request is no longer pending",
            );
        }

        // Only receiver can accept
        if (request.addresseeId !== userId) {
            throw new Error(
                "You are not allowed to accept this friend request",
            );
        }

        /**
         * Accept friendship
         */
        const friendship =
            await friendRepository.acceptFriendRequest(
                requestId,
            );

        /**
         * Automatically create DIRECT conversation
         */
        const existingConversation =
            await prisma.conversation.findFirst({
                where: {
                    type: "DIRECT",

                    AND: [
                        {
                            members: {
                                some: {
                                    userId: request.requesterId,
                                },
                            },
                        },
                        {
                            members: {
                                some: {
                                    userId: request.addresseeId,
                                },
                            },
                        },
                    ],
                },
            });

        let conversation = existingConversation;

        if (!conversation) {
            conversation =
                await prisma.conversation.create({
                    data: {
                        type: "DIRECT",

                        members: {
                            create: [
                                {
                                    userId: request.requesterId,
                                    role: "MEMBER",
                                },
                                {
                                    userId: request.addresseeId,
                                    role: "MEMBER",
                                },
                            ],
                        },
                    },

                    include: {
                        members: {
                            include: {
                                user: {
                                    include: {
                                        profile: true,
                                    },
                                },
                            },
                        },
                    },
                });
        }

        return {
            friendship,
            conversation,
        };
    }

    async cancelFriendRequest(
        userId: string,
        requestId: string,
    ) {
        const request =
            await friendRepository.findPendingRequestById(
                requestId,
            );

        if (!request) {
            throw new Error("Friend request not found");
        }

        if (request.status !== "PENDING") {
            throw new Error(
                "Friend request is no longer pending",
            );
        }

        // Both requester and addressee can remove
        // a pending friend request.
        if (
            request.requesterId !== userId &&
            request.addresseeId !== userId
        ) {
            throw new Error(
                "You are not allowed to remove this friend request",
            );
        }

        return friendRepository.cancelFriendRequest(
            requestId,
        );
    }
}