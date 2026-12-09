import {readFile,writeFile} from "node:fs/promises";
const at = x => new URL(x, import.meta.url);
const read = x => readFile(at(x),"utf8");
let page = await read("src/page.template.html");
const css = await read("src/styles.css");
for (const [marker,content] of [
  ["/*__STYLES__*/",css],
  ["<script>/*__CORE__*/</script>",'<script src="vault-crypto.js"></script>'],
  ["<script>/*__APP__*/</script>",'<script src="profile-store.js"></script>\n<script src="controller.js"></script>'],
]) {
  if (page.split(marker).length !== 2) throw Error(`Missing or duplicate marker: ${marker}`);
  page = page.replace(marker, () => content);
}
if (/<\/style([\s/>]|$)/i.test(css)) throw Error("Unexpected CSS end tag");
const outputs = [["page/index.html", page], ["page/controller.js", await read("src/controller.js")]];
const check = process.argv.length === 3 && process.argv[2] === "--check";
if (!check && process.argv.length !== 2) throw Error("Usage: node build.mjs [--check]");
for (const [path, content] of outputs) {
  if (check) {
    if (await read(path) !== content) throw Error(`Outdated ${path}; run npm run build`);
  } else {
    await writeFile(at(path), content);
  }
}
