const router = require("express").Router();
const { body } = require("express-validator");
const validate = require("../middlewares/validate");
const authCtrl = require("../controllers/authController");

router.get("/register", authCtrl.showRegister);
router.post(
  "/register",
  [
    body("username").trim().isLength({ min: 3, max: 50 }).escape(),
    body("email").isEmail().normalizeEmail(),
    body("password")
      .isLength({ min: 8 })
      .matches(/[A-Z]/)
      .withMessage("password must contain uppercase")
      .matches(/[0-9]/)
      .withMessage("Password must contain a number"),
  ],
  validate,
  authCtrl.register,
);

router.get("/login", authCtrl.showLogin);
router.post(
  "/login",
  [body("email").isEmail().normalizeEmail(), body("password").notEmpty()],
  validate,
  authCtrl.login,
);

router.post("/logout", authCtrl.logout);
module.exports = router;
