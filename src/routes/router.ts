import { Router } from "express";
import { authRoutes } from "../modules/auth/auth.routes";
import { userRouter } from "../modules/users/user.routes";

const route = Router();

route.use("/auth", authRoutes);
route.use("/users", userRouter);

export const router = route;