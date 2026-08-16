/*
  Warnings:

  - A unique constraint covering the columns `[messageId,userId]` on the table `reactions` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "reactions_messageId_userId_emoji_key";

-- CreateIndex
CREATE UNIQUE INDEX "reactions_messageId_userId_key" ON "reactions"("messageId", "userId");
