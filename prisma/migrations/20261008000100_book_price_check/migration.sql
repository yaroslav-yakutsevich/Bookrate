-- The price range is either completely empty or a valid range. Prisma cannot express CHECK constraints
-- in the schema, so the rule lives here in addition to the Zod validation in the API.
ALTER TABLE "Book" ADD CONSTRAINT "Book_price_range_check"
  CHECK (
    ("priceMinByn" IS NULL AND "priceMaxByn" IS NULL)
    OR ("priceMinByn" > 0 AND "priceMaxByn" >= "priceMinByn")
  );
