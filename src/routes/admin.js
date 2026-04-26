const router = require("express").Router();
const { isAuthenticated, isAdmin } = require("../middleware/auth");
const adminService = require("../services/adminService");
const render = require("../helpers/renderWithLayout");

router.use(isAuthenticated, isAdmin);

router.get("/", async (req, res) => {
  const stats = await adminService.getStats();
  const { rows: posts, pagination } = await adminService.getRecentPosts({
    page: req.query.page,
  });
  render(res, "admin/dashboard", { title: "Admin", stats, posts, pagination });
});

router.get("/users", async (req, res) => {
  const { rows: users, pagination } = await adminService.getUsers({
    page: req.query.page,
  });
  render(res, "admin/users", { title: "Users", users, pagination });
});

router.post("/users/:id/toggle", async (req, res) => {
  await adminService.toggleUserActive(req.params.id);
  res.redirect("back");
});

router.post("/users/:id/role", async (req, res) => {
  await adminService.setUserRole(req.params.id, req.body.role);
  res.redirect("back");
});

router.post("/posts/:id/delete", async (req, res) => {
  await adminService.deletePost(req.params.id);
  req.session.flash = { success: "Post deleted" };
  res.redirect("/admin");
});

module.exports = router;
