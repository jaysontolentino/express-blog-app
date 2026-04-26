const db = require("../config/db");

const adminService = {
  async getStats() {
    const [[{ totalPosts }]] = await db.execute(
      `SELECT COUNT(*) AS totalPosts    FROM posts`,
    );
    const [[{ totalUsers }]] = await db.execute(
      `SELECT COUNT(*) AS totalUsers    FROM users`,
    );
    const [[{ totalComments }]] = await db.execute(
      `SELECT COUNT(*) AS totalComments FROM comments`,
    );
    const [[{ totalViews }]] = await db.execute(
      `SELECT COALESCE(SUM(view_count), 0) AS totalViews FROM posts`,
    );
    const [[{ drafts }]] = await db.execute(
      `SELECT COUNT(*) AS drafts FROM posts WHERE status = 'draft'`,
    );
    return { totalPosts, totalUsers, totalComments, totalViews, drafts };
  },

  async getRecentPosts({ page = 1, perPage = 20 } = {}) {
    const paginate = require("./paginate");
    return paginate(db, {
      countSql: `SELECT COUNT(*) AS total FROM posts`,
      dataSql: `
        SELECT p.id, p.title, p.slug, p.status, p.view_count, p.created_at,
               u.username AS author_name
        FROM   posts p
        JOIN   users u ON u.id = p.user_id
        ORDER  BY p.created_at DESC
        LIMIT  ? OFFSET ?`,
      params: [],
      page,
      perPage,
    });
  },

  async getUsers({ page = 1, perPage = 20 } = {}) {
    const paginate = require("./paginate");
    return paginate(db, {
      countSql: `SELECT COUNT(*) AS total FROM users`,
      dataSql: `
        SELECT id, username, email, role, is_active, created_at,
               (SELECT COUNT(*) FROM posts WHERE user_id = users.id) AS post_count
        FROM   users
        ORDER  BY created_at DESC
        LIMIT  ? OFFSET ?`,
      params: [],
      page,
      perPage,
    });
  },

  async toggleUserActive(userId) {
    await db.execute(
      `UPDATE users SET is_active = NOT is_active WHERE id = ?`,
      [userId],
    );
  },

  async setUserRole(userId, role) {
    if (!["user", "admin"].includes(role)) throw new Error("Invalid role");
    await db.execute(`UPDATE users SET role = ? WHERE id = ?`, [role, userId]);
  },

  async deletePost(postId) {
    await db.execute(`DELETE FROM posts WHERE id = ?`, [postId]);
  },
};

module.exports = adminService;
