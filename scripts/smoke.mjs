// End-to-end smoke test for a running BookRate server (npm run dev / npm start) with seeded data.
// Usage: npm run smoke            (BASE_URL defaults to http://localhost:3000)
const BASE = process.env.BASE_URL ?? "http://localhost:3000";

class Client {
  cookies = new Map();
  async request(method, path, body) {
    const response = await fetch(BASE + path, {
      method,
      redirect: "manual",
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(this.cookies.size ? { Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ") } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const header of response.headers.getSetCookie()) {
      const [pair] = header.split(";");
      const index = pair.indexOf("=");
      const [name, value] = [pair.slice(0, index), pair.slice(index + 1)];
      if (value) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {}
    return { status: response.status, json, text };
  }
  get = (p) => this.request("GET", p);
  post = (p, b) => this.request("POST", p, b ?? {});
  put = (p, b) => this.request("PUT", p, b);
  patch = (p, b) => this.request("PATCH", p, b);
  del = (p) => this.request("DELETE", p);
}

let passed = 0;
const failures = [];
function check(name, condition, extra = "") {
  if (condition) {
    passed += 1;
    console.log(`  ok   ${name}`);
  } else {
    failures.push(name);
    console.log(`  FAIL ${name} ${extra}`);
  }
}
const status = (name, response, expected) => check(`${name} -> ${expected}`, response.status === expected, `(got ${response.status}: ${response.text.slice(0, 120)})`);

const stamp = Date.now().toString(36);
const guest = new Client();
const user = new Client();
const admin = new Client();

console.log("Guest");
status("list books", await guest.get("/api/books?pageSize=3"), 200);
const q = encodeURIComponent;
check("search by author finds Orwell's books", (await guest.get(`/api/books?search=${q("Оруэлл")}`)).json?.total >= 2);
check("search ignores case of Cyrillic queries", (await guest.get(`/api/books?search=${q("оруэлл")}`)).json?.total >= 2);
check("search by genre finds books", (await guest.get(`/api/books?search=${q("Киберпанк")}`)).json?.total >= 1);
check("search by title finds a book", (await guest.get(`/api/books?search=${q("мастер и маргарита")}`)).json?.total >= 1);
const bnw = (await guest.get(`/api/books?search=${q("дивный")}`)).json.items[0];
status("book details", await guest.get(`/api/books/${bnw.id}`), 200);
check("book has language and a Belarus price range", bnw.language === "ru" && bnw.price && bnw.price.minByn > 0 && bnw.price.maxByn >= bnw.price.minByn);

console.log("Popular books, currency, external catalog");
const popular = await guest.get("/api/books/popular?limit=10");
status("popular books", popular, 200);
const russian = popular.json.items.filter((book) => book.language === "ru").length;
check(`popular is mostly Russian-language (${russian} of ${popular.json.items.length})`, popular.json.items.length === 10 && russian >= 7);
const currency = await guest.get("/api/currency");
check("currency endpoint answers 200 or 503", [200, 503].includes(currency.status), `(got ${currency.status})`);
if (currency.status === 200) check("USD rate is positive", currency.json.usd.bynPerUsd > 0);
const external = await guest.get(`/api/books/external?search=${q("dune")}`);
check("external search is public (200, or 502 when the catalog is unreachable)", [200, 502].includes(external.status), `(got ${external.status})`);
status("external search rejects short queries", await guest.get("/api/books/external?search=d"), 400);
status("unknown book", await guest.get("/api/books/unknown"), 404);
status("reviews list", await guest.get(`/api/books/${bnw.id}/reviews`), 200);
status("guest cannot rate", await guest.post(`/api/books/${bnw.id}/reviews`, { rating: 4 }), 401);
status("guest cannot read library", await guest.get("/api/users/me/books"), 401);
status("guest cannot add books", await guest.post("/api/books", { title: "X", author: "Y" }), 401);

console.log("Registration and login");
const email = `smoke_${stamp}@example.com`;
status("register with bad data", await user.post("/api/auth/register", { username: "x", email: "bad", password: "1" }), 400);
status("register", await user.post("/api/auth/register", { username: `smoke_${stamp}`, email, password: "Smoke1234" }), 201);
status("register duplicate email", await user.post("/api/auth/register", { username: `other_${stamp}`, email, password: "Smoke1234" }), 409);
status("login with wrong password", await user.post("/api/auth/login", { email, password: "Wrong1234" }), 401);
status("login", await user.post("/api/auth/login", { email, password: "Smoke1234" }), 200);
check("session cookie is set", user.cookies.size > 0);
check("/users/me returns the user", (await user.get("/api/users/me")).json?.email === email);

console.log("Ratings, reviews and library");
status("invalid rating 0.7", await user.post(`/api/books/${bnw.id}/reviews`, { rating: 0.7 }), 400);
status("invalid rating 6", await user.post(`/api/books/${bnw.id}/reviews`, { rating: 6 }), 400);
const review = await user.post(`/api/books/${bnw.id}/reviews`, { rating: 4.5, text: "Smoke test review" });
status("rate a book", review, 201);
status("second review for the same book", await user.post(`/api/books/${bnw.id}/reviews`, { rating: 3 }), 409);
status("update own review", await user.put(`/api/reviews/${review.json.id}`, { rating: 5 }), 200);
check("average rating is recalculated", (await guest.get(`/api/books/${bnw.id}`)).json.rating.count >= 1);
const shelf = await user.get("/api/users/me/books?status=READ");
check("rated book lands on the READ shelf", shelf.json.items.some((entry) => entry.book.id === bnw.id));
status("rated book cannot go back to WANT_TO_READ", await user.post("/api/users/me/books", { bookId: bnw.id, status: "WANT_TO_READ" }), 409);
const dune = (await guest.get(`/api/books?search=${q("Дюна")}`)).json.items[0];
status("add to library", await user.post("/api/users/me/books", { bookId: dune.id, status: "WANT_TO_READ" }), 201);
status("change library status", await user.post("/api/users/me/books", { bookId: dune.id, status: "READ" }), 200);
status("remove from library", await user.del(`/api/users/me/books/${dune.id}`), 204);
status("remove again", await user.del(`/api/users/me/books/${dune.id}`), 404);

console.log("Manual book");
const isbn = `97${String(Date.now()).slice(-11)}`;
status("invalid price range is rejected", await user.post("/api/books", { title: "X", author: "Y", priceMinByn: 30, priceMaxByn: 20 }), 400);
status("half a price range is rejected", await user.post("/api/books", { title: "X", author: "Y", priceMinByn: 30 }), 400);
const created = await user.post("/api/books", { title: `Smoke Book ${stamp}`, author: "Smoke Author", isbn, genres: ["Антиутопия", "Smoke"], publishedAt: "2020", language: "ru", priceMinByn: 10, priceMaxByn: 20.5 });
status("create book manually", created, 201);
check("manual book keeps language and price", created.json.language === "ru" && created.json.price?.minByn === 10 && created.json.price?.maxByn === 20.5);
status("duplicate ISBN", await user.post("/api/books", { title: "Other", author: "Smoke Author", isbn }), 409);
status("user cannot edit books", await user.put(`/api/books/${created.json.id}`, { title: "Hack" }), 403);

console.log("Recommendations");
const recs = await user.get("/api/recommendations");
status("recommendations", recs, 200);
check("recommendations exclude the rated book", !recs.json.items.some((item) => item.book.id === bnw.id));
const explanation = await user.post(`/api/recommendations/${created.json.id}/explanation`);
status("AI explanation endpoint", explanation, 200);
check("AI explanation has a valid status", ["ok", "unavailable", "insufficient_data"].includes(explanation.json?.status), `(${explanation.json?.status})`);

console.log("Permissions and admin");
status("user cannot open admin API", await user.get("/api/admin/users"), 403);
status("admin login", await admin.post("/api/auth/login", { email: "admin@bookrate.local", password: "Admin123!" }), 200);
status("admin lists users", await admin.get("/api/admin/users"), 200);
const edited = await admin.put(`/api/books/${created.json.id}`, { description: "Edited by admin", priceMinByn: 11, priceMaxByn: 21 });
status("admin edits a book and its price", edited, 200);
check("price was updated", edited.json.price?.minByn === 11 && edited.json.price?.maxByn === 21);
status("admin cannot set half a price", await admin.put(`/api/books/${created.json.id}`, { priceMinByn: 5 }), 400);
status("admin clears the price", await admin.put(`/api/books/${created.json.id}`, { priceMinByn: null, priceMaxByn: null }), 200);
const me = (await user.get("/api/users/me")).json;
status("admin blocks the user", await admin.patch(`/api/admin/users/${me.id}`, { isBlocked: true }), 200);
status("blocked user is rejected immediately", await user.get("/api/users/me"), 403);
status("blocked user cannot log in", await new Client().post("/api/auth/login", { email, password: "Smoke1234" }), 403);
status("admin deletes the review", await admin.del(`/api/reviews/${review.json.id}`), 204);
status("admin deletes the book", await admin.del(`/api/books/${created.json.id}`), 204);
status("logout", await admin.post("/api/auth/logout"), 200);
status("session is gone after logout", await admin.get("/api/users/me"), 401);

console.log("Pages");
for (const path of ["/", "/books", "/authors", "/login", "/register", "/api-docs", `/books/${bnw.id}`]) {
  status(`GET ${path}`, await guest.get(path), 200);
}
const usdGuest = new Client();
usdGuest.cookies.set("currency", "USD");
status("home page with the USD cookie", await usdGuest.get("/"), 200);
check("protected page redirects guests", (await guest.get("/profile")).status === 307);
status("OpenAPI document", await guest.get("/api/openapi.json"), 200);

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("Failed:", failures.join("; "));
  process.exit(1);
}
