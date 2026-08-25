import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const outputDir = fileURLToPath(new URL("../dist/pages/", import.meta.url));
const textExtensions = new Set([".html", ".js", ".css", ".map"]);

async function rewriteDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await rewriteDirectory(path);
      continue;
    }

    const dot = entry.name.lastIndexOf(".");
    const extension = dot >= 0 ? entry.name.slice(dot) : "";
    if (!textExtensions.has(extension)) continue;

    const original = await readFile(path, "utf8");
    const rewritten = original.replace(
      /(?<!\/family-menu-home)\/(assets|avatars|fridge|menu)\//g,
      "/family-menu-home/$1/",
    );
    if (rewritten !== original) await writeFile(path, rewritten);
  }
}

await rewriteDirectory(outputDir);
await writeFile(join(outputDir, ".nojekyll"), "");
