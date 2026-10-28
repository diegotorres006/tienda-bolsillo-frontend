const postcss = require("postcss");

module.exports = () => ({
  postcssPlugin: "storefront-scope",
  Once(root) {
    if (
      !root.source?.input.file?.replaceAll("\\", "/").includes("/storefront/")
    )
      return;
    root.walkRules((rule) => {
      if (rule.parent.type === "atrule" && /keyframes$/.test(rule.parent.name))
        return;
      rule.selector = postcss.list
        .comma(rule.selector)
        .map((selector) => {
          if (selector.startsWith(".storefront")) return selector;
          if (
            /(^|[\s>+~])(?:html|body)(?=[\s.:#>+~\[]|$)|:root/.test(selector)
          ) {
            return selector.replace(/:root|\b(?:html|body)\b/g, ".storefront");
          }
          return ".storefront " + selector;
        })
        .join(", ");
    });
    root.walkDecls((declaration) => {
      declaration.value = declaration.value.replaceAll(
        "./assets/",
        "/storefront/",
      );
    });
  },
});
module.exports.postcss = true;
