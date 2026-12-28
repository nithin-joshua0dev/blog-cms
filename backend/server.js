const express = require("express");
const crypto = require("node:crypto");
const app = express();

app.use(express.json({ limit: "32kb" }));
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", configured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) });
});

// A random browser token isolates demo workspaces. Not a user login.
app.use("/api/posts", (req, res, next) => {
  const token = req.get("X-Demo-Session");
  if (!token || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)) {
    return res.status(400).json({ message: "Missing or invalid demo session." });
  }
  req.workspace = crypto.createHash("sha256").update(token.toLowerCase()).digest("hex");
  next();
});

async function database(req, method = "GET", id, body) {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!base || !key) throw new Error("Database not configured");
  const url = new URL("/rest/v1/blog_demo_posts", base);
  if (method !== "POST") url.searchParams.set("workspace", "eq." + req.workspace);
  url.searchParams.set("select", "id,title,content");
  if (id !== undefined) url.searchParams.set("id", "eq." + id);
  if (method === "GET") {
    url.searchParams.set("order", "id.asc");
    url.searchParams.set("limit", "30");
  }
  const headers = { apikey: key, "Content-Type": "application/json", Prefer: "return=representation" };
  // Legacy keys are JWTs; new sb_secret keys are not.
  if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key;
  const response = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    const err = new Error("Database request failed");
    if (response.status === 409) err.status = 409;
    throw err;
  }
  return response.json();
}

function validatePost(req, res, next) {
  const { title, content } = req.body || {};
  if (typeof title !== "string" || !title.trim() || title.trim().length > 150 ||
      typeof content !== "string" || !content.trim() || content.trim().length > 10000) {
    return res.status(400).json({ message: "Enter a title (1–150 characters) and content (1–10000 characters)." });
  }
  req.post = { title: title.trim(), content: content.trim() };
  next();
}

app.param("id", (req, res, next, id) => {
  if (!/^[1-9][0-9]{0,14}$/.test(id)) return res.status(400).json({ message: "Invalid post ID." });
  next();
});

app.get("/api/posts", async (req, res) => res.json(await database(req)));
app.get("/api/posts/:id", async (req, res) => {
  const [post] = await database(req, "GET", req.params.id);
  return post ? res.json(post) : res.status(404).json({ message: "Post not found." });
});
app.post("/api/posts", validatePost, async (req, res) => {
  const [post] = await database(req, "POST", undefined, { ...req.post, workspace: req.workspace });
  res.status(201).json(post);
});
app.put("/api/posts/:id", validatePost, async (req, res) => {
  const [post] = await database(req, "PATCH", req.params.id, req.post);
  return post ? res.json(post) : res.status(404).json({ message: "Post not found." });
});
app.delete("/api/posts/:id", async (req, res) => {
  const [post] = await database(req, "DELETE", req.params.id);
  return post ? res.json({ message: "Post deleted successfully" }) : res.status(404).json({ message: "Post not found." });
});

app.use((err, _req, res, _next) => {
  if (err.status === 400 || err.status === 413 || err.status === 409) {
    return res.status(err.status).json({ message: err.status === 409 ? "Demo storage limit reached. Delete an existing post or try again later." : "Invalid request." });
  }
  console.error("Blog API request failed:", err.name);
  res.status(503).json({ message: "Blog storage is temporarily unavailable." });
});

module.exports = app;
if (require.main === module) {
  app.listen(process.env.PORT || 5000, "0.0.0.0", () => console.log("Blog API listening"));
}
