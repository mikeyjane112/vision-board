#!/usr/bin/env node
/**
 * Regenerate every binary image asset from the committed SVG sources.
 *
 * The repo is intentionally text-only (no PNGs / JARs committed), so a fresh
 * clone runs this once before building Android:
 *
 *   npm run assets:generate
 *
 * Steps:
 *   1. resources/icon.svg   -> resources/icon.png   (1024x1024, via sharp)
 *      resources/splash.svg -> resources/splash.png (2732x2732, via sharp)
 *   2. capacitor-assets generate --android
 *      -> Android launcher icons (mipmap densities) + splash drawables
 *
 * All outputs are git-ignored; edit the SVGs, never the PNGs.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resources = path.join(root, "resources");

const renders = [
  { svg: "icon.svg", png: "icon.png", size: 1024 },
  { svg: "splash.svg", png: "splash.png", size: 2732 },
];

for (const { svg, png, size } of renders) {
  const input = path.join(resources, svg);
  const output = path.join(resources, png);
  if (!existsSync(input)) {
    console.error(`Missing source: resources/${svg}`);
    process.exit(1);
  }
  // density scales the SVG rasterisation so large outputs stay crisp.
  await sharp(input, { density: Math.ceil((size / 1024) * 96) })
    .resize(size, size)
    .png()
    .toFile(output);
  console.log(`resources/${svg} -> resources/${png} (${size}x${size})`);
}

const binName = process.platform === "win32" ? "capacitor-assets.cmd" : "capacitor-assets";
const bin = path.join(root, "node_modules", ".bin", binName);
const command = existsSync(bin) ? bin : "npx";
const args = existsSync(bin)
  ? ["generate", "--android"]
  : ["capacitor-assets", "generate", "--android"];

console.log("Running capacitor-assets generate --android ...");
const result = spawnSync(command, args, {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
});
if (result.error) {
  console.error(`Failed to run capacitor-assets: ${result.error.message}`);
  process.exit(1);
}
if (result.status !== 0) {
  console.error(`capacitor-assets exited with code ${result.status}`);
  process.exit(result.status ?? 1);
}
console.log("Android icons + splash regenerated from SVG sources.");
