import { Socket } from "socket.io";
import config from "../config";
import jwt, {
  TokenExpiredError,
} from "jsonwebtoken";

interface AccessTokenPayload {
  sub: string;
}

export const authenticateSocket = (
  socket: Socket,
  next: (err?: Error) => void,
) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.split(
        " ",
      )[1];

    console.log(
      "Socket token:",
      token ? "Token received" : "No token",
    );

    if (
      typeof token !== "string" ||
      !token
    ) {
      return next(
        new Error("UNAUTHORIZED"),
      );
    }

    const secret = config.jwt_access_secret;

    if (!secret) {
      return next(
        new Error("JWT_SECRET_NOT_CONFIGURED"),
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
        new Error("INVALID_TOKEN"),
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

    /**
     * Access token has expired.
     *
     * Tell the frontend specifically so it
     * can use the refresh token.
     */
    if (error instanceof TokenExpiredError) {
      return next(
        new Error("TOKEN_EXPIRED"),
      );
    }

    /**
     * Token exists but is invalid.
     * Do NOT try to refresh in this case.
     */
    return next(
      new Error("INVALID_TOKEN"),
    );
  }
};