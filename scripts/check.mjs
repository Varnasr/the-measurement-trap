#!/usr/bin/env node
/**
 * Checks for The Measurement Trap. No dependencies beyond what the build needs.
 *
 * A site whose subject is measurement should not itself be unmeasured, and this
 * repository had no CI at all: not even a check that `eleventy` still builds.
 *
 * Everything here passes today. What it guards is the set of things that break
 * without erroring: an essay missing frontmatter renders with an empty kicker
 * and no byline, an inline chart losing its accessible name becomes invisible to
 * a screen reader while looking fine, and a renamed essay leaves the links to it
 * pointing nowhere.
 */
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

let failures = 0;
const check = (n, fn) => {
  try { const note = fn(); console.log(`  ok    ${n}${note ? ` (${note})` : ""}`); }
  catch (e) { failures++; console.log(`  FAIL  ${n}\n        ${e.message}`); }
};
const assert = (c, m) => { if (!c) throw new Error(m); };

const essays = readdirSync(join(ROOT, "essays")).filter((f) => f.endsWith(".md"));
const src = Object.fromEntries(essays.map((f) => [f, read(join("essays", f))]));

const REQUIRED = ["title", "dek", "kicker", "author", "date", "readtime"];

check("every essay carries the full frontmatter the layout expects", () => {
  for (const f of essays) {
    const m = src[f].match(/^---\n([\s\S]*?)\n---/);
    assert(m, `${f} has no frontmatter block`);
    const keys = [...m[1].matchAll(/^(\w+):/gm)].map((x) => x[1]);
    const missing = REQUIRED.filter((k) => !keys.includes(k));
    assert(missing.length === 0, `${f} is missing ${missing.join(", ")}`);
  }
  return `${essays.length} essays, ${REQUIRED.length} keys each`;
});

check("every inline chart has an accessible name", () => {
  // article.njk renders the markdown as-is, so an <svg> with no name is a chart
  // a screen reader announces as nothing at all while it looks correct on screen.
  for (const f of essays) {
    const svgs = [...src[f].matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]);
    const bare = svgs.filter((s) => !/aria-label|aria-labelledby|role="img"/.test(s));
    assert(bare.length === 0, `${f} has ${bare.length} svg without an accessible name`);
  }
  const total = essays.reduce((n, f) => n + (src[f].match(/<svg\b/g) || []).length, 0);
  return `${total} charts`;
});

check("no essay links to an essay that does not exist", () => {
  const slugs = new Set(essays.map((f) => f.replace(/\.md$/, "")));
  const broken = [];
  for (const f of essays) {
    for (const m of src[f].matchAll(/\]\(\/essays\/([a-z0-9-]+)\/?\)/g)) {
      if (!slugs.has(m[1])) broken.push(`${f} -> /essays/${m[1]}/`);
    }
  }
  assert(broken.length === 0, broken.join("; "));
  return `${slugs.size} slugs`;
});

check("chronology.csv parses and every row is placed in a part", () => {
  const lines = read("chronology.csv").split(/\r?\n/).filter((l) => l.trim());
  assert(lines.length > 1, "chronology.csv has no rows");
  const header = lines[0].split(",");
  assert(header[0] === "Part" && header[1] === "Date" && header[2] === "Event",
    `unexpected header: ${lines[0]}`);
  // Quoted fields contain commas, so count rows rather than split naively.
  const rows = lines.slice(1);
  const unplaced = rows.filter((r) => !/^Part [IVX]+\./.test(r));
  assert(unplaced.length === 0,
    `${unplaced.length} rows do not begin with a part: ${unplaced[0]?.slice(0, 60)}`);
  return `${rows.length} events`;
});

check("the dyslexia-friendly font is actually shipped", () => {
  // The licence file alone is not the font. If the woff2 files go missing the
  // reading-font toggle silently falls back to the default face.
  const licence = existsSync(join(ROOT, "fonts/OpenDyslexic-OFL.txt"));
  if (!licence) return "not used by this site";
  const faces = readdirSync(join(ROOT, "fonts")).filter((f) => f.endsWith(".woff2"));
  assert(faces.length > 0, "OpenDyslexic licence is present but no .woff2 face is");
  return `${faces.length} font files`;
});

check("the home page essay index lists every essay, by its own title and the first sentence of its dek", () => {
  // index.html is copied through as written, so its list of essays is typed by
  // hand. An essay added, renamed or retitled would leave the list wrong and
  // nothing would error.
  const home = read("index.html");
  const nav = home.match(/<nav class="essayindex"[\s\S]*?<\/nav>/);
  assert(nav, "index.html has no essay index");
  const rows = [...nav[0].matchAll(/<li><a href="\/essays\/([a-z0-9-]+)\/"><span class="ei-top"><span class="ei-t">([^<]+)<\/span><span class="ei-chip">([^<]+)<\/span><\/span><span class="ei-d">([^<]+)<\/span><\/a><\/li>/g)];
  const listed = new Map(rows.map((r) => [r[1], r[2]]));
  const lines = new Map(rows.map((r) => [r[1], r[4].replace(/&rsquo;/g, "'")]));
  assert(listed.size === rows.length, "an essay is listed twice");
  for (const f of essays) {
    const slug = f.replace(/\.md$/, "");
    const title = src[f].match(/^title:\s*"?(.*?)"?\s*$/m)[1];
    assert(listed.has(slug), `${slug} is missing from the home page essay index`);
    assert(listed.get(slug) === title, `${slug} is listed as "${listed.get(slug)}", its title is "${title}"`);
    // The line under each title is the first sentence of the essay's own dek.
    const dek = src[f].match(/^dek:\s*"(.*)"\s*$/m)[1];
    const line = lines.get(slug);
    assert(line.endsWith(".") && (dek === line || dek.startsWith(line + " ")),
      `${slug}: the line under its title is not the first sentence of its dek`);
  }
  assert(listed.size === essays.length, "the index lists an essay that does not exist");
  const n = nav[0].match(/class="ei-n">(\d+)</);
  assert(n && Number(n[1]) === essays.length, `the index says ${n && n[1]} essays, there are ${essays.length}`);
  return `${rows.length} essays`;
});

check("every folded section states the number of items it holds", () => {
  const home = read("index.html");
  const folds = [...home.matchAll(/<details class="fold"[^>]*>\s*<summary>[\s\S]*?<span class="fold-n">(\d+) (\w+)<\/span><\/summary>([\s\S]*?)<\/details>/g)];
  assert(folds.length === 6, `expected 6 folded sections, found ${folds.length}`);
  const unit = { endorsement: /<blockquote class="endorse">/g, endorsements: /<blockquote class="endorse">/g, entries: /<td class="cdate">/g, works: /<li\b/g };
  for (const [, n, word, body] of folds) {
    assert(unit[word], `unknown unit "${word}"`);
    const have = (body.match(unit[word]) || []).length;
    assert(have === Number(n), `a folded section says ${n} ${word} and holds ${have}`);
  }
  return `${folds.length} sections`;
});

check("the built site exists and every essay reached it", () => {
  const site = join(ROOT, "_site");
  assert(existsSync(site), "_site is missing; run `npx eleventy` first");
  const missing = essays
    .map((f) => f.replace(/\.md$/, ""))
    .filter((s) => !existsSync(join(site, "essays", s, "index.html")));
  assert(missing.length === 0, `not built: ${missing.join(", ")}`);
  return `${essays.length} essay pages in _site`;
});

check("every internal link in the built site resolves to a file", () => {
  // The pages link each other the way the host serves them, without the
  // extension: `href="works"` on the home page, which Netlify answers from
  // works.html. So a link has to be resolved the way a browser and the host
  // resolve it together, against the page's own directory and then allowing
  // the extension and the index file the host adds. Nothing did that before,
  // so the only check on these links was the weekly lychee crawl, which
  // resolves them against the filesystem alone, called all seven of them
  // broken, and had failed every run since it was written. The essay
  // cross-links above are checked in the source; these are the ones only the
  // built site shows.
  const site = join(ROOT, "_site");
  assert(existsSync(site), "_site is missing; run `npx eleventy` first");
  const pages = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".html")) pages.push(p);
    }
  };
  walk(site);

  const served = (p) => {
    // A page's base directory, which is what a relative link resolves
    // against, is the directory holding it, whether it is served as
    // /works (from works.html) or /essays/x/ (from index.html).
    const rel = p.slice(site.length).replace(/\\/g, "/");
    return rel.slice(0, rel.lastIndexOf("/") + 1);
  };
  const resolves = (path) => {
    const f = join(site, decodeURIComponent(path));
    if (path.endsWith("/")) return existsSync(join(f, "index.html"));
    return (existsSync(f) && statSync(f).isFile())
      || existsSync(f + ".html")
      || existsSync(join(f, "index.html"));
  };

  const broken = [];
  let checked = 0;
  for (const p of pages) {
    const html = readFileSync(p, "utf8");
    for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const raw = m[1].trim();
      if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) continue;
      const url = new URL(raw, "http://site" + served(p));
      if (url.pathname === "/") continue;
      checked++;
      if (!resolves(url.pathname))
        broken.push(`${p.slice(site.length + 1)} -> ${raw} (${url.pathname})`);
    }
  }
  assert(broken.length === 0, broken.join("; "));
  return `${checked} links across ${pages.length} pages`;
});

console.log(failures === 0 ? "\nPASS - all checks passed" : `\nFAIL - ${failures} check(s) failed`);
process.exit(failures ? 1 : 0);
