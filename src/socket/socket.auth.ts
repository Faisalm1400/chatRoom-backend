import { Socket } from "socket.io";
import config from "../config";
import jwt from "jsonwebtoken";

interface AccessTokenPayload {
  sub: string;
}

export const authenticateSocket = (
  socket: Socket,
  next: (err?: Error) => void,
) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(" ")[1];

    console.log(
      "Socket token:",
      token ? "Token received" : "No token",
    );

    if (typeof token !== "string" || !token) {
      return next(
        new Error(
          "Authentication error: Token is missing or invalid.",
        ),
      );
    }

    const secret = config.jwt_access_secret;

    if (!secret) {
      return next(
        new Error(
          "Authentication error: JWT secret is not configured.",
        ),
      );
    }

    const payload = jwt.verify(
      token,
      secret,
    ) as AccessTokenPayload;

    if (
      !payload.sub ||
      typeof payload.sub !== "string"
    ) {
      return next(
        new Error(
          "Authentication error: Invalid token payload.",
        ),
      );
    }

    socket.data.userId = payload.sub;

    console.log(
      `Socket authenticated: ${payload.sub}`,
    );

    next();
  } catch (error) {
    console.error(
      "Socket authentication failed:",
      error,
    );

    next(
      new Error(
        "Authentication error: Invalid token.",
      ),
    );
  }
};