import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import vm from "node:vm";

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === ".git" || entry.name === "node_modules") return [];
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const htmlFiles = walk(".").filter((file) => file.endsWith(".html"));
const errors = [];
let checked = 0;

for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  const scripts = html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi);
  let index = 0;
  for (const match of scripts) {
    index += 1;
    const attributes = match[1] || "";
    const source = match[2] || "";
    if (/\\bsrc\\s*=/.test(attributes) || !source.trim()) continue;
    const type = (attributes.match(/\\btype\\s*=\\s*["']([^"']+)["']/i) || [])[1];
    if (type && !/^(text\\/javascript|application\\/javascript)$/i.test(type)) continue;
    checked += 1;
    try {
      new vm.Script(source, { filename: relative(".", file) + ":inline-" + index });
    } catch (error) {
      errors.push({ file, block: index, message: error.message });
    }
  }
}

if (errors.length) {
  for (const error of errors) {
    console.error(error.file + " inline script " + error.block + ": " + error.message);
  }
  process.exitCode = 1;
} else {
  console.log("Checked " + checked + " inline JavaScript block(s) across " + htmlFiles.length + " HTML page(s).");
}
