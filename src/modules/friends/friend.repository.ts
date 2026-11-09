import { prisma } from "../../lib/prisma";

export class FriendRepository {
    async findUserById(userId: string) {
        return prisma.user.findUnique({
            where: {
                id: userId,
            },
            select: {
                id: true,
                username: true,
                status: true,
                profile: {
                    select: {
                        displayName: true,
                        avatarUrl: true,
                    },
                },
            },
        });
    }

    async findFriendship(
        userId: string,
        otherUserId: string,
    ) {
        return prisma.friendship.findFirst({
            where: {
                OR: [
                    {
                        requesterId: userId,
                        addresseeId: otherUserId,
                    },
                    {
                        requesterId: otherUserId,
                        addresseeId: userId,
                    },
                ],
            },
        });
    }

    async areFriends(
        userId: string,
        otherUserId: string,
    ): Promise<boolean> {
        const friendship = await prisma.friendship.findFirst({
            where: {
                status: "ACCEPTED",
                OR: [
                    {
                        requesterId: userId,
                        addresseeId: otherUserId,
                    },
                    {
                        requesterId: otherUserId,
                        addresseeId: userId,
                    },
                ],
            },
            select: {
                id: true,
            },
        });

        return !!friendship;
    }

    async findPendingRequest(
        requesterId: string,
        addresseeId: string,
    ) {
        return prisma.friendship.findFirst({
            where: {
                requesterId,
                addresseeId,
                status: "PENDING",
            },
        });
    }

    async createFriendRequest(
        requesterId: string,
        addresseeId: string,
    ) {
        return prisma.friendship.create({
            data: {
                requesterId,
                addresseeId,
                status: "PENDING",
            },
            include: {
                requester: {
                    select: {
                        id: true,
                        username: true,
                        profile: {
                            select: {
                                displayName: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
                addressee: {
                    select: {
                        id: true,
                        username: true,
                        profile: {
                            select: {
                                displayName: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
            },
        });
    }

    async getIncomingFriendRequests(userId: string) {
        return prisma.friendship.findMany({
            where: {
                addresseeId: userId,
                status: "PENDING",
            },
            orderBy: {
                createdAt: "desc",
            },
            include: {
                requester: {
                    select: {
                        id: true,
                        username: true,
                        profile: {
                            select: {
                                displayName: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
            },
        });
    }

    async findPendingRequestById(requestId: string) {
        return prisma.friendship.findFirst({
            where: {
                id: requestId,
                status: "PENDING",
            },
        });
    }



    async getSentFriendRequests(userId: string) {
        return prisma.friendship.findMany({
            where: {
                requesterId: userId,
                status: "PENDING",
            },
            orderBy: {
                createdAt: "desc",
            },
            include: {
                addressee: {
                    select: {
                        id: true,
                        username: true,
                        status: true,
                        profile: {
                            select: {
                                displayName: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
            },
        });
    }



    async acceptFriendRequest(requestId: string) {
        return prisma.friendship.update({
            where: {
                id: requestId,
            },
            data: {
                status: "ACCEPTED",
            },
            include: {
                requester: {
                    select: {
                        id: true,
                        username: true,
                        profile: {
                            select: {
                                displayName: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
                addressee: {
                    select: {
                        id: true,
                        username: true,
                        profile: {
                            select: {
                                displayName: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
            },
        });
    }

    async cancelFriendRequest(requestId: string) {
        return prisma.friendship.delete({
            where: {
                id: requestId,
            },
        });
    }
}