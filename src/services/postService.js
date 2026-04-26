// src/services/postService.js
const db = require("../config/db");
const { v4: uuidv4 } = require("uuid");
const slugify = require("slugify");

const paginate = require("./paginate");

const postService = {
  // ── Basic parameterised SELECT ──────────────────────────────────────────────
  async findPublished({ limit = 10, offset = 0 } = {}) {
    const [rows] = await db.execute(
      `SELECT p.id, p.title, p.slug, p.excerpt, p.cover_image,
              p.published_at, p.view_count,
              p.tags,                              -- raw JSON column
              u.username AS author_name, u.avatar_url AS author_avatar
       FROM   posts p
       JOIN   users u ON u.id = p.user_id
       WHERE  p.status = 'published'
       ORDER  BY p.published_at DESC
       LIMIT  ? OFFSET ?`,
      [limit, offset],
    );
    // Parse JSON column for each row
    return rows.map((r) => ({ ...r, tags: r.tags ? JSON.parse(r.tags) : [] }));
  },

  // ── JSON column: filter posts by tag ───────────────────────────────────────
  async findByTag(tag) {
    const [rows] = await db.execute(
      `SELECT p.id, p.title, p.slug, p.published_at, u.username AS author_name
       FROM   posts p
       JOIN   users u ON u.id = p.user_id
       WHERE  p.status = 'published'
         AND  JSON_CONTAINS(p.tags, ?, '$')
       ORDER  BY p.published_at DESC`,
      [JSON.stringify(tag)], // must be valid JSON value
    );
    return rows;
  },

  async findBySlug(slug) {
    const [post] = await db.execute(
      `SELECT p.*, u.username as author_name FROM posts p JOIN users u ON u.id = p.user_id WHERE p.slug = ? ORDER BY p.published_at DESC`,
      [slug],
    );
    return post;
  },

  // ── Full-text search ────────────────────────────────────────────────────────
  async search(query) {
    if (!query) return [];

    // Try FULLTEXT first (requires ≥3 chars by default in MySQL)
    if (query.length >= 3) {
      const [rows] = await db.execute(
        `SELECT p.id, p.title, p.slug, p.excerpt, p.published_at,
              u.username AS author_name,
              MATCH(p.title, p.body) AGAINST (? IN NATURAL LANGUAGE MODE) AS score
       FROM   posts p
       JOIN   users u ON u.id = p.user_id
       WHERE  p.status = 'published'
         AND  MATCH(p.title, p.body) AGAINST (? IN NATURAL LANGUAGE MODE)
       ORDER  BY score DESC
       LIMIT  20`,
        [query, query],
      );
      if (rows.length) return rows;
    }

    // Fallback: LIKE for short queries or zero FULLTEXT results
    const like = `%${query}%`;
    const [rows] = await db.execute(
      `SELECT p.id, p.title, p.slug, p.excerpt, p.published_at,
            u.username AS author_name
     FROM   posts p
     JOIN   users u ON u.id = p.user_id
     WHERE  p.status = 'published'
       AND (p.title LIKE ? OR p.excerpt LIKE ?)
     ORDER  BY p.published_at DESC
     LIMIT  20`,
      [like, like],
    );
    return rows;
  },

  // ── INSERT with UUID ────────────────────────────────────────────────────────
  async create({ userId, title, body, excerpt, tags = [], status = "draft" }) {
    const id = uuidv4();
    const slug = slugify(title, { lower: true, strict: true });
    await db.execute(
      `INSERT INTO posts (id, user_id, title, slug, body, excerpt, tags, status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?,
               IF(? = 'published', NOW(), NULL))`,
      [
        id,
        userId,
        title,
        slug,
        body,
        excerpt,
        JSON.stringify(tags),
        status,
        status,
      ],
    );
    return { id, slug };
  },

  // ── UPDATE with only changed fields ────────────────────────────────────────
  async update(id, { title, body, excerpt, tags, status }) {
    await db.execute(
      `UPDATE posts
       SET    title        = ?,
              body         = ?,
              excerpt      = ?,
              tags         = ?,
              status       = ?,
              published_at = IF(status != 'published' AND ? = 'published', NOW(), published_at)
       WHERE  id = ?`,
      [title, body, excerpt, JSON.stringify(tags), status, status, id],
    );
  },

  // ── Threaded comments with JOIN ─────────────────────────────────────────────
  async getCommentsForPost(postId) {
    const [rows] = await db.execute(
      `SELECT c.id, c.body, c.parent_id, c.created_at,
              u.username, u.avatar_url
       FROM   comments c
       JOIN   users u ON u.id = c.user_id
       WHERE  c.post_id   = ?
         AND  c.is_visible = 1
       ORDER  BY c.created_at ASC`,
      [postId],
    );
    // Nest replies client-side to avoid recursive SQL
    return buildCommentTree(rows);
  },

  // ── Increment view count atomically ────────────────────────────────────────
  async incrementViews(postId) {
    await db.execute(
      `UPDATE posts SET view_count = view_count + 1 WHERE id = ?`,
      [postId],
    );
  },

  // ── Transaction example ─────────────────────────────────────────────────────
  async deleteWithComments(postId, requestingUserId, isAdmin) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.execute(
        `SELECT user_id FROM posts WHERE id = ?`,
        [postId],
      );
      if (!rows.length) throw new Error("Post not found");
      if (!isAdmin && rows[0].user_id !== requestingUserId)
        throw new Error("Forbidden");

      await conn.execute(`DELETE FROM comments WHERE post_id = ?`, [postId]);
      await conn.execute(`DELETE FROM posts    WHERE id      = ?`, [postId]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
  async getPublishedPosts({ page, perPage } = {}) {
    return await paginate(db, {
      countSql: `SELECT COUNT(*) AS total FROM posts WHERE status = ?`,
      dataSql: `
      SELECT p.id, p.title, p.slug, p.excerpt, p.cover_image,
             p.published_at, p.view_count, p.tags,
             u.username AS author_name
      FROM   posts p
      JOIN   users u ON u.id = p.user_id
      WHERE  p.status = ?
      ORDER  BY p.published_at DESC
      LIMIT  ? OFFSET ?`,
      params: ["published"],
      page,
      perPage,
    });
  },
};

// Helper: flat list → nested tree
function buildCommentTree(comments) {
  const map = {},
    roots = [];
  comments.forEach((c) => {
    map[c.id] = { ...c, replies: [] };
  });
  comments.forEach((c) => {
    if (c.parent_id && map[c.parent_id])
      map[c.parent_id].replies.push(map[c.id]);
    else roots.push(map[c.id]);
  });
  return roots;
}

module.exports = postService;
