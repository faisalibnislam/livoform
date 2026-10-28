import { expect, test } from "vitest";
import { cleanCss } from "./themes";

test("custom CSS cannot close the form's scope", () => {
  const out = cleanCss(".lf-live-q{color:red}} body{display:none} .x{");
  expect(out).toBe(".lf-live-q{color:red} body{display:none} .x{}");
  // Wrapped as the form does it, every rule stays inside the form.
  const wrapped = `.lf-live[data-custom="true"]{${out}}`;
  let depth = 0;
  for (const ch of wrapped.slice(wrapped.indexOf("{"), -1)) {
    depth += ch === "{" ? 1 : ch === "}" ? -1 : 0;
    expect(depth).toBeGreaterThan(0);
  }
});

test("url() only reaches Livoform's files and Google Fonts", () => {
  expect(cleanCss("a{background:url(https://evil.example/x.png)}")).toBe("a{background:none}");
  expect(cleanCss("a{background:url('https://abc-123.convex.cloud/api/storage/id')}")).toBe(
    'a{background:url("https://abc-123.convex.cloud/api/storage/id")}',
  );
  expect(cleanCss("@font-face{src:url(https://fonts.gstatic.com/s/x.woff2)}")).toContain("fonts.gstatic.com");
  expect(cleanCss("a{background:url(javascript:alert(1))}")).not.toMatch(/javascript/i);
  // Escapes that spell url( are taken apart.
  expect(cleanCss("a{background:u\\72l(https://evil.example/x)}")).not.toMatch(/url\(\s*"?https:\/\/evil/i);
  expect(cleanCss("@import url(https://evil.example/a.css); a{color:red}")).toBe(" a{color:red}");
});

test("custom CSS can't reach another server through image-set or a bare address", () => {
  const out = cleanCss(`input[value^="a"] { background: image-set("https://evil.example/a" 1x); } .x { background: -webkit-image-set('//evil.example/b' 1x); content: src("https://evil.example/c"); }`);
  expect(out).not.toContain("evil.example");
  // Livoform's own files and Google Fonts still load.
  expect(cleanCss(`.x { background: url("https://abc-123.convex.cloud/api/storage/xyz"); }`)).toContain("convex.cloud/api/storage/xyz");
});
