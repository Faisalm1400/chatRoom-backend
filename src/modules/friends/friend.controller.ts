
import {
    Request,
    Response,
    NextFunction,
} from "express";

import type { Server } from "socket.io";

import { FriendService } from "./friend.service";

const friendService = new FriendService();

export class FriendController {
    constructor(private readonly io: Server) { }

    /**
     * POST /api/v1/friends/requests
     */
    async sendFriendRequest(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const requesterId = req.user!.id;
            const { addresseeId } = req.body;

            if (!addresseeId) {
                res.status(400).json({
                    success: false,
                    message: "addresseeId is required",
                });
                return;
            }

            const friendship =
                await friendService.sendFriendRequest(
                    requesterId,
                    addresseeId,
                );

            /**
             * Notify receiver
             */
            this.io
                .to(`user:${addresseeId}`)
                .emit("friend:request:new", {
                    friendship,
                });

            /**
             * Notify requester
             * This updates the Sent Requests list
             * in realtime.
             */
            this.io
                .to(`user:${requesterId}`)
                .emit("friend:request:sent", {
                    friendship,
                });

            res.status(201).json({
                success: true,
                message: "Friend request sent successfully",
                data: friendship,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /api/v1/friends/requests
     */
    async getFriendRequests(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const requests =
                await friendService.getFriendRequests(
                    req.user!.id,
                );

            res.status(200).json({
                success: true,
                data: requests,
            });
        } catch (error) {
            next(error);
        }
    }




    /**
     * GET /api/v1/friends/requests/sent
     */
    async getSentFriendRequests(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const userId = req.user!.id;

            const requests =
                await friendService.getSentFriendRequests(
                    userId,
                );

            /**
             * Send sent friend requests to the user's socket room
             */
            this.io
                .to(`user:${userId}`)
                .emit(
                    "friend:requests:sent",
                    {
                        requests,
                    },
                );

            res.status(200).json({
                success: true,
                data: requests,
            });
        } catch (error) {
            next(error);
        }
    }




    /**
     * POST /api/v1/friends/requests/:requestId/accept
     */
    async acceptFriendRequest(
        req: Request<{ requestId: string }>,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const result =
                await friendService.acceptFriendRequest(
                    req.user!.id,
                    req.params.requestId,
                );

            const {
                friendship,
                conversation,
            } = result;

            /**
             * Notify both users
             */
            const payload = {
                friendship,
                conversation,
            };

            this.io
                .to(`user:${friendship.requesterId}`)
                .emit(
                    "friend:request:accepted",
                    payload,
                );

            this.io
                .to(`user:${friendship.addresseeId}`)
                .emit(
                    "friend:request:accepted",
                    payload,
                );

            res.status(200).json({
                success: true,
                message: "Friend request accepted",
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }


    /**
     * DELETE /api/v1/friends/requests/:requestId
     */
    async cancelFriendRequest(
        req: Request<{ requestId: string }>,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const request =
                await friendService.getFriendRequestById(
                    req.params.requestId,
                );

            if (!request) {
                res.status(404).json({
                    success: false,
                    message: "Friend request not found",
                });
                return;
            }

            await friendService.cancelFriendRequest(
                req.user!.id,
                req.params.requestId,
            );

            /**
             * Notify receiver
             */
            this.io
                .to(`user:${request.addresseeId}`)
                .emit(
                    "friend:request:cancelled",
                    {
                        friendshipId: request.id,
                    },
                );

            /**
             * Notify requester as well
             */
            this.io
                .to(`user:${request.requesterId}`)
                .emit(
                    "friend:request:cancelled",
                    {
                        friendshipId: request.id,
                    },
                );

            res.status(200).json({
                success: true,
                message: "Friend request cancelled",
            });
        } catch (error) {
            next(error);
        }
    }
}
