// seeders/seedPosts.js
// Usage:  node seeders/seedPosts.js
// Env:    reads from .env in project root

require("dotenv").config();
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const slugify = require("slugify");

// ── DB connection ─────────────────────────────────────────────────────────────
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "blog_db",
  waitForConnections: true,
  connectionLimit: 5,
  multipleStatements: false,
});

// ── Seed data ─────────────────────────────────────────────────────────────────

const USERS = [
  {
    id: uuidv4(),
    username: "admin",
    email: "admin@example.com",
    password: "Admin1234!",
    role: "admin",
  },
  {
    id: uuidv4(),
    username: "jayson_dev",
    email: "jayson@example.com",
    password: "User1234!",
    role: "user",
  },
  {
    id: uuidv4(),
    username: "jane_writes",
    email: "jane@example.com",
    password: "User1234!",
    role: "user",
  },
];

const POST_TEMPLATES = [
  {
    title: "Getting Started with Node.js and Express",
    tags: ["nodejs", "express", "beginners"],
    status: "published",
    excerpt:
      "A practical introduction to building web servers with Node.js and Express.js, covering routing, middleware, and project structure.",
    body: `## Introduction

Node.js lets you run JavaScript on the server side, and Express.js is the most popular framework built on top of it. Together they make building REST APIs and web applications straightforward and fast.

## Setting Up

First, initialise your project:

\`\`\`bash
mkdir my-app && cd my-app
npm init -y
npm install express
\`\`\`

## Your First Server

\`\`\`js
const express = require('express');
const app = express();

app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.listen(3000, () => console.log('Running on :3000'));
\`\`\`

## Middleware

Middleware functions are the backbone of Express. They have access to the request, response, and the next middleware in the chain.

\`\`\`js
// Logging middleware
app.use((req, res, next) => {
  console.log(\`\${req.method} \${req.url}\`);
  next();
});
\`\`\`

## Routing

Organise your routes into separate files using \`express.Router()\`:

\`\`\`js
// routes/users.js
const router = require('express').Router();
router.get('/', (req, res) => res.json({ users: [] }));
module.exports = router;

// app.js
app.use('/users', require('./routes/users'));
\`\`\`

## Conclusion

Express gives you the tools to build anything from a simple API to a full MVC web application. Start small, add middleware as you need it, and keep your routes organised from day one.`,
  },
  {
    title: "MySQL Raw Queries vs ORM: When to Use Which",
    tags: ["mysql", "database", "orm", "backend"],
    status: "published",
    excerpt:
      "A balanced comparison of writing raw SQL queries versus using an ORM like Prisma or Sequelize, with guidance on when each approach shines.",
    body: `## The Debate

Every backend developer eventually faces this question: should I write raw SQL or reach for an ORM? The honest answer is — it depends on what you are building.

## Raw Queries with mysql2

Raw queries give you full control over what hits the database.

\`\`\`js
const [rows] = await db.execute(
  \`SELECT p.id, p.title, u.username AS author
   FROM   posts p
   JOIN   users u ON u.id = p.user_id
   WHERE  p.status = ?
   ORDER  BY p.published_at DESC
   LIMIT  ? OFFSET ?\`,
  ['published', 10, 0]
);
\`\`\`

**Pros:** No abstraction overhead, you can use every MySQL feature (JSON columns, FULLTEXT, window functions), and query performance is predictable.

**Cons:** More boilerplate, schema changes require manual query updates, no automatic relation loading.

## ORMs (Prisma / Sequelize)

\`\`\`js
// Prisma example
const posts = await prisma.post.findMany({
  where:   { status: 'published' },
  include: { author: true },
  orderBy: { publishedAt: 'desc' },
  take:    10,
});
\`\`\`

**Pros:** Fast to write, type-safe with TypeScript, migrations built in.

**Cons:** Generated SQL can be inefficient, complex queries are harder to express, abstraction hides what is actually happening.

## My Recommendation

| Situation | Use |
|-----------|-----|
| Complex reports, analytics | Raw SQL |
| Simple CRUD with TypeScript | ORM |
| JSON columns, FULLTEXT search | Raw SQL |
| Rapid prototyping | ORM |
| Performance-critical paths | Raw SQL |

For most production applications, a hybrid works best — ORM for simple relations, raw queries for anything complex.`,
  },
  {
    title: "Securing Express Apps: Helmet, CSRF, and Rate Limiting",
    tags: ["security", "express", "nodejs", "backend"],
    status: "published",
    excerpt:
      "A hands-on guide to hardening your Express.js application against common web vulnerabilities using helmet, csurf, and express-rate-limit.",
    body: `## Why Security Matters Early

Security is not something you bolt on after shipping. The cheapest time to add it is at project setup, before any habits form around skipping it.

## Helmet — Secure HTTP Headers

Helmet sets sensible HTTP response headers that protect against a range of common attacks.

\`\`\`bash
npm install helmet
\`\`\`

\`\`\`js
const helmet = require('helmet');
app.use(helmet());
\`\`\`

What it adds by default: \`X-Content-Type-Options\`, \`X-Frame-Options\`, \`Strict-Transport-Security\`, \`Content-Security-Policy\`, and more.

## Rate Limiting — Stop Brute Force

\`\`\`bash
npm install express-rate-limit
\`\`\`

\`\`\`js
const rateLimit = require('express-rate-limit');

// Strict limiter for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max:      10,
  message:  'Too many login attempts, try again later',
});

app.use('/auth', authLimiter);
\`\`\`

## CSRF Protection

Cross-Site Request Forgery tricks a logged-in user into unknowingly submitting a form on your site.

\`\`\`js
const csurf = require('csurf');
app.use(csurf());

app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  next();
});
\`\`\`

Every form must include the token:

\`\`\`html
<input type="hidden" name="_csrf" value="<%= csrfToken %>">
\`\`\`

## Input Validation

Never trust user input. Validate and sanitise everything with \`express-validator\`:

\`\`\`js
const { body, validationResult } = require('express-validator');

router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
});
\`\`\`

## Summary

These four layers — headers, rate limiting, CSRF tokens, and input validation — block the vast majority of common web attacks with minimal code.`,
  },
  {
    title: "Understanding MySQL Indexes: B-tree, Composite, and Full-text",
    tags: ["mysql", "database", "performance"],
    status: "published",
    excerpt:
      "Deep dive into how MySQL indexes work internally, when to use composite vs single-column indexes, and how FULLTEXT search differs from a LIKE query.",
    body: `## What Is an Index?

An index is a separate data structure that MySQL maintains alongside your table to make lookups faster. Without an index, MySQL reads every row — a full table scan. With one, it jumps directly to the matching rows.

## B-tree Index (the default)

Most indexes in MySQL are B-trees — a balanced tree where each node contains sorted keys and pointers to child nodes or row data. Lookup time is O(log n) regardless of table size.

\`\`\`sql
-- Single column
CREATE INDEX idx_email ON users (email);

-- Composite (column order matters)
CREATE INDEX idx_status_pub ON posts (status, published_at);
\`\`\`

## The Leftmost Prefix Rule

A composite index \`(A, B)\` can serve queries that filter on \`A\` alone or \`A + B\` together. It cannot efficiently serve queries that filter on \`B\` alone.

\`\`\`sql
-- Uses the index
WHERE status = 'published' ORDER BY published_at DESC

-- Uses only the first column of the index
WHERE status = 'draft'

-- Cannot use this index efficiently
ORDER BY published_at DESC
\`\`\`

## FULLTEXT Index

A FULLTEXT index is an inverted index — a dictionary mapping every word to the rows that contain it. This enables relevance-ranked search.

\`\`\`sql
CREATE FULLTEXT INDEX ft_search ON posts (title, body);

-- Natural language search with relevance score
SELECT title,
       MATCH(title, body) AGAINST ('nodejs mysql' IN NATURAL LANGUAGE MODE) AS score
FROM   posts
WHERE  MATCH(title, body) AGAINST ('nodejs mysql' IN NATURAL LANGUAGE MODE)
ORDER  BY score DESC;
\`\`\`

## EXPLAIN Is Your Friend

Always check if MySQL is using your indexes:

\`\`\`sql
EXPLAIN SELECT * FROM posts WHERE status = 'published' ORDER BY published_at DESC;
\`\`\`

Look for \`type: ref\` or \`type: range\` and your index name in the \`key\` column. \`type: ALL\` means a full table scan — time to add an index.`,
  },
  {
    title: "Session-Based Authentication in Express with MySQL",
    tags: ["auth", "express", "mysql", "security"],
    status: "published",
    excerpt:
      "Step-by-step guide to implementing secure session-based authentication in Express.js, storing sessions in MySQL, and protecting routes with middleware guards.",
    body: `## Sessions vs JWT

Session-based auth stores a session ID in a cookie. The server looks up the session on every request. JWT puts the user data in the token itself — no server lookup needed, but tokens cannot be invalidated until they expire.

For a traditional server-rendered app with EJS, sessions are the right choice.

## Setup

\`\`\`bash
npm install express-session connect-mysql2 bcryptjs
\`\`\`

\`\`\`js
const session    = require('express-session');
const MySQLStore = require('connect-mysql2')(session);

app.use(session({
  secret:            process.env.SESSION_SECRET,
  resave:            false,
  saveUninitialized: false,
  store: new MySQLStore({}, db),
  cookie: {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge:   1000 * 60 * 60 * 24 * 7, // 1 week
  },
}));
\`\`\`

## Hashing Passwords

Never store plaintext passwords. Use bcrypt with at least 12 salt rounds:

\`\`\`js
const bcrypt = require('bcryptjs');

// On register
const hash = await bcrypt.hash(password, 12);

// On login — constant-time comparison prevents timing attacks
const match = await bcrypt.compare(password, user.password);
\`\`\`

## Route Guards

\`\`\`js
exports.isAuthenticated = (req, res, next) => {
  if (req.session?.user) return next();
  req.session.returnTo = req.originalUrl;
  res.redirect('/auth/login');
};

exports.isAdmin = (req, res, next) => {
  if (req.session?.user?.role === 'admin') return next();
  res.status(403).render('error', { message: 'Forbidden' });
};
\`\`\`

Apply them to any route:

\`\`\`js
router.get('/dashboard', isAuthenticated, dashboardCtrl.show);
router.get('/admin',     isAuthenticated, isAdmin, adminCtrl.show);
\`\`\`

## Logging Out

Destroy the session server-side — never rely on just clearing the cookie:

\`\`\`js
router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) console.error(err);
    res.clearCookie('connect.sid');
    res.redirect('/auth/login');
  });
});
\`\`\``,
  },
  {
    title: "Building a Threaded Comment System with MySQL",
    tags: ["mysql", "nodejs", "comments", "backend"],
    status: "published",
    excerpt:
      "How to design and implement a threaded (nested) comment system using a self-referencing MySQL table and a recursive JavaScript tree builder.",
    body: `## The Data Model

A self-referencing foreign key is all you need for threaded comments:

\`\`\`sql
CREATE TABLE comments (
  id        CHAR(36)  NOT NULL PRIMARY KEY,
  post_id   CHAR(36)  NOT NULL,
  user_id   CHAR(36)  NOT NULL,
  parent_id CHAR(36)  DEFAULT NULL,  -- NULL = top-level comment
  body      TEXT      NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE SET NULL
);
\`\`\`

When \`parent_id\` is \`NULL\`, the comment is a top-level reply to the post. When it references another comment's \`id\`, it is a nested reply.

## Fetching Comments

Fetch all comments for a post in a single query, then build the tree in JavaScript:

\`\`\`js
const [rows] = await db.execute(
  \`SELECT c.id, c.body, c.parent_id, c.created_at, u.username
   FROM   comments c
   JOIN   users u ON u.id = c.user_id
   WHERE  c.post_id = ? AND c.is_visible = 1
   ORDER  BY c.created_at ASC\`,
  [postId]
);
\`\`\`

## Building the Tree

\`\`\`js
function buildCommentTree(flat) {
  const map = {}, roots = [];
  flat.forEach(c => (map[c.id] = { ...c, replies: [] }));
  flat.forEach(c => {
    if (c.parent_id && map[c.parent_id]) {
      map[c.parent_id].replies.push(map[c.id]);
    } else {
      roots.push(map[c.id]);
    }
  });
  return roots;
}
\`\`\`

This is O(n) — one pass to build the map, one pass to wire up parents and children.

## Inserting a Reply

\`\`\`js
// Validate parent belongs to the same post — prevents cross-post injection
if (parentId) {
  const [rows] = await db.execute(
    'SELECT id FROM comments WHERE id = ? AND post_id = ?',
    [parentId, postId]
  );
  if (!rows.length) throw new Error('Invalid parent comment');
}

await db.execute(
  'INSERT INTO comments (id, post_id, user_id, parent_id, body) VALUES (?, ?, ?, ?, ?)',
  [uuidv4(), postId, userId, parentId || null, body]
);
\`\`\`

## Soft Delete

When deleting a comment that has replies, a hard delete would break the thread. Use a soft delete instead:

\`\`\`js
// Mark invisible rather than remove
await db.execute(
  'UPDATE comments SET is_visible = 0 WHERE id = ?',
  [commentId]
);
\`\`\`

In your EJS template, render soft-deleted comments as \`[deleted]\` so the thread structure remains intact.`,
  },
  {
    title: "File Uploads in Express with Multer and Sharp",
    tags: ["nodejs", "express", "uploads", "images"],
    status: "published",
    excerpt:
      "A complete guide to handling image uploads in Express using multer for multipart parsing and sharp for resizing and converting to WebP.",
    body: `## Why Process Images on Upload?

Storing the raw file users upload is a bad idea. A user might upload a 12 MB DSLR photo for a blog cover. Your page would load slowly, cost more bandwidth, and waste disk space. Processing on upload lets you standardise size, format, and quality once — and serve optimised assets forever.

## Setup

\`\`\`bash
npm install multer sharp
\`\`\`

## Multer Configuration

Use \`memoryStorage\` so the file stays in memory for sharp to process, without writing the original to disk first:

\`\`\`js
const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, WebP allowed'));
  },
});
\`\`\`

## Processing with Sharp

\`\`\`js
const sharp = require('sharp');
const path  = require('path');
const { v4: uuidv4 } = require('uuid');

async function processImage(req, res, next) {
  if (!req.file) return next();
  const filename = \`\${uuidv4()}.webp\`;
  const outPath  = path.join(__dirname, '../../public/uploads', filename);

  await sharp(req.file.buffer)
    .resize(1200, 630, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(outPath);

  req.file.savedPath = \`/uploads/\${filename}\`;
  next();
}
\`\`\`

## Applying to a Route

\`\`\`js
router.post('/posts/create',
  isAuthenticated,
  upload.single('cover_image'),
  processImage,
  validate,
  postCtrl.create
);
\`\`\`

## Accessing the Path in the Controller

\`\`\`js
exports.create = async (req, res) => {
  const coverImage = req.file?.savedPath ?? null;
  await postService.create({ ...req.body, coverImage });
};
\`\`\`

The \`position: 'attention'\` option in sharp uses entropy detection to crop around the most visually interesting part of the image — faces, high-contrast regions — rather than a dumb centre crop.`,
  },
  {
    title: "EJS Layouts and Partials Without a Plugin",
    tags: ["ejs", "express", "templating", "frontend"],
    status: "published",
    excerpt:
      "How to build a clean layout system in EJS using a renderWithLayout helper, shared partials, and flash message middleware — no extra plugins required.",
    body: `## The Problem with EJS

Unlike Handlebars or Blade, EJS has no built-in layout system. Every view renders independently. Without a pattern, you end up copy-pasting the same \`<head>\`, navbar, and footer into every file.

## The renderWithLayout Pattern

The trick is to render the inner view to a string first, then pass that string as a \`body\` variable into the base layout:

\`\`\`js
// src/helpers/renderWithLayout.js
const ejs  = require('ejs');
const path = require('path');

async function renderWithLayout(res, view, locals = {}) {
  const viewPath = path.join(__dirname, '../../views', view + '.ejs');
  const body     = await ejs.renderFile(viewPath, { ...res.locals, ...locals });
  res.render('layouts/base', { ...locals, body });
}

module.exports = renderWithLayout;
\`\`\`

The base layout outputs \`body\` with \`<%-\` (unescaped) because it is already-rendered HTML:

\`\`\`html
<!-- views/layouts/base.ejs -->
<main class="max-w-5xl mx-auto px-4 py-8">
  <%- include('../partials/flash') %>
  <%- body %>
</main>
\`\`\`

## Partials

Break repeated UI into partials and include them anywhere:

\`\`\`html
<%- include('../partials/navbar') %>
<%- include('../partials/pagination', { pagination }) %>
<%- include('../partials/csrf') %>
\`\`\`

## Flash Messages

Flash messages need middleware that exposes them to \`res.locals\` and then clears them from the session so they only appear once:

\`\`\`js
app.use((req, res, next) => {
  res.locals.flash  = req.session.flash  || {};
  res.locals.errors = req.session.errors || [];
  delete req.session.flash;
  delete req.session.errors;
  next();
});
\`\`\`

Set a flash anywhere in a controller:

\`\`\`js
req.session.flash = { success: 'Post published!' };
res.redirect('/posts');
\`\`\`

## Usage in a Controller

\`\`\`js
const render = require('../helpers/renderWithLayout');

exports.index = async (req, res) => {
  const { rows: posts, pagination } = await postService.getPublishedPosts({
    page: req.query.page,
  });
  render(res, 'posts/index', { title: 'All Posts', posts, pagination });
};
\`\`\``,
  },
  {
    title: "Pagination from Scratch with MySQL LIMIT and OFFSET",
    tags: ["mysql", "nodejs", "pagination", "backend"],
    status: "published",
    excerpt:
      "Build a reusable pagination utility for Express and MySQL using COUNT(*), LIMIT, and OFFSET — with a clean EJS partial for the navigation UI.",
    body: `## How Pagination Works in SQL

MySQL's \`LIMIT\` and \`OFFSET\` clauses are the foundation. \`LIMIT\` caps how many rows are returned; \`OFFSET\` skips a number of rows from the start of the result.

\`\`\`sql
-- Page 1: rows 1-10
SELECT * FROM posts ORDER BY published_at DESC LIMIT 10 OFFSET 0;

-- Page 2: rows 11-20
SELECT * FROM posts ORDER BY published_at DESC LIMIT 10 OFFSET 10;

-- Page N formula: OFFSET = (page - 1) * perPage
\`\`\`

## The Reusable Paginate Function

\`\`\`js
async function paginate(db, { countSql, dataSql, params = [], page = 1, perPage = 10 }) {
  page    = Math.max(1, parseInt(page)    || 1);
  perPage = Math.min(100, Math.max(1, parseInt(perPage) || 10));
  const offset = (page - 1) * perPage;

  const [[{ total }]] = await db.execute(countSql, params);
  const [rows]        = await db.execute(dataSql, [...params, Number(perPage), Number(offset)]);

  const totalPages = Math.ceil(total / perPage);

  return {
    rows,
    pagination: {
      total: Number(total), page, perPage, totalPages,
      hasPrev: page > 1,         hasNext: page < totalPages,
      prevPage: page - 1,        nextPage: page + 1,
    },
  };
}
\`\`\`

The key insight: \`LIMIT\` and \`OFFSET\` must be \`Number\` — not strings — or mysql2 will throw an invalid params error.

## Calling It

\`\`\`js
const { rows: posts, pagination } = await paginate(db, {
  countSql: "SELECT COUNT(*) AS total FROM posts WHERE status = 'published'",
  dataSql: \`
    SELECT p.title, p.slug, u.username AS author
    FROM   posts p JOIN users u ON u.id = p.user_id
    WHERE  p.status = 'published'
    ORDER  BY p.published_at DESC
    LIMIT  ? OFFSET ?\`,
  params: [],
  page:    req.query.page,
  perPage: 10,
});
\`\`\`

## Performance Note

\`OFFSET\` gets slower as it grows — on page 1000, MySQL still reads and discards 9990 rows before returning 10. For very large datasets, use keyset pagination (also called cursor pagination) instead, filtering on the last seen \`id\` or \`published_at\` from the previous page.`,
  },
  {
    title: "Draft Post: Advanced MySQL JSON Columns",
    tags: ["mysql", "json", "database", "advanced"],
    status: "draft",
    excerpt:
      "Exploring MySQL JSON column type for flexible schema design — storing, querying, and indexing JSON data efficiently.",
    body: `## Why JSON Columns?

Sometimes your data doesn't fit neatly into fixed columns. Tags, metadata, configuration options, feature flags — these are all great candidates for a JSON column.

MySQL's native JSON type (introduced in 5.7) is not just a TEXT column with JSON stored in it. MySQL parses and validates the JSON on write, stores it in a binary format optimised for reads, and exposes a rich set of functions for querying inside the document.

## Storing JSON

\`\`\`sql
-- tags stored as a JSON array
INSERT INTO posts (id, title, tags) VALUES (UUID(), 'My Post', '["nodejs","mysql"]');
\`\`\`

From Node.js always use \`JSON.stringify()\` before inserting:

\`\`\`js
await db.execute(
  'INSERT INTO posts (id, title, tags) VALUES (?, ?, ?)',
  [uuidv4(), 'My Post', JSON.stringify(['nodejs', 'mysql'])]
);
\`\`\`

## Querying JSON

\`\`\`sql
-- Extract a value
SELECT JSON_EXTRACT(tags, '$[0]') FROM posts;  -- "nodejs"
-- Shorthand
SELECT tags->>'$[0]' FROM posts;               -- nodejs (unquoted)

-- Filter by tag value
SELECT title FROM posts
WHERE JSON_CONTAINS(tags, '"nodejs"', '$');

-- Filter by object key
SELECT * FROM users
WHERE JSON_EXTRACT(meta, '$.theme') = 'dark';
\`\`\`

## Generated Columns + Index

You cannot index a JSON column directly, but you can create a generated column that extracts a value and index that:

\`\`\`sql
ALTER TABLE users
  ADD COLUMN theme VARCHAR(20)
    GENERATED ALWAYS AS (JSON_UNQUOTE(meta->>'$.theme')) STORED,
  ADD INDEX idx_theme (theme);
\`\`\`

Now \`WHERE theme = 'dark'\` uses the index even though the data lives in the JSON column.

This post is still a draft — more examples coming soon.`,
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeSlug(title) {
  return slugify(title, { lower: true, strict: true });
}

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 19).replace("T", " ");
}

// ── Seeder ────────────────────────────────────────────────────────────────────

async function seed() {
  if (process.argv.includes("--fresh")) {
    console.log("🗑  Wiping tables...");
    await db.execute("SET FOREIGN_KEY_CHECKS = 0");
    await db.execute("TRUNCATE TABLE comments");
    await db.execute("TRUNCATE TABLE posts");
    await db.execute("TRUNCATE TABLE users");
    await db.execute("SET FOREIGN_KEY_CHECKS = 1");
    console.log("   ✔ Tables cleared\n");
  }

  console.log("🌱 Starting seeder...\n");

  // ── 1. Users ────────────────────────────────────────────────────────────────
  console.log("👤 Seeding users...");
  const insertedUsers = [];

  for (const user of USERS) {
    // Check if user already exists
    const [existing] = await db.execute(
      "SELECT id FROM users WHERE email = ?",
      [user.email],
    );

    if (existing.length > 0) {
      console.log(`   ↳ Skipped (already exists): ${user.email}`);
      insertedUsers.push({ ...user, id: existing[0].id });
      continue;
    }

    const hash = await bcrypt.hash(user.password, 12);
    await db.execute(
      `INSERT INTO users (id, username, email, password, role)
       VALUES (?, ?, ?, ?, ?)`,
      [user.id, user.username, user.email, hash, user.role],
    );
    insertedUsers.push(user);
    console.log(`   ✔ Created: ${user.email} (${user.role})`);
  }

  // ── 2. Posts ────────────────────────────────────────────────────────────────
  console.log("\n📝 Seeding posts...");
  let postCount = 0;
  let skipCount = 0;

  for (let i = 0; i < POST_TEMPLATES.length; i++) {
    const template = POST_TEMPLATES[i];
    const slug = makeSlug(template.title);

    // Check for duplicate slug
    const [existing] = await db.execute("SELECT id FROM posts WHERE slug = ?", [
      slug,
    ]);

    if (existing.length > 0) {
      console.log(`   ↳ Skipped (slug exists): ${slug}`);
      skipCount++;
      continue;
    }

    const id = uuidv4();
    const author = randomItem(insertedUsers);
    const publishedAt =
      template.status === "published" ? daysAgo(i * 3 + 1) : null;
    const viewCount =
      template.status === "published"
        ? Math.floor(Math.random() * 800) + 20
        : 0;

    await db.execute(
      `INSERT INTO posts
         (id, user_id, title, slug, body, excerpt, status, tags, view_count, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        author.id,
        template.title,
        slug,
        template.body,
        template.excerpt,
        template.status,
        JSON.stringify(template.tags),
        viewCount,
        publishedAt,
      ],
    );

    postCount++;
    console.log(`   ✔ [${template.status}] ${template.title}`);
  }

  // ── 3. Comments ─────────────────────────────────────────────────────────────
  console.log("\n💬 Seeding comments...");

  const [publishedPosts] = await db.execute(
    "SELECT id FROM posts WHERE status = 'published'",
  );

  const COMMENT_BODIES = [
    "Great post! Really helped me understand this topic.",
    "This is exactly what I was looking for. Thank you!",
    "Could you expand on the security implications here?",
    "I had the same issue and this solved it perfectly.",
    "Does this approach scale well for larger datasets?",
    "Very clear explanation. Bookmarked for future reference.",
    "One thing worth noting — this also works well with TypeScript.",
    "I ran into a similar problem last week. Wish I had found this then.",
    "Nice write-up. The code examples are really clean.",
    "Question: how would you handle this in a microservices setup?",
  ];

  const REPLY_BODIES = [
    "Good point! Worth exploring in a follow-up post.",
    "Agreed, and it also pairs nicely with connection pooling.",
    "I had the same question — let me know if you find an answer!",
    "Yes, definitely scales well once you add proper indexes.",
    "Thanks for reading! Happy to expand on that.",
  ];

  let commentCount = 0;

  for (const post of publishedPosts) {
    // 2–4 top-level comments per post
    const topLevelCount = Math.floor(Math.random() * 3) + 2;

    const topLevelIds = [];
    for (let i = 0; i < topLevelCount; i++) {
      const commentId = uuidv4();
      const author = randomItem(insertedUsers);

      await db.execute(
        `INSERT INTO comments (id, post_id, user_id, parent_id, body)
         VALUES (?, ?, ?, NULL, ?)`,
        [commentId, post.id, author.id, randomItem(COMMENT_BODIES)],
      );
      topLevelIds.push(commentId);
      commentCount++;
    }

    // 1 reply to the first comment of each post
    if (topLevelIds.length > 0) {
      const replyAuthor = randomItem(insertedUsers);
      await db.execute(
        `INSERT INTO comments (id, post_id, user_id, parent_id, body)
         VALUES (?, ?, ?, ?, ?)`,
        [
          uuidv4(),
          post.id,
          replyAuthor.id,
          topLevelIds[0],
          randomItem(REPLY_BODIES),
        ],
      );
      commentCount++;
    }
  }

  console.log(`   ✔ Created ${commentCount} comments`);

  // ── Summary ──────────────────────────────────────────────────────────────────
  console.log("\n" + "─".repeat(40));
  console.log("✅ Seeding complete!\n");
  console.log(`   Users   : ${insertedUsers.length}`);
  console.log(`   Posts   : ${postCount} created, ${skipCount} skipped`);
  console.log(`   Comments: ${commentCount}`);
  console.log("\n📋 Test credentials:");
  USERS.forEach((u) => {
    console.log(`   ${u.role.padEnd(6)} → ${u.email} / ${u.password}`);
  });
  console.log("─".repeat(40));

  await db.end();
}

seed().catch((err) => {
  console.error("\n❌ Seeder failed:", err.message);
  process.exit(1);
});
