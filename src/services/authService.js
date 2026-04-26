// src/services/authService.js
const db = require("../config/db");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const SALT_ROUNDS = 12; // ≥12 for production

const authService = {
  async register({ username, email, password }) {
    // 1. Check uniqueness before hashing (saves CPU)
    const [existing] = await db.execute(
      `SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1`,
      [email, username],
    );
    if (existing.length) throw new Error("Email or username already taken");

    // 2. Hash password — NEVER store plaintext
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const id = uuidv4();

    await db.execute(
      `INSERT INTO users (id, username, email, password) VALUES (?, ?, ?, ?)`,
      [id, username, email, hash],
    );
    return { id, username, email };
  },

  async login({ email, password }) {
    // Always fetch the row first, then compare — prevents timing attacks
    const [rows] = await db.execute(
      `SELECT id, username, email, password, role, is_active
       FROM   users WHERE email = ? LIMIT 1`,
      [email],
    );

    const user = rows[0];
    // Use a dummy compare even when user not found — constant-time response
    const dummy = "$2b$12$invalidhashfortimingprotection0000000000000000000000";
    const match = await bcrypt.compare(password, user?.password ?? dummy);

    if (!user || !match) throw new Error("Invalid credentials");
    if (!user.is_active) throw new Error("Account is disabled");

    // Return safe user object — never include password in session
    const { password: _, ...safeUser } = user;
    return safeUser;
  },
};

module.exports = authService;
