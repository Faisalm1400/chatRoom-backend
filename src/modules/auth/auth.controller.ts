import { Request, Response, NextFunction } from "express";
import { AuthService } from "./auth.service";
import {
  RegisterInput,
  LoginInput,
  RefreshTokenInput,
  LogoutInput,
} from "./auth.types";

const authService = new AuthService();

export class AuthController {
  /**
   * POST /api/v1/auth/register
   */
  async register(
    req: Request<{}, {}, RegisterInput>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await authService.register(req.body);

      res.status(201).json({
        success: true,
        message: "Account created successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/login
   */
  async login(
    req: Request<{}, {}, LoginInput>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await authService.login(req.body);

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/refresh
   */
  async refreshToken(
    req: Request<{}, {}, RefreshTokenInput>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await authService.refreshToken(
        req.body.refreshToken,
      );

      res.status(200).json({
        success: true,
        message: "Token refreshed successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/logout
   */
  async logout(
    req: Request<{}, {}, LogoutInput>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await authService.logout(
        req.user!.id,
        req.body.refreshToken,
      );

      res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error) {
      next(error);
    }
  }

  async logoutDevices(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { sessionIds } = res.locals.validated;

    const result =
      await authService.logoutDevices(
        req.user!.id,
        sessionIds,
      );

    res.status(200).json({
      success: true,
      message: "Selected devices logged out successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

  /**
   * POST /api/v1/auth/logout-all
   */
  async logoutAll(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await authService.logoutAll(req.user!.id);

      res.status(200).json({
        success: true,
        message: "Logged out from all sessions",
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/auth/me
   */
  async me(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await authService.getMe(req.user!.id);

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }
}