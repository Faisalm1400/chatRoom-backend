import { MessageService } from "../modules/messages/messages.service";

const messageService = new MessageService();

export function startMessageCleanupJob() {
  setInterval(async () => {
    try {
      const result =
        await messageService.autoDeleteExpiredMessages();

      if (result.deletedCount > 0) {
        console.log(
          `[Message Cleanup] Deleted ${result.deletedCount} messages`,
        );
      }
    } catch (error) {
      console.error(
        "[Message Cleanup] Failed:",
        error,
      );
    }
  }, 60 * 1000);
}