const { flashRedirect } = require("../helpers/redirect");
const authService = require("../services/authService");

exports.showLogin = (req, res) => {
  res.render("auth/login", {
    flash: res.locals.flash || {},
    errors: res.locals.errors || [],
  });
};

exports.showRegister = (req, res) => {
  res.render("auth/register", {
    flash: res.locals.flash || {},
    errors: res.locals.errors || [],
    formData: req.session.formData || {}, // repopulate fields on error
  });
};

exports.login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const authenticatedUser = await authService.login({ email, password });
    req.session.user = authenticatedUser;
    flashRedirect(req, res, "success", "Welcome!", "/posts");
  } catch (error) {
    flashRedirect(
      req,
      res,
      "error",
      error?.message ?? "Login error",
      "/auth/login",
    );
  }
};

exports.register = async (req, res, next) => {
  const { username, email, password } = req.body;

  try {
    await authService.register({ username, email, password });
    flashRedirect(
      req,
      res,
      "success",
      "Account created! Please login",
      "/auth/login",
    );
  } catch (error) {
    flashRedirect(
      req,
      res,
      "error",
      error?.message ?? "Register error",
      "/auth/register",
    );
  }
};

exports.logout = async (req, res, next) => {
  req.session.destroy((err) => {
    if (err) console.error("Session destroy error:", err);
    res.clearCookie("connect.sid");
    res.redirect("/auth/login");
  });
};
