// Der gehostete Einstieg und die Offline-Datei verwenden dieselbe Vorlage.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const template = await readFile("src/index.html", "utf8");
const rootPage = template.replaceAll("../dist/", "dist/")
  .replace(/<script src="([^"/]+\.js)">/g, '<script src="src/$1">');
await writeFile("index.html", rootPage);

const css = await readFile("dist/style.css", "utf8");
let inlineCss = css;
for (const [, url] of css.matchAll(/url\(["']?(\.\.\/img\/[\w-]+\.jpg)["']?\)/g)) {
  const image = await readFile(path.resolve("dist", url));
  inlineCss = inlineCss.replaceAll(url, "data:image/jpeg;base64," + image.toString("base64"));
}
let offline = template.replace('<link rel="stylesheet" href="../dist/style.css">', () => '<style>\n' + inlineCss + '\n</style>')
  .replace('href="../dist/Bratapfelrechner.html" download', 'href="" download');
const prepareDownload = `const offlineCopy = new Blob(["<!doctype html>\\n", document.documentElement.outerHTML], {type: "text/html;charset=utf-8"});
document.querySelector("a[download]").href = URL.createObjectURL(offlineCopy);`;
for (const [tag, file] of template.matchAll(/<script src="([^"/]+\.js)"><\/script>/g)) {
  const script = await readFile(path.join("src", file), "utf8");
  // Im letzten Skript ist das gesamte Startdokument bereits geparst.
  const source = file === "app.js" ? script.replace('"use strict";', () => '"use strict";\n' + prepareDownload) : script;
  offline = offline.replace(tag, () => '<script>\n' + source.replace(/<\/script/gi, '<\\/script') + '\n</script>');
}
await writeFile("dist/Bratapfelrechner.html", offline);
