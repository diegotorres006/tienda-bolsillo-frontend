const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

test("las rutas exportadas prevalecen sobre carpetas sin reescribir archivos ni crear bucles", () => {
  const config = fs.readFileSync(path.join(__dirname, "../public/.htaccess"), "utf8");
  assert.match(config, /^RewriteEngine On$/m);
  const conditions = [...config.matchAll(/^RewriteCond (.+)$/gm)].map((match) =>
    match[1].trim(),
  );
  const rule = config.match(/^RewriteRule (\S+) (\S+) \[L\]\s*$/m);
  assert.ok(rule);
  const pattern = new RegExp(rule[1]);
  const files = new Set([
    "dashboard.html",
    "dashboard/clientes.html",
    "login.html",
    "_next/static/app.js",
    "storefront/brand-horizontal.png",
  ]);
  const directories = new Set(["dashboard", "_next/static", "storefront"]);
  function rewrite(url) {
    const pathname = new URL(url, "https://example.test").pathname.slice(1);
    const target = pathname.replace(pattern, rule[2]);
    const checks = {
      "%{REQUEST_FILENAME} !-f": !files.has(pathname),
      "%{REQUEST_FILENAME} !-d": !directories.has(pathname.replace(/\/$/, "")),
      "%{DOCUMENT_ROOT}/$1.html -f": files.has(target),
    };
    for (const condition of conditions) assert.ok(Object.hasOwn(checks, condition));
    return conditions.every((condition) => checks[condition]) ? target : pathname;
  }
  for (const [url, expected] of [
    ["/dashboard", "dashboard.html"],
    ["/dashboard/", "dashboard.html"],
    ["/dashboard?tab=1", "dashboard.html"],
    ["/dashboard/clientes", "dashboard/clientes.html"],
    ["/dashboard/clientes/", "dashboard/clientes.html"],
    ["/login", "login.html"],
    ["/dashboard.html", "dashboard.html"],
    ["/_next/static/app.js", "_next/static/app.js"],
    ["/storefront/brand-horizontal.png", "storefront/brand-horizontal.png"],
    ["/storefront/", "storefront/"],
    ["/inexistente", "inexistente"],
    ["/", ""],
  ]) {
    assert.equal(rewrite(url), expected, url);
    assert.equal(rewrite("/" + expected), expected, `${url}: segunda pasada`);
  }
});
