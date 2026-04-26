/**
 * Set a flash message and redirect — always waits for session.save().
 * Usage: flashRedirect(req, res, 'success', 'Post created!', '/posts');
 */
function flashRedirect(req, res, type, message, location) {
  req.session.flash = { [type]: message };
  req.session.save(() => res.redirect(location));
}

/**
 * Set validation errors and redirect back.
 * Usage: flashErrors(req, res, errors.array());
 */
function flashErrors(req, res, errors) {
  req.session.errors = errors;
  req.session.save(() => res.redirect(req.originalUrl || "/"));
}

module.exports = { flashRedirect, flashErrors };
