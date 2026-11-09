
import type { Request, Response, NextFunction } from "express";

import { CallService } from "./call.service";

export class CallController {
    static async getHistory(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            const calls = await CallService.getCallHistory(userId);

            return res.status(200).json({
                success: true,
                data: calls,
            });
        } catch (error) {
            next(error);
        }
    }

    static async getActiveCalls(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            const calls = await CallService.getActiveCalls(userId);

            return res.status(200).json({
                success: true,
                data: calls,
            });
        } catch (error) {
            next(error);
        }
    }

    static async getCall(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const userId = req.user?.id;
            const { callId } = req.params;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            if (!callId || typeof callId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid call ID",
                });
            }

            const call = await CallService.getAuthorizedCall(
                callId,
                userId,
            );

            return res.status(200).json({
                success: true,
                data: call,
            });
        } catch (error) {
            next(error);
        }
    }
}
