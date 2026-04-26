const express = require("express");
const router = express.Router();
const { upload, processImage } = require("../middlewares/upload");
const { isAuthenticated } = require("../middlewares/auth");
const { body } = require("express-validator");
const postCtrl = require("../controllers/postController");
const validate = require("../middlewares/validate");

router.get("/", postCtrl.index);

router.get("/:slug", postCtrl.show);

router.get("/search", postCtrl.search);

router.get("/create", postCtrl.showCreate);
router.post(
  "/create",
  isAuthenticated,
  upload.single("cover_image"), // field name must match the form
  processImage,
  [
    body("title").trim().notEmpty().isLength({ max: 255 }).escape(),
    body("body").trim().notEmpty(),
    body("excerpt").trim().isLength({ max: 500 }).escape(),
    body("tags").optional().trim(),
    body("status").isIn(["draft", "published"]),
  ],
  validate,
  postCtrl.create,
);

module.exports = router;
