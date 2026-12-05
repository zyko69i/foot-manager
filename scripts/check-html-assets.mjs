import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, relative, resolve, sep } from "node:path";

function walk(dir) {
  return readdirSyncSafe(dir).flatMap((entry) => {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === ".github") return [];
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}
function readdirSyncSafe(dir) {
  return requireReadDir(dir);
}
import { readdirSync as requireReadDir } from "node:fs";

const pages = walk(".").filter((file) => file.endsWith(".html"));
const missing = [];
let checked = 0;

for (const page of pages) {
  const html = readFileSync(page, "utf8").replace(/<script\b[\s\S]*?<\/script>/gi, "");
  const refs = html.matchAll(/\b(?:src|href|action)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi);
  for (const match of refs) {
    const raw = (match[1] || match[2] || match[3] || "").trim();
    if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) continue;
    const pathname = decodeURIComponent(raw.split(/[?#]/, 1)[0]);
    if (!pathname) continue;
    const target = normalize(pathname.startsWith("/") ? pathname.slice(1) : join(dirname(page), pathname));
    const full = resolve(target);
    checked += 1;
    if (!existsSync(full)) missing.push({ page, reference: raw, target: relative(".", full).split(sep).join("/") });
  }
}

if (missing.length) {
  for (const item of missing) console.error(item.page + " -> " + item.reference + " (missing " + item.target + ")");
  process.exitCode = 1;
} else {
  console.log("Checked " + checked + " local HTML references across " + pages.length + " pages.");
}
