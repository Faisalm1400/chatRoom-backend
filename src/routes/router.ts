import { Router } from "express";
import { authRoutes } from "../modules/auth/auth.routes";
import { userRouter } from "../modules/users/user.routes";
import { conversationRouter } from "../modules/conversations/conversations.routes";
import { messageRouter } from "../modules/messages/messages.routes";
import { reactionRouter } from "../modules/reactions/reactions.routes";

const route = Router();

route.use("/auth", authRoutes);
route.use("/users", userRouter);
route.use("/conversations", conversationRouter);
route.use("/messages", messageRouter);
route.use("/reactions", reactionRouter);

export const router = route;