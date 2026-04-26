// src/helpers/markdown.js
const { marked } = require("marked");
const createDOMPurify = require("dompurify");
const { JSDOM } = require("jsdom");

const window = new JSDOM("").window;
const DOMPurify = createDOMPurify(window);

// Configure marked
marked.setOptions({
  gfm: true, // GitHub flavoured markdown (tables, strikethrough)
  breaks: true, // line breaks become <br>
});

/**
 * Convert markdown string to sanitised HTML.
 * Safe to render with <%- %> in EJS.
 */
function renderMarkdown(md) {
  if (!md) return "";
  const raw = marked.parse(md);
  return DOMPurify.sanitize(raw, {
    ALLOWED_TAGS: [
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "p",
      "br",
      "hr",
      "strong",
      "em",
      "del",
      "code",
      "pre",
      "blockquote",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
    ],
    ALLOWED_ATTR: ["href", "src", "alt", "title", "class", "target", "rel"],
    // Force external links to open safely
    FORCE_BODY: true,
  });
}

module.exports = { renderMarkdown };
