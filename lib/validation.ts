import { z } from "zod";

export const PASSWORD_RULE = "Password must be 8–72 characters and contain a letter and a digit";

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username may contain only letters, digits and underscores"),
  email: z.string().trim().toLowerCase().max(254, "Email is too long").pipe(z.email("Invalid email address")),
  password: z
    .string()
    .min(8, PASSWORD_RULE)
    .max(72, PASSWORD_RULE)
    .regex(/[A-Za-z]/, PASSWORD_RULE)
    .regex(/\d/, PASSWORD_RULE),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Invalid email address")),
  password: z.string().min(1, "Password is required"),
});

export const ratingSchema = z
  .number({ error: "Rating must be a number" })
  .min(1, "Rating must be between 1 and 5")
  .max(5, "Rating must be between 1 and 5")
  .refine((value) => Number.isInteger(value * 2), "Rating must be a multiple of 0.5");

const reviewText = z
  .string()
  .trim()
  .max(3000, "Review must be at most 3000 characters")
  .nullish()
  .transform((value) => (value ? value : null));

export const reviewCreateSchema = z.object({
  rating: ratingSchema,
  text: reviewText,
});

export const reviewUpdateSchema = z
  .object({ rating: ratingSchema.optional(), text: reviewText.optional() })
  .refine((value) => value.rating !== undefined || value.text !== undefined, {
    message: "Provide rating or text to update",
  });

const isbn = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
  .refine((value) => value === "" || /^(\d{9}[\dX]|\d{13})$/.test(value), "ISBN must contain 10 or 13 characters")
  .transform((value) => (value === "" ? null : value));

const emptyToNull = (value: string | null | undefined) => (value && value.trim() !== "" ? value.trim() : null);

const publishedAt = z
  .string()
  .trim()
  .regex(/^(\d{4}(-\d{2}-\d{2})?)?$/, "Publication date must be YYYY or YYYY-MM-DD")
  .transform((value) => {
    if (!value) return null;
    const date = new Date(value.length === 4 ? `${value}-01-01T00:00:00Z` : `${value}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? null : date;
  });

const coverUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => value === "" || /^https?:\/\//i.test(value), "Cover URL must start with http:// or https://")
  .transform(emptyToNull);

const genres = z
  .array(z.string().trim().min(1).max(40))
  .max(8, "At most 8 genres are allowed");

const language = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z]{2,3}$/, "Language must be an ISO code such as ru or en");

const priceValue = z
  .number({ error: "Price must be a number" })
  .positive("Price must be greater than 0")
  .max(100000, "Price is too large");

const bookFields = {
  title: z.string().trim().min(1, "Title is required").max(300),
  author: z.string().trim().min(1, "Author is required").max(200),
  description: z.string().trim().max(5000).nullish().transform(emptyToNull),
  isbn: isbn.nullish().transform((v) => v ?? null),
  coverUrl: coverUrl.nullish().transform((v) => v ?? null),
  publishedAt: publishedAt.nullish().transform((v) => v ?? null),
  language: language.default("ru"),
  priceMinByn: priceValue.nullish().transform((v) => v ?? null),
  priceMaxByn: priceValue.nullish().transform((v) => v ?? null),
  genres: genres.default([]),
};

type PricePair = { priceMinByn?: number | null; priceMaxByn?: number | null };

/** Both bounds or none; the maximum cannot be below the minimum. */
function checkPriceRange(value: PricePair, ctx: z.RefinementCtx) {
  const min = value.priceMinByn ?? null;
  const max = value.priceMaxByn ?? null;
  if (min === null && max === null) return;
  if (min === null || max === null) {
    ctx.addIssue({ code: "custom", path: [min === null ? "priceMinByn" : "priceMaxByn"], message: "Provide both price bounds or neither" });
  } else if (max < min) {
    ctx.addIssue({ code: "custom", path: ["priceMaxByn"], message: "Maximum price cannot be below the minimum" });
  }
}

export const bookInputSchema = z.object(bookFields).superRefine(checkPriceRange);

export const bookUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    author: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5000).nullable().transform(emptyToNull),
    isbn,
    coverUrl,
    publishedAt,
    language,
    priceMinByn: priceValue.nullable(),
    priceMaxByn: priceValue.nullable(),
    genres,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "Provide at least one field to update" })
  .superRefine(checkPriceRange);

export const importBookSchema = z.object({
  source: z.enum(["openlibrary", "google"]),
  externalId: z.string().trim().min(1).max(100),
});

export const libraryAddSchema = z.object({
  bookId: z.string().min(1, "bookId is required"),
  status: z.enum(["WANT_TO_READ", "READ"]),
});

export const authorUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    biography: z.string().trim().max(5000).nullable().transform(emptyToNull),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "Provide at least one field to update" });

export const adminUserPatchSchema = z
  .object({ isBlocked: z.boolean(), role: z.enum(["USER", "ADMIN"]) })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "Provide at least one field to update" });

export const listBooksQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  genre: z.string().trim().max(60).optional(),
  authorId: z.string().optional(),
  sort: z.enum(["popular", "newest", "title"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const paginationQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const externalSearchQuerySchema = z.object({
  search: z.string().trim().min(2, "Search query must be at least 2 characters").max(100),
});

export type BookInput = z.output<typeof bookInputSchema>;
export type BookUpdate = z.output<typeof bookUpdateSchema>;
