
import { Router } from "express";
import type { Server } from "socket.io";

import { authRoutes } from "../modules/auth/auth.routes";
import { userRouter } from "../modules/users/user.routes";
import { conversationRouter } from "../modules/conversations/conversations.routes";
import { messageRouter } from "../modules/messages/messages.routes";
import { reactionRouter } from "../modules/reactions/reactions.routes";
import { createFriendRouter } from "../modules/friends/friend.routes";
import callRoutes from "../modules/calls/call.routes";

export const createRouter = (io: Server) => {
    const route = Router();

    route.use("/auth", authRoutes);

    route.use("/users", userRouter);

    route.use("/conversations", conversationRouter);

    route.use("/messages", messageRouter);

    route.use("/reactions", reactionRouter);

    route.use("/friends", createFriendRouter(io));
    route.use("/calls", callRoutes);

    return route;
};
