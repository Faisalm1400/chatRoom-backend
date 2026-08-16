import { Router } from "express";
import { AuthRoutes } from "../modules/auth/auth.routes";

const route = Router();

route.use("/auth", AuthRoutes);

export const router = route;