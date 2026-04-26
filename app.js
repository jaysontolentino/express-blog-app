require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const session = require("express-session");
const csurf = require("csurf");
const path = require("path");
const { renderMarkdown } = require("./src/helpers/markdown");
const MySQLStore = require("express-mysql-session")(session);
const flash = require("./src/middlewares/flash");

const authRoute = require("./src/routes/auth");
const postsRoute = require("./src/routes/posts");

const app = express();

// ── Security headers (helmet) ───────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "cdn.tailwindcss.com", "'unsafe-inline'"], // adjust as needed
        styleSrc: ["'self'", "https://fonts.googleapis.com", "'unsafe-inline'"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
      },
    },
  }),
);

// ── Rate limiting ───────────────────────────────────────────────────────────
const globalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many login attempts",
});
app.use(globalLimiter);

// ── Logging ─────────────────────────────────────────────────────────────────
app.use(morgan("combined"));

// ── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// ── Sessions stored in MySQL ─────────────────────────────────────────────────

const options = {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
};

const sessionStore = new MySQLStore(options);

app.use(
  session({
    secret: process.env.SESSION_SECRET, // 32+ random bytes
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      httpOnly: true, // JS cannot access the cookie
      secure: process.env.NODE_ENV === "production", // HTTPS only in prod
      sameSite: "lax", // CSRF protection
      maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
    },
  }),
);

// Flash middleware
app.use(flash);

// Render markdown middleware
app.use((req, res, next) => {
  res.locals.renderMarkdown = renderMarkdown; // available in all views
  next();
});

// ── CSRF protection ──────────────────────────────────────────────────────────
app.use(csurf());
app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken(); // available in all EJS views
  res.locals.user = req.session.user ?? null;
  next();
});

// ── View engine ──────────────────────────────────────────────────────────────
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ── Static files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ── Routes ───────────────────────────────────────────────────────────────────
app.use("/auth", authLimiter, authRoute);
app.use("/posts", postsRoute);
// app.use("/comments", require("./src/routes/comments"));
// app.use("/admin", require("./src/routes/admin"));
app.use("/", postsRoute); // homepage

// ── 404 handler (after all routes) ───────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render("errors/error", { status: 404 });
});

// ── Global error handler (must have 4 params) ─────────────────────────────────
app.use((err, req, res, next) => {
  // CSRF token mismatch
  if (err.code === "EBADCSRFTOKEN") {
    return res.status(403).render("errors/error", {
      status: 403,
      message: "Form expired. Please try again.",
    });
  }

  const status = err.status || err.statusCode || 500;

  res.status(status).render("errors/error", {
    status,
    // Only expose message if the error explicitly marks itself safe
    message: err.expose ? err.message : null,
    // Only show stack trace in development
    stack: process.env.NODE_ENV === "development" ? err.stack : null,
  });
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on :${PORT}`));
