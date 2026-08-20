import type { Server } from "socket.io";

import { authenticateSocket } from "../socket.auth";

import { registerConversationEvents } from "./conversation.events";
import { registerMessageEvents } from "./message.events";
import { registerReactionEvents } from "./reaction.events";
import { registerCallEvents } from "./call.events";

export const registerSocketEvents = (io: Server) => {
  /**
   * Authenticate every Socket.IO connection
   */
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    const userId = socket.data.userId;

    console.log(
      `User ${userId} connected with socket ${socket.id}`,
    );

    /**
     * Register conversation events
     */
    registerConversationEvents(io, socket);

    /**
     * Register message events
     */
    registerMessageEvents(io, socket);

    registerReactionEvents(io, socket);

    registerCallEvents( io, socket, );

    /**
     * Disconnect
     */
    socket.on("disconnect", (reason) => {
      console.log(
        `User ${userId} disconnected`,
        reason,
      );
    });
  });
};