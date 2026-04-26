const renderWithLayout = require("../helpers/renderWithLayout");
const postService = require("../services/postService");

exports.index = async (req, res) => {
  try {
    const pagination = await postService.getPublishedPosts();
    await renderWithLayout(res, "posts/index", {
      posts: pagination.rows,
      pagination,
    });
  } catch (error) {
    console.log(error);
  }
};

exports.show = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const [post] = await postService.findBySlug(slug);
    const comments = post ? await postService.getCommentsForPost(post.id) : [];

    await renderWithLayout(res, "posts/show", { post, comments });
  } catch (error) {
    console.log(error);
  }
};

exports.search = async (req, res) => {
  const q = (req.query.q || "").trim().slice(0, 100); // sanitise length

  if (!q) return res.redirect("/posts");

  try {
    const results = await postService.search(q);
    renderWithLayout(res, "posts/search", {
      title: `Search: ${q}`,
      results,
      query: q,
    });
  } catch (err) {
    console.error(err);
    req.session.flash = { error: "Search failed" };
    res.redirect("/posts");
  }
};

exports.showCreate = (req, res) => {
  renderWithLayout(res, "posts/create");
};

exports.create = async (req, res) => {
  try {
    const { title, body, excerpt, tags, status } = req.body;
    const coverImage = req.file?.savedPath ?? null;

    // Parse comma-separated tags into array
    const tagArray = tags
      ? tags
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 10)
      : [];

    const { slug } = await postService.create({
      userId: req.session.user.id,
      title,
      body,
      excerpt,
      tags: tagArray,
      status,
      coverImage,
    });

    req.session.flash = { success: "Post created!" };
    res.redirect(`/posts/${slug}`);
  } catch (err) {
    console.error(err);
    req.session.flash = { error: err.message };
    req.session.errors = [{ msg: err.message }];
    res.redirect("back");
  }
};
