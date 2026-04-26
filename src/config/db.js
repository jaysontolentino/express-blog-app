// src/config/db.js
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Hardening
  charset: "utf8mb4",
  multipleStatements: false, // NEVER enable — SQL injection risk
});

// Verify connection on startup
pool
  .getConnection()
  .then((conn) => {
    conn.release();
    console.log("✔ DB connected");
  })
  .catch((err) => {
    console.error("✘ DB connection failed:", err);
    process.exit(1);
  });

module.exports = pool;
