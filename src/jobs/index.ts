import { startMessageCleanupJob } from "./message-cleanup.job";

export function startJobs() {
  // Run once when server starts
  startMessageCleanupJob();

  // Run every 1 hour
  setInterval(
    () => {
      startMessageCleanupJob();
    },
    60 * 60 * 1000,
  );
}