-- AlterTable
ALTER TABLE "Author" ADD COLUMN     "language" TEXT;

-- AlterTable
ALTER TABLE "Book" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'ru',
ADD COLUMN     "priceMaxByn" DECIMAL(10,2),
ADD COLUMN     "priceMinByn" DECIMAL(10,2);
