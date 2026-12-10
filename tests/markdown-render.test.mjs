import assert from "node:assert/strict";
import { test } from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

// Mirrors the plugins app/post/[slug]/page.tsx renders Einblick Markdown with.
function render(markdown) {
  return renderToStaticMarkup(
    createElement(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkBreaks] }, markdown),
  );
}

test("a line ending inside a paragraph renders as <br>", () => {
  assert.equal(render("one\ntwo"), "<p>one<br/>\ntwo</p>");
});

test("a no-break-space paragraph between paragraphs is kept", () => {
  assert.equal(render("one\n\n \n\ntwo"), "<p>one</p>\n<p> </p>\n<p>two</p>");
});

test("backslash escapes and character references are decoded", () => {
  const html = render("\\_Architektur R\\&B Künstler\\*innen a&#x20;b &#8364;");
  assert.equal(html, "<p>_Architektur R&amp;B Künstler*innen a b €</p>");
  assert.doesNotMatch(html, /&#x20;|\\/);
});
