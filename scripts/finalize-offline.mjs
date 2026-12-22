import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

function files(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) =>
      entry.isDirectory()
        ? files(join(dir, entry.name)).map((name) => `${entry.name}/${name}`)
        : [entry.name],
    );
}

const NEXT_GOOGLE_FONT_SUBSET_RE = /^[a-f0-9]{16}-s(?:\.p)?\.[^/]+\.woff2$/i;
const BASIC_LATIN_RANGE_RE = /unicode-range\s*:\s*[^;}]*U\+(?:\?\?|0000-00FF|0-FF)(?=[\s,;})]|$)/i;

function collectBasicLatinFonts(staticDir, allFiles) {
  const latinFonts = new Set();
  const cssFiles = allFiles.filter((name) =>
    /^(?:immutable\/)?chunks\/.*\.css$/i.test(name),
  );
  for (const name of cssFiles) {
    let css = "";
    try {
      css = readFileSync(join(staticDir, name), "utf8");
    } catch {
      continue;
    }
    const fontFaceBlocks = css.match(/@font-face\s*\{[^}]*\}/gi) ?? [];
    for (const block of fontFaceBlocks) {
      if (!BASIC_LATIN_RANGE_RE.test(block)) continue;
      const matches = block.match(/[a-f0-9]{16}-s(?:\.p)?\.[^"'()\s]+\.woff2/gi) ?? [];
      for (const file of matches) latinFonts.add(file.toLowerCase());
    }
  }
  return latinFonts;
}

/**
 * Run after compilation, before the deployment adapter copies public files or
 * relocates build outputs. Prerendered HTML does not exist at this point.
 * @param {{ projectDir: string, distDir: string }} metadata
 */
export function finalizeOffline({ projectDir, distDir }) {
  const staticDir = join(distDir, "static");
  const allFiles = files(staticDir);
  const latinFonts = collectBasicLatinFonts(staticDir, allFiles);
  // Include lazy dialogs and nested chunks, plus Basic Latin self-hosted fonts.
  // Skip non-Latin Google Font subsets (Cyrillic, Greek, Vietnamese, etc.).
  const assets = allFiles
    .filter((name) => {
      if (!/^(?:immutable\/)?(?:chunks\/.*\.(?:js|css)|media\/.*\.(?:woff2?|ttf|otf))$/.test(name)) {
        return false;
      }
      if (/media\//.test(name)) {
        const base = name.slice(name.lastIndexOf("/") + 1);
        if (NEXT_GOOGLE_FONT_SUBSET_RE.test(base)) {
          return base.includes("-s.p.") || latinFonts.has(base.toLowerCase());
        }
      }
      return true;
    })
    .map((name) => `/_next/static/${name}`);
  if (!assets.some((url) => url.endsWith(".js")))
    throw new Error("No compiled browser chunks found for the offline shell.");
  if (assets.length > 120)
    throw new Error(
      "Review offline asset budget before precaching more than 120 files.",
    );

  const srcDir = join(projectDir, "src");
  const template = readFileSync(join(srcDir, "service-worker.js"), "utf8");
  const hash = createHash("sha256");
  for (const name of files(srcDir)) hash.update(readFileSync(join(srcDir, name)));
  hash.update(readFileSync(join(projectDir, "package-lock.json")));
  hash.update(assets.join("\n"));
  const version = hash.digest("hex").slice(0, 12);
  writeFileSync(
    join(projectDir, "public/sw.js"),
    template
      .replaceAll("__BUILD_VERSION__", version)
      .replace(
        "const BUILD_ASSETS = [];",
        `const BUILD_ASSETS = ${JSON.stringify(assets)};`,
      ),
  );
  console.log(
    `Offline shell includes ${assets.length} current build assets (${version}).`,
  );
}
