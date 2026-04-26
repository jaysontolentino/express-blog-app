const { validationResult } = require("express-validator");
const { flashErrors } = require("../helpers/redirect");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Flash errors back into session, then redirect back
    const _errors = errors.array();
    return flashErrors(req, res, _errors);
  }
  next();
};

module.exports = validate;
