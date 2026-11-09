import type { Server, Socket } from "socket.io";
import { FriendService } from "../../modules/friends/friend.service";

const friendService = new FriendService();

export const registerFriendEvents = (
    io: Server,
    socket: Socket,
) => {
    const userId = socket.data.userId;

    /**
    
    * Send friend request
    *
    * Client emits:
    * friend:request:send
    *
    * Payload:
    * {
    * addresseeId: string
    * }
      */
    socket.on(
        "friend:request:send",
        async ({ addresseeId }) => {
            try {
                if (!addresseeId) {
                    socket.emit("friend:error", {
                        message: "Addressee ID is required",
                    });


                    return;


                }

                const friendship =
                    await friendService.sendFriendRequest(
                        userId,
                        addresseeId,
                    );

                /**
                * Notify receiver
                */
                io.to(`user:${addresseeId}`).emit(
                    "friend:request:new",
                    {
                        friendship,
                    },
                );

                /**
                * Confirm success to sender
                */
                socket.emit("friend:request:sent", {
                    friendship,
                });
            } catch (error) {
                console.error(
                    "Failed to send friend request:",
                    error,
                );

                socket.emit("friend:error", {
                    message:
                        error instanceof Error
                            ? error.message
                            : "Failed to send friend request",
                });
            }
        },
    );

    /**
    
    * Accept friend request
    *
    * Client emits:
    * friend:request:accept
    *
    * Payload:
    * {
    * requestId: string
    * }
      */
    socket.on(
        "friend:request:accept",
        async ({ requestId }) => {
            try {
                if (!requestId) {
                    socket.emit("friend:error", {
                        message: "Request ID is required",
                    });


                    return;


                }

                const result =
                    await friendService.acceptFriendRequest(
                        userId,
                        requestId,
                    );

                const {
                    friendship,
                    conversation,
                } = result;

                const payload = {
                    friendship,
                    conversation,
                };

                /**
                * Notify requester
                */
                io.to(
                    `user:${friendship.requesterId}`,
                ).emit(
                    "friend:request:accepted",
                    payload,
                );

                /**
                * Notify addressee
                *
                * The newly-created conversation
                * will appear immediately for both users.
                */
                io.to(
                    `user:${friendship.addresseeId}`,
                ).emit(
                    "friend:request:accepted",
                    payload,
                );
            } catch (error) {
                console.error(
                    "Failed to accept friend request:",
                    error,
                );

                socket.emit("friend:error", {
                    message:
                        error instanceof Error
                            ? error.message
                            : "Failed to accept friend request",
                });
            }
        },
    );

    /**
    
    * Cancel friend request
    *
    * Client emits:
    * friend:request:cancel
    *
    * Payload:
    * {
    * requestId: string
    * }
      */
    socket.on(
        "friend:request:cancel",
        async ({ requestId }) => {
            try {
                if (!requestId) {
                    socket.emit("friend:error", {
                        message: "Request ID is required",
                    });


                    return;


                }

                /**
                * Get request first so we know
                * who the receiver is.
                */
                const request =
                    await friendService.getFriendRequestById(
                        requestId,
                    );

                if (!request) {
                    socket.emit("friend:error", {
                        message: "Friend request not found",
                    });


                    return;


                }

                if (
                    request.requesterId !== userId
                ) {
                    socket.emit("friend:error", {
                        message:
                            "You are not allowed to cancel this friend request",
                    });


                    return;


                }

                await friendService.cancelFriendRequest(
                    userId,
                    requestId,
                );

                /**
                * Notify receiver
                */
                io.to(
                    `user:${request.addresseeId}`,
                ).emit(
                    "friend:request:cancelled",
                    {
                        friendshipId: requestId,
                    },
                );

                /**
                * Confirm success to requester
                */
                socket.emit(
                    "friend:request:cancelled",
                    {
                        friendshipId: requestId,
                    },
                );
            } catch (error) {
                console.error(
                    "Failed to cancel friend request:",
                    error,
                );

                socket.emit("friend:error", {
                    message:
                        error instanceof Error
                            ? error.message
                            : "Failed to cancel friend request",
                });
            }
        },
    );
};
