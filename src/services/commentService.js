const db = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const commentService = {
  async create({ postId, userId, body, parentId = null }) {
    // Validate parent belongs to the same post (prevents cross-post nesting)
    if (parentId) {
      const [rows] = await db.execute(
        `SELECT id FROM comments WHERE id = ? AND post_id = ?`,
        [parentId, postId],
      );
      if (!rows.length) throw new Error("Invalid parent comment");
    }

    const id = uuidv4();
    await db.execute(
      `INSERT INTO comments (id, post_id, user_id, parent_id, body)
       VALUES (?, ?, ?, ?, ?)`,
      [id, postId, userId, parentId, body],
    );
    return id;
  },

  async getForPost(postId) {
    const [rows] = await db.execute(
      `SELECT c.id, c.body, c.parent_id, c.created_at,
              u.username, u.avatar_url
       FROM   comments c
       JOIN   users u ON u.id = c.user_id
       WHERE  c.post_id    = ?
         AND  c.is_visible = 1
       ORDER  BY c.created_at ASC`,
      [postId],
    );
    return buildTree(rows);
  },

  async delete(commentId, requestingUserId, isAdmin) {
    const [rows] = await db.execute(
      `SELECT user_id FROM comments WHERE id = ?`,
      [commentId],
    );
    if (!rows.length) throw new Error("Comment not found");
    if (!isAdmin && rows[0].user_id !== requestingUserId)
      throw new Error("Forbidden");
    // Soft delete — preserve thread structure
    await db.execute(`UPDATE comments SET is_visible = 0 WHERE id = ?`, [
      commentId,
    ]);
  },
};

function buildTree(flat) {
  const map = {},
    roots = [];
  flat.forEach((c) => (map[c.id] = { ...c, replies: [] }));
  flat.forEach((c) => {
    if (c.parent_id && map[c.parent_id])
      map[c.parent_id].replies.push(map[c.id]);
    else roots.push(map[c.id]);
  });
  return roots;
}

module.exports = commentService;
