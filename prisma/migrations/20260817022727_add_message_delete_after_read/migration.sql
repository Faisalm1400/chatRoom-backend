-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "deleteAfterReadAt" TIMESTAMPTZ(6);

-- CreateIndex
CREATE INDEX "messages_deleteAfterReadAt_idx" ON "messages"("deleteAfterReadAt");
