// main.ts — entrypoint for "Kebun Senja", a gardening game for the
// make.fun bounty "Make the best gardening game".
//
// What this program does, in plain terms: it hands the game in. It takes
// the finished game (game/) and its screenshots (screenshots/) from this
// repository, copies both into the output folder, and writes the dossier
// (dossier.json) there using the kit's vendored helper, buildDossier.
// The dossier is what the judge reads: the screenshots plus a text of
// the game's source.
//
// It runs on Node 22 with the standard library only — nothing is
// installed before it runs. Inside the grader the output folder is
// /output; outside the grader the MAKEFUN_OUTPUT_DIR environment
// variable stands in for it, e.g. MAKEFUN_OUTPUT_DIR=out node main.ts.

import { buildDossier } from "./vendor/makefun-game.ts";
import { cp, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The repository root is the folder holding this file, so the program
// works no matter which directory it is launched from.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The grader gives us /output; a local run overrides it with an env var.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const gameOut = join(outputDir, "game");
const shotsOut = join(outputDir, "screenshots");

// Make the output folder, then copy the game and its screenshots in.
await mkdir(outputDir, { recursive: true });
await cp(join(repoRoot, "game"), gameOut, { recursive: true });
await cp(join(repoRoot, "screenshots"), shotsOut, { recursive: true });

// Build the dossier from the copied game and screenshots, and write it.
// buildDossier reads game/ and screenshots/ out of the output folder
// and takes the caps the gate enforces: the source text inside the
// dossier is capped at 163,840 UTF-8 bytes (160 KiB). It hands back the
// dossier as raw bytes (a Uint8Array), or as text — either way we write
// exactly what it produced, byte for byte, so the gate's rebuild of the
// dossier matches ours.
const dossier = await buildDossier(outputDir, {
  text_max_bytes: 163840,
});
if (typeof dossier === "string" || dossier instanceof Uint8Array) {
  await writeFile(join(outputDir, "dossier.json"), dossier);
} else {
  await writeFile(join(outputDir, "dossier.json"), JSON.stringify(dossier, null, 2));
}
