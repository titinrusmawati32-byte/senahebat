import fs from "node:fs";
import path from "node:path";
import { buildSync } from "esbuild";

const rootDir = process.cwd();
const publicDir = path.join(rootDir, "public");
const distDir = path.join(rootDir, "dist");

// 1. Bundle React + GSAP + ScrollTrigger Motion System into /assets/js/gridora-motion.js
const motionEntry = path.join(rootDir, "src", "motion", "index.tsx");
if (fs.existsSync(motionEntry)) {
  buildSync({
    entryPoints: [motionEntry],
    bundle: true,
    format: "esm",
    target: ["es2020"],
    outfile: path.join(rootDir, "assets", "js", "gridora-motion.js"),
    minify: true,
    jsx: "automatic",
    define: {
      "process.env.NODE_ENV": '"production"'
    }
  });
  console.log("✅ Compiled React + GSAP + ScrollTrigger bundle -> assets/js/gridora-motion.js");
}

// 2. Sync uploaded attachments from public/assets/aistudio into assets/aistudio
const publicAistudioDir = path.join(publicDir, "assets", "aistudio");
const rootAistudioDir = path.join(rootDir, "assets", "aistudio");
if (fs.existsSync(publicAistudioDir)) {
  fs.mkdirSync(rootAistudioDir, { recursive: true });
  try {
    fs.cpSync(publicAistudioDir, rootAistudioDir, { recursive: true, force: true });
  } catch {
    // ignore
  }
}

// 3. Build standard Vite-compatible dist/ directory for deployment artifact upload
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir, { recursive: true });

const distEntries = [
  "index.html",
  "admin",
  "assets",
  "robots.txt",
  "firebase-applet-config.json"
];

for (const entry of distEntries) {
  const src = path.join(rootDir, entry);
  const dest = path.join(distDir, entry);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, { recursive: true, force: true });
  }
}

// Also mirror /admin/index.html -> /dist/admin.html fallback if cleanUrls varies
const adminIndex = path.join(rootDir, "admin", "index.html");
if (fs.existsSync(adminIndex)) {
  fs.cpSync(adminIndex, path.join(distDir, "admin", "index.html"), { force: true });
}

// 4. Sync public/ directory (for vercel.json outputDirectory: "public")
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const skipPublicEntries = new Set([
  "node_modules",
  ".git",
  ".aistudio",
  ".playwright-cli",
  "dist",
  "public",
  ".vercel",
  "bun.lock",
  "src"
]);

const entries = fs.readdirSync(rootDir);
for (const entry of entries) {
  if (skipPublicEntries.has(entry)) continue;
  const src = path.join(rootDir, entry);
  const dest = path.join(publicDir, entry);
  try {
    fs.cpSync(src, dest, { recursive: true, force: true });
  } catch {
    // ignore
  }
}

const distFilesCount = fs.readdirSync(distDir).length;
console.log(`✅ Static site successfully built in dist/ (${distFilesCount} entries) & public/`);
