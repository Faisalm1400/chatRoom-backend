import argon2 from "argon2";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import { prisma } from "../../lib/prisma";

import { RegisterInput, LoginInput } from "./auth.types";
import config from "../../config";
import { StringValue } from "ms";

export class AuthService {
  /**
   * Register a new user
   */
  async register(input: RegisterInput) {
    const { username, email, password, displayName } = input;

    // Check existing username/email
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
    });

    if (existingUser) {
      if (existingUser.username === username) {
        throw new Error("Username already exists");
      }

      if (existingUser.email === email) {
        throw new Error("Email already exists");
      }
    }

    // Hash password
    const passwordHash = await argon2.hash(password);

    // Create user + profile
    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,

        profile: {
          create: {
            displayName: displayName ?? username,
          },
        },
      },

      include: {
        profile: true,
      },
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        profile: user.profile,
      },
    };
  }

  /**
   * Login
   */
  async login(input: LoginInput) {
    const { email, password } = input;

    const user = await prisma.user.findUnique({
      where: {
        email,
      },
      include: {
        profile: true,
      },
    });

    if (!user) {
      throw new Error("Invalid email or password");
    }

    if (user.status !== "ACTIVE") {
      throw new Error("Account is not active");
    }

    const passwordValid = await argon2.verify(user.passwordHash, password);

    if (!passwordValid) {
      throw new Error("Invalid email or password");
    }

    const accessToken = this.generateAccessToken(user.id);

    const refreshToken = this.generateRefreshToken();

    await this.createSession(user.id, refreshToken);

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        profile: user.profile,
      },

      accessToken,
      refreshToken,
    };
  }

  /**
   * Refresh access token + rotate refresh token
   */
  async refreshToken(refreshToken: string) {
    if (!refreshToken) {
      throw new Error("Refresh token is required");
    }

    const refreshTokenHash = this.hashToken(refreshToken);

    const session = await prisma.userSession.findFirst({
      where: {
        refreshTokenHash,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: true,
      },
    });

    if (!session) {
      throw new Error("Invalid or expired refresh token");
    }

    if (session.user.status !== "ACTIVE") {
      throw new Error("Account is not active");
    }

    /**
     * Generate new access token
     */
    const accessToken = this.generateAccessToken(session.user.id);

    /**
     * Generate new refresh token
     */
    const newRefreshToken = this.generateRefreshToken();

    /**
     * Hash new refresh token before storing it
     */
    const newRefreshTokenHash = this.hashToken(newRefreshToken);

    /**
     * Rotate refresh token in the same session.
     *
     * The old refresh token is now invalid.
     */
    await prisma.userSession.update({
      where: {
        id: session.id,
      },
      data: {
        refreshTokenHash: newRefreshTokenHash,
      },
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Logout current session
   */
  async logout(userId: string, refreshToken: string) {
    if (!refreshToken) {
      throw new Error("Refresh token is required");
    }

    const refreshTokenHash = this.hashToken(refreshToken);

    await prisma.userSession.deleteMany({
      where: {
        userId,
        refreshTokenHash,
      },
    });
  }

  async logoutDevices(userId: string, sessionIds: string[]) {
    const result = await prisma.userSession.deleteMany({
      where: {
        id: {
          in: sessionIds,
        },
        userId,
      },
    });

    return {
      revokedCount: result.count,
      sessionIds,
    };
  }

  /**
   * Logout from all devices
   */
  async logoutAll(userId: string) {
    await prisma.userSession.deleteMany({
      where: {
        userId,
      },
    });
  }

  /**
   * Get authenticated user
   */
  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        profile: true,
      },
    });

    if (!user) {
      throw new Error("User not found");
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      status: user.status,
      profile: user.profile,
      createdAt: user.createdAt,
    };
  }

  /**
   * Create user session
   */
  private async createSession(userId: string, refreshToken: string) {
    const refreshTokenHash = this.hashToken(refreshToken);

    const expiresAt = new Date();

    // 30 days
    expiresAt.setDate(expiresAt.getDate() + 30);

    return prisma.userSession.create({
      data: {
        userId,
        refreshTokenHash,
        expiresAt,
      },
    });
  }

  /**
   * Generate access token
   */
  private generateAccessToken(userId: string) {
    const secret = config.jwt_access_secret;

    if (!secret) {
      throw new Error("JWT_ACCESS_SECRET is not configured");
    }

    return jwt.sign(
      {
        sub: userId,
      },
      secret,
      {
        expiresIn: config.jwt_access_expires_in as StringValue,
      },
    );
  }

  /**
   * Generate refresh token
   */
  private generateRefreshToken() {
    return crypto.randomBytes(64).toString("hex");
  }

  /**
   * Hash refresh token
   */
  private hashToken(token: string) {
    return crypto.createHash("sha256").update(token).digest("hex");
  }
}
