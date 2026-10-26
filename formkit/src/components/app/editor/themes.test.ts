import { expect, test } from "vitest";
import { cleanCss } from "./themes";

test("custom CSS cannot close the form's scope", () => {
  const out = cleanCss(".fk-live-q{color:red}} body{display:none} .x{");
  expect(out).toBe(".fk-live-q{color:red} body{display:none} .x{}");
  // Wrapped as the form does it, every rule stays inside the form.
  const wrapped = `.fk-live[data-custom="true"]{${out}}`;
  let depth = 0;
  for (const ch of wrapped.slice(wrapped.indexOf("{"), -1)) {
    depth += ch === "{" ? 1 : ch === "}" ? -1 : 0;
    expect(depth).toBeGreaterThan(0);
  }
});

test("url() only reaches Formkit's files and Google Fonts", () => {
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
