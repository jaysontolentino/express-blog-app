const ejs  = require('ejs');
const path = require('path');

/**
 * Renders a view into the base layout.
 * Usage: renderWithLayout(res, 'posts/index', { posts, title: 'Home' })
 */
async function renderWithLayout(res, view, locals = {}) {
  const viewPath   = path.join(__dirname, '../../views', view + '.ejs');
  const body       = await ejs.renderFile(viewPath, { ...res.locals, ...locals });
  res.render('layouts/base', { ...locals, body });
}

module.exports = renderWithLayout;