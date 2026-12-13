-- AlterTable
ALTER TABLE "project" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "slide" ADD COLUMN     "notes" TEXT;
