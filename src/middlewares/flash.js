module.exports = (req, res, next) => {
  // Read from session FIRST, copy to locals, THEN delete
  res.locals.flash = req.session.flash ? { ...req.session.flash } : {};
  res.locals.errors = req.session.errors || [];
  res.locals.user = req.session.user ?? null;

  // Delete AFTER copying — not before
  delete req.session.flash;
  delete req.session.errors;

  next();
};
