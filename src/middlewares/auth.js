exports.isAuthenticated = (req, res, next) => {
  if (req.session?.user) return next();
  req.session.returnTo = req.originalUrl;        // redirect back after login
  res.redirect('/auth/login');
};

exports.isAdmin = (req, res, next) => {
  if (req.session?.user?.role === 'admin') return next();
  res.status(403).render('error', { message: 'Forbidden' });
};

exports.isOwnerOrAdmin = (resourceUserId) => (req, res, next) => {
  const { id, role } = req.session.user ?? {};
  if (role === 'admin' || id === resourceUserId) return next();
  res.status(403).render('error', { message: 'Forbidden' });
};