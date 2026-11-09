import { Router } from "express";
import type { Server } from "socket.io";

import { FriendController } from "./friend.controller";

import {
    sendFriendRequestSchema,
    friendRequestIdSchema,
} from "./friend.validation";

import { authMiddleware } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";

export const createFriendRouter = (io: Server) => {
    const router = Router();

    const friendController = new FriendController(io);

    router.use(authMiddleware);

    // Send friend request
    router.post("/requests",
        validate(sendFriendRequestSchema, "body"),
        friendController.sendFriendRequest.bind(friendController),
    );

    // Get incoming friend requests
    router.get("/requests",
        friendController.getFriendRequests.bind(friendController)
    );

    router.get("/requests/sent", friendController.getSentFriendRequests.bind(friendController,),);

    // Accept friend request
    router.post("/requests/:requestId/accept",
        validate(friendRequestIdSchema, "params"),
        friendController.acceptFriendRequest.bind(friendController)
    );

    // Cancel friend request
    router.delete("/requests/:requestId",
        validate(friendRequestIdSchema, "params"),
        friendController.cancelFriendRequest.bind(friendController)
    );

    return router;
};
