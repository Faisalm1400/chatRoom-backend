import { CallService } from "../modules/calls/call.service";

const CLEANUP_INTERVAL = 60 * 1000; // Every minute

let cleanupTimer: ReturnType<typeof setInterval> | null = null;
let isRunning = false;

export function startCallCleanupJob() {
    if (cleanupTimer) return;

    console.log("[CALL CLEANUP] Job started");

    cleanupTimer = setInterval(async () => {
        if (isRunning) return;

        isRunning = true;

        try {
            const deletedCount =
                await CallService.deleteExpiredCalls();

            if (deletedCount > 0) {
                console.log(
                    `[CALL CLEANUP] Deleted ${deletedCount} expired calls`,
                );
            }
        } catch (error) {
            console.error(
                "[CALL CLEANUP] Failed to delete expired calls:",
                error,
            );
        } finally {
            isRunning = false;
        }
    }, CLEANUP_INTERVAL);

    cleanupTimer.unref?.();
}