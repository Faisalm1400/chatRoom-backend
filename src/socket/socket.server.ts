import { Server } from "socket.io";
import type { Server as HttpServer } from "http";

export function createSocketServer(
  httpServer: HttpServer,
) {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  return io;
}