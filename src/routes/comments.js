const router = require("express").Router();
const { body } = require("express-validator");
const validate = require("../middleware/validate");
const { isAuthenticated } = require("../middleware/auth");
const commentService = require("../services/commentService");

router.post(
  "/:postId",
  isAuthenticated,
  [
    body("body").trim().notEmpty().isLength({ max: 2000 }).escape(),
    body("parent_id").optional().isUUID(),
  ],
  validate,
  async (req, res) => {
    try {
      await commentService.create({
        postId: req.params.postId,
        userId: req.session.user.id,
        body: req.body.body,
        parentId: req.body.parent_id || null,
      });
      req.session.flash = { success: "Comment posted!" };
    } catch (err) {
      req.session.flash = { error: err.message };
    }
    res.redirect("back");
  },
);

router.post("/:id/delete", isAuthenticated, async (req, res) => {
  try {
    await commentService.delete(
      req.params.id,
      req.session.user.id,
      req.session.user.role === "admin",
    );
  } catch (err) {
    req.session.flash = { error: err.message };
  }
  res.redirect("back");
});

module.exports = router;
