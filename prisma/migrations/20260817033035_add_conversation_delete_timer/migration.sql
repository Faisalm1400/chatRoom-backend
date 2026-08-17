-- AlterTable
ALTER TABLE "conversations" ADD COLUMN     "deleteAfterReadMinutes" INTEGER NOT NULL DEFAULT 5;
