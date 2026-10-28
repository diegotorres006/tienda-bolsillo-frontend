const assert = require("node:assert/strict");
const test = require("node:test");
const postcss = require("postcss");
const scope = require("../scripts/postcss-storefront.cjs");
test("encapsula raíces y listas sin alterar animaciones ni la consola", async () => {
  const input =
    ":root {--ink:black} body:has(form) input, a:is(.a,.b) {color:red} @keyframes fade {from {opacity:0} to {opacity:1}}";
  const result = await postcss([scope()]).process(input, {
    from: "src/storefront/css/base.css",
  });
  assert.match(result.css, /\.storefront \{/);
  assert.match(
    result.css,
    /\.storefront:has\(form\) input, .storefront a:is\(\.a,.b\)/,
  );
  assert.match(result.css, /from \{opacity:0\}/);
  const admin = await postcss([scope()]).process("body {color:red}", {
    from: "src/app/globals.css",
  });
  assert.equal(admin.css, "body {color:red}");
});
