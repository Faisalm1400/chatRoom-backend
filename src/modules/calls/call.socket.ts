
import type { Server, Socket } from "socket.io";

import { CallService } from "./call.service";

import {
    startCallSchema,
    callActionSchema,
    offerSchema,
    answerSchema,
    iceCandidateSchema,
} from "./call.validation";

import type {
    CallStatus,
} from "./call.types";

export function registerCallEvents(
    io: Server,
    socket: Socket,
) {
    const userId = socket.data.userId as string;

    const respond = (
        callback: Function | undefined,
        success: boolean,
        message?: string,
        data?: unknown,
    ) => {
        callback?.({ success, message, data });
    };

    /**
     * Initiate call.
     */
    socket.on("call:initiate", async (data, callback) => {
        console.log("[CALL] call:initiate received");
        console.log("[CALL] Socket user:", userId);
        console.log("[CALL] Received payload:", data);

        try {
            const parsed = startCallSchema.safeParse(data);

            if (!parsed.success) {
                console.error("[CALL] Validation failed:", parsed.error.flatten());

                return respond(callback, false, "Invalid call data");
            }

            const { conversationId, targetUserId, type } = parsed.data;

            console.log("[CALL] Validation successful:", {
                conversationId,
                targetUserId,
                type,
            });

            const call = await CallService.initiateCall(
                userId,
                targetUserId,
                conversationId,
                type,
            );

            console.log("[CALL] CallService result:", call);

            console.log("[CALL] Sending incoming call:", {
                targetUserId,
                room: `user:${targetUserId}`,
                callId: call.id,
            });

            io.to(`user:${targetUserId}`).emit("call:incoming", {
                callId: call.id,
                conversationId,
                callerId: userId,
                caller: call.caller,
                type,
            });

            console.log("[CALL] Incoming event emitted");

            respond(callback, true, undefined, call);
        } catch (error) {
            console.error("[CALL] Initiation failed:", error);

            respond(
                callback,
                false,
                error instanceof Error ? error.message : "Failed to initiate call",
            );
        }
    });

    /**
     * Accept call.
     */
    socket.on("call:accept", async (data, callback) => {
        try {
            const parsed = callActionSchema.safeParse(data);

            if (!parsed.success) {
                return respond(callback, false, "Invalid call data");
            }

            const { callId } = parsed.data;

            const call = await CallService.acceptCall(
                callId,
                userId,
            );

            console.log("[CALL] Emitting accepted event:", {
                callerId: call.callerId,
                callId,
                userId,
            });

            io.to(`user:${call.callerId}`).emit("call:accepted", {
                callId,
                userId,
            });

            respond(callback, true, undefined, call);
        } catch (error) {
            respond(
                callback,
                false,
                error instanceof Error ? error.message : "Failed to accept call",
            );
        }
    });

    /**
     * Reject call.
     */
    socket.on("call:reject", async (data, callback) => {
        try {
            const parsed = callActionSchema.safeParse(data);

            if (!parsed.success) {
                return respond(callback, false, "Invalid call data");
            }

            const call = await CallService.updateCallStatus(
                parsed.data.callId,
                userId,
                "REJECTED",
            );

            io.to(`user:${call.callerId}`).emit("call:rejected", {
                callId: call.id,
                userId,
            });

            respond(callback, true);
        } catch (error) {
            respond(callback, false, error instanceof Error ? error.message : "Failed to reject call");
        }
    });

    /**
     * Cancel outgoing call.
     */
    socket.on("call:cancel", async (data, callback) => {
        try {
            const parsed = callActionSchema.safeParse(data);

            if (!parsed.success) {
                return respond(callback, false, "Invalid call data");
            }

            const call = await CallService.updateCallStatus(
                parsed.data.callId,
                userId,
                "CANCELLED",
            );

            io.to(`user:${call.receiverId}`).emit("call:cancelled", {
                callId: call.id,
                userId,
            });

            respond(callback, true);
        } catch (error) {
            respond(callback, false, error instanceof Error ? error.message : "Failed to cancel call");
        }
    });

    /**
     * WebRTC offer.
     */
    socket.on("call:offer", async (data, callback) => {
        try {
            const parsed = offerSchema.safeParse(data);

            if (!parsed.success) {
                return respond(callback, false, "Invalid offer");
            }

            const { callId, targetUserId, offer } = parsed.data;

            const call = await CallService.getAuthorizedCall(
                callId,
                userId,
            );

            if (
                call.status !== "ACCEPTED" ||
                ![call.callerId, call.receiverId].includes(userId) ||
                call.callerId === targetUserId && call.receiverId !== userId ||
                call.receiverId === targetUserId && call.callerId !== userId ||
                ![call.callerId, call.receiverId].includes(targetUserId) ||
                targetUserId === userId
            ) {
                return respond(callback, false, "Invalid call participants or state");
            }

            io.to(`user:${targetUserId}`).emit("call:offer", {
                callId,
                callerId: userId,
                offer,
            });

            respond(callback, true);
        } catch (error) {
            respond(callback, false, error instanceof Error ? error.message : "Failed to send offer");
        }
    });

    /**
     * WebRTC answer.
     */
    socket.on("call:answer", async (data, callback) => {
        try {
            const parsed = answerSchema.safeParse(data);

            if (!parsed.success) {
                return respond(callback, false, "Invalid answer");
            }

            const { callId, targetUserId, answer } = parsed.data;

            const call = await CallService.getAuthorizedCall(
                callId,
                userId,
            );

            if (
                call.status !== "ACCEPTED" ||
                ![call.callerId, call.receiverId].includes(userId) ||
                ![call.callerId, call.receiverId].includes(targetUserId) ||
                targetUserId === userId
            ) {
                return respond(callback, false, "Invalid call participants or state");
            }

            io.to(`user:${targetUserId}`).emit("call:answer", {
                callId,
                userId,
                answer,
            });

            respond(callback, true);
        } catch (error) {
            respond(callback, false, error instanceof Error ? error.message : "Failed to send answer");
        }
    });

    /**
     * ICE candidate.
     */
    socket.on("call:ice-candidate", async (data, callback) => {
        try {
            const parsed = iceCandidateSchema.safeParse(data);

            if (!parsed.success) {
                return respond(callback, false, "Invalid ICE candidate");
            }

            const { callId, targetUserId, candidate } = parsed.data;

            const call = await CallService.getAuthorizedCall(
                callId,
                userId,
            );

            if (
                call.status !== "ACCEPTED" ||
                ![call.callerId, call.receiverId].includes(userId) ||
                ![call.callerId, call.receiverId].includes(targetUserId) ||
                targetUserId === userId
            ) {
                return respond(callback, false, "Invalid call participants or state");
            }

            io.to(`user:${targetUserId}`).emit("call:ice-candidate", {
                callId,
                userId,
                candidate,
            });

            respond(callback, true);
        } catch (error) {
            respond(callback, false, error instanceof Error ? error.message : "Failed to send ICE candidate");
        }
    });

    /**
     * End call.
     */
    socket.on("call:end", async (data, callback) => {
        try {
            const parsed = callActionSchema.safeParse(data);

            if (!parsed.success) {
                return respond(callback, false, "Invalid call data");
            }

            const call = await CallService.updateCallStatus(
                parsed.data.callId,
                userId,
                "ENDED",
            );

            const targetUserId =
                call.callerId === userId
                    ? call.receiverId
                    : call.callerId;

            io.to(`user:${targetUserId}`).emit("call:ended", {
                callId: call.id,
                userId,
            });

            respond(callback, true);
        } catch (error) {
            respond(callback, false, error instanceof Error ? error.message : "Failed to end call");
        }
    });

    /**
     * Busy response.
     */
    socket.on("call:busy", async (data, callback) => {
        try {
            const parsed = callActionSchema.safeParse(data);

            if (!parsed.success) {
                return respond(callback, false, "Invalid call data");
            }

            const call = await CallService.getAuthorizedCall(
                parsed.data.callId,
                userId,
            );

            if (
                call.receiverId !== userId ||
                call.status !== "RINGING"
            ) {
                return respond(callback, false, "Call cannot be marked busy");
            }

            await CallService.updateCallStatus(
                call.id,
                userId,
                "REJECTED",
            );

            io.to(`user:${call.callerId}`).emit("call:busy", {
                callId: call.id,
                userId,
            });

            respond(callback, true);
        } catch (error) {
            respond(callback, false, error instanceof Error ? error.message : "Failed to send busy status");
        }
    });
}
