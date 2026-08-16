import { prisma } from "../../lib/prisma";

import { UpdateProfileInput } from "./users.types";

export class UserService {
  /**
   * Get current authenticated user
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
      profile: user.profile
        ? {
            id: user.profile.id,
            displayName: user.profile.displayName,
            avatarUrl: user.profile.avatarUrl,
            bio: user.profile.bio,
            lastSeenAt: user.profile.lastSeenAt,
          }
        : null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  /**
   * Update current user's profile
   */
  async updateMe(userId: string, input: UpdateProfileInput) {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const profile = await prisma.profile.upsert({
      where: {
        userId,
      },

      update: {
        ...(input.displayName !== undefined && {
          displayName: input.displayName,
        }),

        ...(input.avatarUrl !== undefined && {
          avatarUrl: input.avatarUrl,
        }),

        ...(input.bio !== undefined && {
          bio: input.bio,
        }),
      },

      create: {
        userId,

        displayName: input.displayName ?? user.username,

        avatarUrl: input.avatarUrl ?? null,

        bio: input.bio ?? null,
      },
    });

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      status: user.status,

      profile: {
        id: profile.id,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        bio: profile.bio,
        lastSeenAt: profile.lastSeenAt,
      },

      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  /**
   * Get another user's public profile
   */
  async getUser(userId: string) {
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
      status: user.status,

      profile: user.profile
        ? {
            displayName: user.profile.displayName,
            avatarUrl: user.profile.avatarUrl,
            bio: user.profile.bio,
            lastSeenAt: user.profile.lastSeenAt,
          }
        : null,
    };
  }

  async searchUsers(query: string, page = 1, limit = 20) {
    const search = query.trim();

    if (!search) {
      throw new Error("Search query is required");
    }

    const skip = (page - 1) * limit;

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where: {
          OR: [
            {
              username: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              profile: {
                displayName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            },
          ],

          status: "ACTIVE",
        },

        select: {
          id: true,
          username: true,
          status: true,

          profile: {
            select: {
              displayName: true,
              avatarUrl: true,
              lastSeenAt: true,
            },
          },
        },

        orderBy: {
          username: "asc",
        },

        skip,
        take: limit,
      }),

      prisma.user.count({
        where: {
          OR: [
            {
              username: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              profile: {
                displayName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            },
          ],

          status: "ACTIVE",
        },
      }),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }
}
