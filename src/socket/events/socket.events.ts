import type { Server } from "socket.io";

import { authenticateSocket } from "../socket.auth";

import { registerConversationEvents } from "./conversation.events";
import { registerMessageEvents } from "./message.events";
import { registerReactionEvents } from "./reaction.events";
import { registerFriendEvents } from "./friend.events";
import { registerCallEvents } from "../../modules/calls/call.socket";

export const registerSocketEvents = (io: Server) => {
  /**
   * Authenticate every Socket.IO connection
   */
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    const userId = socket.data.userId;

    if (!userId) {
      console.error(
        "Socket connected without userId",
      );

      socket.disconnect();
      return;
    }

    console.log(
      `User ${userId} connected with socket ${socket.id}`,
    );

    /**
     * Personal user room
     *
     * Used for events that should reach the user
     * even when they are not inside a specific
     * conversation room.
     */
    socket.join(`user:${userId}`);

    console.log(
      `User ${userId} joined room user:${userId}`,
    );

    /**
     * Register conversation events
     */
    registerConversationEvents(io, socket);

    /**
     * Register message events
     */
    registerMessageEvents(io, socket);

    /**
     * Register reaction events
     */
    registerReactionEvents(io, socket);

    /**
     * Register call events
     */
    registerCallEvents(io, socket);

    // Friend events
    registerFriendEvents(io, socket);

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