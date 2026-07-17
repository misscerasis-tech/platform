import { mkdir, rm, copyFile, readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const sourceDir = "extensions/bd-capture-extension";
const outputDir = "dist/bd-capture-extension";
const requiredFiles = [
  "manifest.json",
  "content-script.js",
  "service-worker.js",
  "popup.html",
  "popup.css",
  "popup.js",
  "options.html",
  "options.js",
  "api-client.js",
  "icon.svg",
  "README.md"
];

async function main() {
  for (const file of requiredFiles) {
    await stat(join(sourceDir, file));
  }

  await rm(outputDir, { recursive: true, force: true });
  await mkdir(outputDir, { recursive: true });
  await copyTree(sourceDir, outputDir);

  const manifest = JSON.parse(await readFile(join(outputDir, "manifest.json"), "utf8"));
  if (manifest.manifest_version !== 3) throw new Error("Extension must use Manifest V3.");
  if (!manifest.background?.service_worker) throw new Error("Missing service worker.");
  if (!manifest.action?.default_popup) throw new Error("Missing popup.");
  if (!manifest.options_page) throw new Error("Missing options page.");

  console.log(`Extension build ready: ${outputDir}`);
}

async function copyTree(from, to) {
  const entries = await readdir(from, { withFileTypes: true });
  for (const entry of entries) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) {
      await mkdir(target, { recursive: true });
      await copyTree(source, target);
    } else {
      await copyFile(source, target);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
