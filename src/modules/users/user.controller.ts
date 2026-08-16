import { Request, Response, NextFunction } from "express";

import { UserService } from "./user.service";
import { UpdateProfileInput } from "./users.types";

const usersService = new UserService();

export class UserController {
  /**
   * GET /api/v1/users/me
   */
  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await usersService.getMe(req.user!.id);

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/users/me
   */
  async updateMe(
    req: Request<{}, {}, UpdateProfileInput>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await usersService.updateMe(req.user!.id, req.body);

      res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/users/:userId
   */
  async getUser(
    req: Request<{ userId: string }>,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await usersService.getUser(req.params.userId);

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  async searchUsers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { q, page, limit } = res.locals.validated;

      const result = await usersService.searchUsers(q, page, limit);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}
