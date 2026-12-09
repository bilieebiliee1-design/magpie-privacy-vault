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
await writeFile(at("page/index.html"), page);
await writeFile(at("page/controller.js"), await read("src/controller.js"));
