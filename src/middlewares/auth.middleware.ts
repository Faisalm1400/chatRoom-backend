import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface AccessTokenPayload {
  sub: string;
}

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      res.status(401).json({
        success: false,
        message: "Authorization header is required",
      });

      return;
    }

    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
      res.status(401).json({
        success: false,
        message: "Invalid authorization format",
      });

      return;
    }

    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret) {
      res.status(500).json({
        success: false,
        message: "JWT access secret is not configured",
      });

      return;
    }

    const decoded = jwt.verify(
      token,
      secret
    ) as AccessTokenPayload;

    if (!decoded.sub) {
      res.status(401).json({
        success: false,
        message: "Invalid access token",
      });

      return;
    }

    req.user = {
      id: decoded.sub,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: "Access token expired",
      });

      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: "Invalid access token",
      });

      return;
    }

    next(error);
  }
};