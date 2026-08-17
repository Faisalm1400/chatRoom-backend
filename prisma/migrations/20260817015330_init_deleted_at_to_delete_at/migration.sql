/*
  Warnings:

  - You are about to drop the column `deletedAt` on the `messages` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "messages" DROP COLUMN "deletedAt",
ADD COLUMN     "deleteAt" TIMESTAMPTZ(6);
