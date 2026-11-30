/** OpenAPI 3.0 description of the BookRate REST API, served at /api/openapi.json and rendered at /api-docs. */

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const jsonBody = (schema: object, required = true) => ({
  required,
  content: { "application/json": { schema } },
});
const jsonResponse = (description: string, schema: object) => ({
  description,
  content: { "application/json": { schema } },
});
const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: ref("ErrorResponse") } },
});

const errors = {
  400: errorResponse("Bad Request: invalid input (code VALIDATION_ERROR or INVALID_JSON)"),
  401: errorResponse("Unauthorized: sign in first (code UNAUTHORIZED)"),
  403: errorResponse("Forbidden: not enough permissions (codes FORBIDDEN, ADMIN_ONLY, ACCOUNT_BLOCKED, NOT_REVIEW_OWNER)"),
  404: errorResponse("Not Found"),
  409: errorResponse("Conflict: the resource already exists or the action contradicts the current state"),
  429: errorResponse("Too Many Requests: slow down (code RATE_LIMITED)"),
  500: errorResponse("Internal Server Error"),
  503: errorResponse("Service Unavailable"),
};

const secured = [{ cookieAuth: [] }];
const idParam = (name: string, description: string) => ({
  name,
  in: "path",
  required: true,
  description,
  schema: { type: "string" },
});
const pageParams = [
  { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
  { name: "pageSize", in: "query", schema: { type: "integer", minimum: 1, maximum: 50, default: 20 } },
];

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "BookRate API",
    version: "1.0.0",
    description:
      "REST API of BookRate, a book rating and tracking service.\n\n" +
      "**Authentication.** Call `POST /api/auth/login`; the response sets a session cookie that the browser (Swagger UI) " +
      "or Postman sends automatically on later requests. Seed accounts are listed in the README.\n\n" +
      "**Errors** always have the shape `{ \"error\": { \"code\": \"BOOK_NOT_FOUND\", \"message\": \"Book not found\" } }`; " +
      "validation errors also contain `details`.",
  },
  servers: [{ url: "/", description: "Current server" }],
  tags: [
    { name: "Auth" },
    { name: "Books" },
    { name: "Authors" },
    { name: "Reviews" },
    { name: "Library" },
    { name: "Recommendations" },
    { name: "Admin" },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "authjs.session-token",
        description:
          "Session cookie issued by POST /api/auth/login (named __Secure-authjs.session-token over HTTPS). " +
          "Log in through the login endpoint instead of pasting a value here.",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        required: ["error"],
        properties: {
          error: {
            type: "object",
            required: ["code", "message"],
            properties: {
              code: { type: "string", example: "BOOK_NOT_FOUND" },
              message: { type: "string", example: "Book not found" },
              details: { description: "Optional extra information, e.g. a list of validation problems" },
            },
          },
        },
      },
      Rating: {
        type: "object",
        properties: {
          average: { type: "number", nullable: true, example: 4.5 },
          count: { type: "integer", example: 12 },
        },
      },
      Book: {
        type: "object",
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          description: { type: "string", nullable: true },
          isbn: { type: "string", nullable: true },
          coverUrl: { type: "string", nullable: true },
          publishedAt: { type: "string", format: "date-time", nullable: true },
          source: { type: "string", description: "manual, openlibrary or google", example: "manual" },
          language: { type: "string", description: "Edition language, ISO 639-1; \"und\" when unknown", example: "ru" },
          price: {
            type: "object",
            nullable: true,
            description: "Indicative retail price range in Belarus (BYN); null when unknown. Convert with GET /api/currency.",
            properties: { minByn: { type: "number", example: 12 }, maxByn: { type: "number", example: 22 } },
          },
          createdAt: { type: "string", format: "date-time" },
          author: { type: "object", properties: { id: { type: "string" }, name: { type: "string" } } },
          genres: { type: "array", items: { type: "object", properties: { id: { type: "string" }, name: { type: "string" } } } },
          rating: ref("Rating"),
        },
      },
      BookInput: {
        type: "object",
        required: ["title", "author"],
        properties: {
          title: { type: "string", maxLength: 300 },
          author: { type: "string", maxLength: 200, description: "Author name; an existing author is reused, otherwise it is created" },
          description: { type: "string", maxLength: 5000 },
          isbn: { type: "string", description: "10 or 13 characters; hyphens are ignored", example: "9780451524935" },
          coverUrl: { type: "string", example: "https://example.com/cover.jpg" },
          publishedAt: { type: "string", description: "YYYY or YYYY-MM-DD", example: "1949" },
          language: { type: "string", default: "ru", description: "ISO 639-1 code of the edition", example: "ru" },
          priceMinByn: { type: "number", nullable: true, description: "Lower bound of the price in Belarus, BYN. Set together with priceMaxByn", example: 12 },
          priceMaxByn: { type: "number", nullable: true, description: "Upper bound of the price in Belarus, BYN", example: 22 },
          genres: { type: "array", maxItems: 8, items: { type: "string" }, example: ["Dystopia", "Classic"] },
        },
      },
      Author: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          biography: { type: "string", nullable: true },
          language: { type: "string", nullable: true, description: "Language the author writes in (ISO 639-1)" },
          createdAt: { type: "string", format: "date-time" },
          bookCount: { type: "integer" },
        },
      },
      Review: {
        type: "object",
        properties: {
          id: { type: "string" },
          bookId: { type: "string" },
          rating: { type: "number", minimum: 1, maximum: 5, multipleOf: 0.5, example: 4.5 },
          text: { type: "string", nullable: true },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          user: { type: "object", properties: { id: { type: "string" }, username: { type: "string" } } },
        },
      },
      LibraryEntry: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["WANT_TO_READ", "READ"] },
          addedAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          book: ref("Book"),
        },
      },
      ExternalBook: {
        type: "object",
        properties: {
          source: { type: "string", enum: ["openlibrary", "google"] },
          externalId: { type: "string", example: "OL45804W" },
          title: { type: "string" },
          authors: { type: "array", items: { type: "string" } },
          description: { type: "string", nullable: true },
          isbn: { type: "string", nullable: true },
          coverUrl: { type: "string", nullable: true },
          publishedAt: { type: "string", nullable: true },
          genres: { type: "array", items: { type: "string" } },
          language: { type: "string", example: "en" },
          existingBookId: { type: "string", nullable: true, description: "Set when the book was already imported into BookRate" },
        },
      },
      Recommendation: {
        type: "object",
        properties: {
          book: ref("Book"),
          score: { type: "integer", description: "genre match +3 each, author match +2, high community rating +2" },
          kind: { type: "string", enum: ["personalized", "popular"] },
          matchedGenres: { type: "array", items: { type: "string" } },
          matchedAuthor: { type: "boolean" },
          basedOn: {
            type: "array",
            items: { type: "object", properties: { bookId: { type: "string" }, title: { type: "string" }, rating: { type: "number" } } },
          },
        },
      },
      Explanation: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["ok", "unavailable", "insufficient_data"] },
          explanation: { type: "string", nullable: true },
          message: { type: "string", nullable: true, example: "AI explanation is currently unavailable." },
          basedOn: { type: "array", items: { type: "object", properties: { bookId: { type: "string" }, title: { type: "string" }, rating: { type: "number" } } } },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string" },
          username: { type: "string" },
          email: { type: "string" },
          role: { type: "string", enum: ["USER", "ADMIN"] },
        },
      },
    },
  },
  paths: {
    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user",
        requestBody: jsonBody({
          type: "object",
          required: ["username", "email", "password"],
          properties: {
            username: { type: "string", example: "reader42", description: "3–30 characters: letters, digits, underscore" },
            email: { type: "string", example: "reader42@example.com" },
            password: { type: "string", example: "Secret123", description: "8–72 characters, at least one letter and one digit" },
          },
        }),
        responses: { 201: jsonResponse("User created", ref("User")), 400: errors[400], 409: errorResponse("EMAIL_TAKEN or USERNAME_TAKEN"), 500: errors[500] },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Sign in and receive a session cookie",
        requestBody: jsonBody({
          type: "object",
          required: ["email", "password"],
          properties: { email: { type: "string", example: "anna@example.com" }, password: { type: "string", example: "Password123!" } },
        }),
        responses: {
          200: jsonResponse("Signed in; the session cookie is set", ref("User")),
          400: errors[400],
          401: errorResponse("INVALID_CREDENTIALS"),
          403: errorResponse("ACCOUNT_BLOCKED"),
          500: errors[500],
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Sign out (clears the session cookie)",
        responses: { 200: jsonResponse("Signed out", { type: "object", properties: { success: { type: "boolean" } } }), 500: errors[500] },
      },
    },
    "/api/books": {
      get: {
        tags: ["Books"],
        summary: "List and search books",
        description: "`search` matches title, author name and genre (case-insensitive).",
        parameters: [
          { name: "search", in: "query", schema: { type: "string" }, example: "orwell" },
          { name: "genre", in: "query", schema: { type: "string" } },
          { name: "authorId", in: "query", schema: { type: "string" } },
          { name: "sort", in: "query", schema: { type: "string", enum: ["newest", "popular", "title"], default: "newest" } },
          ...pageParams,
        ],
        responses: {
          200: jsonResponse("Page of books", {
            type: "object",
            properties: {
              items: { type: "array", items: ref("Book") },
              total: { type: "integer" },
              page: { type: "integer" },
              pageSize: { type: "integer" },
            },
          }),
          400: errors[400],
          500: errors[500],
        },
      },
      post: {
        tags: ["Books"],
        summary: "Add a book manually (any signed-in user)",
        security: secured,
        requestBody: jsonBody(ref("BookInput")),
        responses: { 201: jsonResponse("Book created", ref("Book")), 400: errors[400], 401: errors[401], 403: errors[403], 409: errors[409], 500: errors[500] },
      },
    },
    "/api/books/{id}": {
      parameters: [idParam("id", "Book id")],
      get: {
        tags: ["Books"],
        summary: "Get a book",
        responses: { 200: jsonResponse("Book", ref("Book")), 404: errors[404], 500: errors[500] },
      },
      put: {
        tags: ["Books"],
        summary: "Update a book (admin)",
        security: secured,
        requestBody: jsonBody({ ...ref("BookInput"), description: "Any subset of the fields" }),
        responses: { 200: jsonResponse("Updated book", ref("Book")), 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404], 409: errors[409], 500: errors[500] },
      },
      delete: {
        tags: ["Books"],
        summary: "Delete a book (admin)",
        security: secured,
        responses: { 204: { description: "Deleted" }, 401: errors[401], 403: errors[403], 404: errors[404], 500: errors[500] },
      },
    },
    "/api/books/external": {
      get: {
        tags: ["Books"],
        summary: "Search the external catalog (Open Library or Google Books)",
        description:
          "Backend proxy: the frontend never calls the external API directly. Provider is chosen with BOOKS_PROVIDER. " +
          "Public, limited to 30 requests per minute per client; results are cached for 10 minutes. " +
          "The catalog search page uses it to show books that BookRate does not have yet.",
        parameters: [{ name: "search", in: "query", required: true, schema: { type: "string", minLength: 2 }, example: "dune" }],
        responses: {
          200: jsonResponse("External results", {
            type: "object",
            properties: { provider: { type: "string" }, items: { type: "array", items: ref("ExternalBook") } },
          }),
          400: errors[400],
          429: errors[429],
          502: errorResponse("EXTERNAL_API_ERROR: the external catalog is unavailable"),
          500: errors[500],
        },
      },
    },
    "/api/books/popular": {
      get: {
        tags: ["Books"],
        summary: "Popular books",
        description: "Ranked by number of ratings; about 80% of the list are Russian-language editions (the rest fill in with other languages).",
        parameters: [{ name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 30, default: 10 } }],
        responses: { 200: jsonResponse("Popular books", { type: "object", properties: { items: { type: "array", items: ref("Book") } } }), 400: errors[400], 500: errors[500] },
      },
    },
    "/api/currency": {
      get: {
        tags: ["Books"],
        summary: "Official USD rate for converting prices from BYN",
        description: "Rate of the National Bank of the Republic of Belarus, cached for one hour. The web UI switches BYN/USD with it.",
        responses: {
          200: jsonResponse("Current rate", {
            type: "object",
            properties: {
              base: { type: "string", example: "BYN" },
              currencies: { type: "array", items: { type: "string" }, example: ["BYN", "USD"] },
              usd: {
                type: "object",
                properties: {
                  bynPerUsd: { type: "number", example: 3.05 },
                  date: { type: "string", nullable: true },
                  source: { type: "string", enum: ["nbrb", "fallback"] },
                },
              },
            },
          }),
          503: errorResponse("RATE_UNAVAILABLE: the bank API is down and no earlier rate is cached"),
          500: errors[500],
        },
      },
    },
    "/api/books/import": {
      post: {
        tags: ["Books"],
        summary: "Save a book from the external catalog into BookRate",
        description: "Returns 201 for a new book and 200 if it was imported before.",
        security: secured,
        requestBody: jsonBody({
          type: "object",
          required: ["source", "externalId"],
          properties: { source: { type: "string", enum: ["openlibrary", "google"] }, externalId: { type: "string", example: "OL45804W" } },
        }),
        responses: {
          200: jsonResponse("Already imported", ref("Book")),
          201: jsonResponse("Imported", ref("Book")),
          400: errors[400],
          401: errors[401],
          404: errorResponse("EXTERNAL_BOOK_NOT_FOUND"),
          409: errors[409],
          502: errorResponse("EXTERNAL_API_ERROR"),
          500: errors[500],
        },
      },
    },
    "/api/genres": {
      get: {
        tags: ["Books"],
        summary: "List genres",
        responses: {
          200: jsonResponse("Genres", {
            type: "object",
            properties: {
              items: { type: "array", items: { type: "object", properties: { id: { type: "string" }, name: { type: "string" }, bookCount: { type: "integer" } } } },
            },
          }),
          500: errors[500],
        },
      },
    },
    "/api/authors": {
      get: {
        tags: ["Authors"],
        summary: "List authors",
        parameters: [{ name: "search", in: "query", schema: { type: "string" } }, ...pageParams],
        responses: {
          200: jsonResponse("Page of authors", {
            type: "object",
            properties: { items: { type: "array", items: ref("Author") }, total: { type: "integer" }, page: { type: "integer" }, pageSize: { type: "integer" } },
          }),
          400: errors[400],
          500: errors[500],
        },
      },
    },
    "/api/authors/{id}": {
      parameters: [idParam("id", "Author id")],
      get: {
        tags: ["Authors"],
        summary: "Get an author with their books",
        responses: {
          200: jsonResponse("Author", { allOf: [ref("Author"), { type: "object", properties: { books: { type: "array", items: ref("Book") } } }] }),
          404: errors[404],
          500: errors[500],
        },
      },
      put: {
        tags: ["Authors"],
        summary: "Update an author (admin)",
        security: secured,
        requestBody: jsonBody({ type: "object", properties: { name: { type: "string" }, biography: { type: "string", nullable: true } } }),
        responses: { 200: jsonResponse("Updated author", ref("Author")), 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404], 500: errors[500] },
      },
    },
    "/api/books/{id}/reviews": {
      parameters: [idParam("id", "Book id")],
      get: {
        tags: ["Reviews"],
        summary: "List reviews of a book",
        parameters: pageParams,
        responses: {
          200: jsonResponse("Page of reviews", {
            type: "object",
            properties: { items: { type: "array", items: ref("Review") }, total: { type: "integer" }, page: { type: "integer" }, pageSize: { type: "integer" } },
          }),
          404: errors[404],
          500: errors[500],
        },
      },
      post: {
        tags: ["Reviews"],
        summary: "Rate a book and optionally write a review",
        description: "One review per user and book. The book is also marked as READ in the user's library.",
        security: secured,
        requestBody: jsonBody({
          type: "object",
          required: ["rating"],
          properties: {
            rating: { type: "number", minimum: 1, maximum: 5, multipleOf: 0.5, example: 4.5 },
            text: { type: "string", maxLength: 3000, nullable: true },
          },
        }),
        responses: { 201: jsonResponse("Review created", ref("Review")), 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404], 409: errorResponse("REVIEW_ALREADY_EXISTS"), 500: errors[500] },
      },
    },
    "/api/reviews/{id}": {
      parameters: [idParam("id", "Review id")],
      put: {
        tags: ["Reviews"],
        summary: "Update your own review",
        security: secured,
        requestBody: jsonBody({
          type: "object",
          properties: { rating: { type: "number", minimum: 1, maximum: 5, multipleOf: 0.5 }, text: { type: "string", maxLength: 3000, nullable: true } },
        }),
        responses: { 200: jsonResponse("Updated review", ref("Review")), 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404], 500: errors[500] },
      },
      delete: {
        tags: ["Reviews"],
        summary: "Delete a review (the author or an admin)",
        security: secured,
        responses: { 204: { description: "Deleted" }, 401: errors[401], 403: errors[403], 404: errors[404], 500: errors[500] },
      },
    },
    "/api/users/me": {
      get: {
        tags: ["Library"],
        summary: "Current user and library counters",
        security: secured,
        responses: {
          200: jsonResponse("Current user", {
            allOf: [
              ref("User"),
              {
                type: "object",
                properties: {
                  stats: {
                    type: "object",
                    properties: { reviewCount: { type: "integer" }, readCount: { type: "integer" }, wantToReadCount: { type: "integer" } },
                  },
                },
              },
            ],
          }),
          401: errors[401],
          403: errors[403],
          500: errors[500],
        },
      },
    },
    "/api/users/me/books": {
      get: {
        tags: ["Library"],
        summary: "My library",
        security: secured,
        parameters: [{ name: "status", in: "query", schema: { type: "string", enum: ["WANT_TO_READ", "READ"] } }],
        responses: { 200: jsonResponse("Library entries", { type: "object", properties: { items: { type: "array", items: ref("LibraryEntry") } } }), 400: errors[400], 401: errors[401], 500: errors[500] },
      },
      post: {
        tags: ["Library"],
        summary: "Add a book to my library or change its status",
        description: "201 when the entry is created, 200 when an existing entry is updated. A rated book cannot be moved back to WANT_TO_READ (409).",
        security: secured,
        requestBody: jsonBody({
          type: "object",
          required: ["bookId", "status"],
          properties: { bookId: { type: "string" }, status: { type: "string", enum: ["WANT_TO_READ", "READ"] } },
        }),
        responses: {
          200: jsonResponse("Status updated", { type: "object", properties: { bookId: { type: "string" }, status: { type: "string" } } }),
          201: jsonResponse("Added", { type: "object", properties: { bookId: { type: "string" }, status: { type: "string" } } }),
          400: errors[400],
          401: errors[401],
          404: errors[404],
          409: errorResponse("BOOK_ALREADY_RATED"),
          500: errors[500],
        },
      },
    },
    "/api/users/me/books/{bookId}": {
      delete: {
        tags: ["Library"],
        summary: "Remove a book from my library",
        security: secured,
        parameters: [idParam("bookId", "Book id")],
        responses: { 204: { description: "Removed" }, 401: errors[401], 404: errors[404], 500: errors[500] },
      },
    },
    "/api/recommendations": {
      get: {
        tags: ["Recommendations"],
        summary: "Personal recommendations (rule-based, no AI)",
        description:
          "Books are scored by shared genres (+3 each), author of a liked book (+2) and a high community rating (+2). " +
          "Books the user has read, rated or put on the shelf are excluded. A book counts as liked at rating 4 or higher.",
        security: secured,
        parameters: [{ name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 30, default: 12 } }],
        responses: { 200: jsonResponse("Recommendations", { type: "object", properties: { items: { type: "array", items: ref("Recommendation") } } }), 401: errors[401], 500: errors[500] },
      },
    },
    "/api/recommendations/{bookId}/explanation": {
      post: {
        tags: ["Recommendations"],
        summary: "AI explanation: why the user may like a recommended book",
        description:
          "Always answers 200 for an existing book. `status` is `ok` (explanation present), `insufficient_data` " +
          "(the book is not a personalised recommendation) or `unavailable` (no OPENAI_API_KEY or the AI service failed).",
        security: secured,
        parameters: [idParam("bookId", "Recommended book id")],
        responses: { 200: jsonResponse("Explanation result", ref("Explanation")), 401: errors[401], 403: errors[403], 404: errors[404], 500: errors[500] },
      },
    },
    "/api/admin/users": {
      get: {
        tags: ["Admin"],
        summary: "List users (admin)",
        security: secured,
        parameters: [{ name: "search", in: "query", schema: { type: "string" } }, ...pageParams],
        responses: { 200: { description: "Page of users" }, 401: errors[401], 403: errors[403], 500: errors[500] },
      },
    },
    "/api/admin/users/{id}": {
      patch: {
        tags: ["Admin"],
        summary: "Block, unblock or change the role of a user (admin)",
        security: secured,
        parameters: [idParam("id", "User id")],
        requestBody: jsonBody({
          type: "object",
          properties: { isBlocked: { type: "boolean" }, role: { type: "string", enum: ["USER", "ADMIN"] } },
        }),
        responses: { 200: jsonResponse("Updated user", ref("User")), 400: errors[400], 401: errors[401], 403: errors[403], 404: errors[404], 500: errors[500] },
      },
    },
    "/api/admin/reviews": {
      get: {
        tags: ["Admin"],
        summary: "List all reviews (admin)",
        security: secured,
        parameters: pageParams,
        responses: { 200: { description: "Page of reviews with user and book" }, 401: errors[401], 403: errors[403], 500: errors[500] },
      },
    },
  },
} as const;
