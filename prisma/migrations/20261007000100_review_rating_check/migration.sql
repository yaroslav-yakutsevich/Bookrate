-- Rating is 1..5 in steps of 0.5. Prisma cannot express CHECK constraints in the schema,
-- so the rule is enforced here in addition to the Zod validation in the API.
ALTER TABLE "Review" ADD CONSTRAINT "Review_rating_range_check"
  CHECK ("rating" >= 1 AND "rating" <= 5 AND ("rating" * 2) = floor("rating" * 2));
