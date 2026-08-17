import { Router } from "express";

import { AuthController } from "./auth.controller";
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
  logoutDevicesSchema,
} from "./auth.validation";

import { validate } from "../../middlewares/validate.middleware";
import { authMiddleware } from "../../middlewares/auth.middleware";

const router = Router();

const authController = new AuthController();

/**
 * POST /auth/register
 */
router.post(
  "/register",
  validate(registerSchema),
  authController.register.bind(authController),
);

/**
 * POST /auth/login
 */
router.post(
  "/login",
  validate(loginSchema),
  authController.login.bind(authController),
);

/**
 * POST /auth/refresh
 */
router.post(
  "/refresh",
  validate(refreshTokenSchema),
  authController.refreshToken.bind(authController),
);

/**
 * POST /auth/logout
 */
router.post(
  "/logout",
  authMiddleware,
  validate(logoutSchema),
  authController.logout.bind(authController),
);

router.post(
  "/logout-devices",
  authMiddleware,
  validate(logoutDevicesSchema),
  authController.logoutDevices.bind(authController),
);

/**
 * POST /auth/logout-all
 */
router.post(
  "/logout-all",
  authMiddleware,
  authController.logoutAll.bind(authController),
);

/**
 * GET /auth/me
 */
router.get("/me", authMiddleware, authController.me.bind(authController));

export const authRoutes = router;
