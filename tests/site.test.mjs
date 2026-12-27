// Builds the site into temporary copies of the project and checks what would be published.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { after, before, test } from "node:test";

const ROOT = resolve(import.meta.dirname, "..");
const SITE = "https://lautioliver.com";
const temporary = [];

/** Builds a copy of the project, with extra content files, and returns its output folder. */
function build(extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), "portfolio-test-"));
  temporary.push(dir);
  for (const name of ["src", "public", "astro.config.mjs", "tsconfig.json", "package.json"]) {
    cpSync(join(ROOT, name), join(dir, name), { recursive: true });
  }
  // Every package is linked, not the whole folder: Astro's content cache lives in node_modules.
  mkdirSync(join(dir, "node_modules"));
  for (const name of readdirSync(join(ROOT, "node_modules"))) {
    if (![".astro", ".vite"].includes(name)) symlinkSync(join(ROOT, "node_modules", name), join(dir, "node_modules", name));
  }
  for (const [path, text] of Object.entries(extra)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  execFileSync(process.execPath, [join(dir, "node_modules/astro/bin/astro.mjs"), "build"], {
    cwd: dir,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
    stdio: "pipe",
  });
  return join(dir, "dist");
}

const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)));

function read(dir, path) {
  assert.ok(existsSync(join(dir, path)), `${path} is missing from the build`);
  return readFileSync(join(dir, path), "utf8");
}

const fileFor = (pathname) => {
  const path = decodeURIComponent(pathname).slice(1);
  return path === "" || path.endsWith("/") ? `${path}index.html` : path;
};

const pages = (dir) => files(dir).filter((file) => file.endsWith(".html"));
const urlOf = (file) => `${SITE}/${file.replace(/index\.html$/, "")}`;
const attributes = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))].map((m) => attributes(m[0]));

const DRAFT_TEXT = [
  "Un test que no puede fallar no prueba nada",
  "A test that can",
  "mutation testing",
  "All 209 cases",
  "Los 209 casos",
  "un-test-que-no-puede-fallar",
  "a-test-that-cant-fail",
];

// Text of the published note: it must disappear when the note becomes a draft.
const NOTE_TEXT = [
  "La pregunta que se perdió",
  "The question that got lost",
  "300 mil tokens",
  "300,000 tokens",
  "la-pregunta-que-se-perdio",
  "the-question-that-got-lost",
];

/** Every note of the repo, turned into a draft. */
function allNotesAsDrafts() {
  const folder = join(ROOT, "src/content/notes");
  const notes = files(folder).filter((file) => file.endsWith(".md"));
  assert.ok(notes.length > 0, "there are no notes to turn into drafts");
  return Object.fromEntries(notes.map((file) => {
    const text = readFileSync(join(folder, file), "utf8").replace(/^draft:.*\n/m, "");
    return [`src/content/notes/${file}`, text.replace(/^---\n/, "---\ndraft: true\n")];
  }));
}

const fixtureNote = (title) =>
  `---\ntitle: "${title}"\nsummary: "Fixture summary."\nkey: "fixture"\ndate: 2026-01-15\n---\n\nFixture body.\n`;

let dist;
let published;
let withoutNotes;

before(() => {
  dist = build();
  published = build({
    "src/content/notes/en/fixture-note.md": fixtureNote("Fixture note"),
    "src/content/notes/es/nota-de-prueba.md": fixtureNote("Nota de prueba"),
  });
  withoutNotes = build(allNotesAsDrafts());
});

after(() => temporary.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

test("drafts are not in the build output", () => {
  for (const out of [dist, published, withoutNotes]) {
    for (const file of files(out).filter((name) => /\.(html|xml|txt|css|js|json)$/.test(name))) {
      const text = `${file}\n${read(out, file)}`;
      const drafts = out === withoutNotes ? [...DRAFT_TEXT, ...NOTE_TEXT] : DRAFT_TEXT;
      for (const draft of drafts) assert.ok(!text.includes(draft), `${file} contains draft text: ${draft}`);
    }
  }
});

test("without published notes there is no Notes section or nav link", () => {
  for (const file of ["index.html", "es/index.html"]) {
    const html = read(withoutNotes, file);
    assert.match(html, /id="(work|trabajo)"/);
    assert.doesNotMatch(html, /#(notes|notas)"|id="(notes|notas)"/);
  }
});

test("a published note appears in the home, its page, the sitemap and the feed", () => {
  const lost = {
    en: ["notes/the-question-that-got-lost-when-we-switched-chats/", "The question that got lost when we switched chats"],
    es: ["es/notas/la-pregunta-que-se-perdio-al-cambiar-de-chat/", "La pregunta que se perdió al cambiar de chat"],
  };
  for (const [out, home, section, feed, path, title] of [
    [dist, "index.html", "notes", "rss.xml", ...lost.en],
    [dist, "es/index.html", "notas", "es/rss.xml", ...lost.es],
    [published, "index.html", "notes", "rss.xml", "notes/fixture-note/", "Fixture note"],
    [published, "es/index.html", "notas", "es/rss.xml", "es/notas/nota-de-prueba/", "Nota de prueba"],
  ]) {
    const html = read(out, home);
    assert.ok(html.includes(`id="${section}"`) && html.includes(`#${section}"`), `${home} lacks the Notes section or link`);
    assert.ok(html.includes(`href="/${path}"`), `${home} does not link the note`);
    assert.ok(read(out, `${path}index.html`).includes(title));
    assert.ok(read(out, "sitemap.xml").includes(`<loc>${SITE}/${path}</loc>`));
    assert.ok(read(out, feed).includes(`<link>${SITE}/${path}</link>`));
  }
});

test("every internal link and asset resolves", () => {
  for (const out of [dist, published, withoutNotes]) {
    let checked = 0;
    for (const page of pages(out)) {
      const html = read(out, page);
      const references = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
      const sheets = files(out).filter((file) => file.endsWith(".css"));
      for (const sheet of sheets) references.push(...[...read(out, sheet).matchAll(/url\(["']?([^"')]+)/g)].map((m) => m[1]));
      for (const reference of references) {
        const url = new URL(reference, urlOf(page));
        if (url.origin !== SITE) continue;
        const target = fileFor(url.pathname);
        const text = read(out, target);
        if (url.hash) assert.ok(text.includes(`id="${url.hash.slice(1)}"`), `${page}: no ${url.hash} in ${target}`);
        checked += 1;
      }
    }
    assert.ok(checked > 20, `only ${checked} internal references were found`);
  }
});

test("each page has its language, canonical, reciprocal hreflang and Open Graph", () => {
  for (const out of [dist, published, withoutNotes]) {
    const indexed = pages(out).filter((page) => page !== "404.html");
    assert.ok(indexed.length >= 4, `only ${indexed.length} pages`);
    const alternates = new Map();
    for (const page of indexed) {
      const html = read(out, page);
      const lang = page.startsWith("es/") ? "es" : "en";
      assert.equal(tags(html, "html")[0].lang, lang, page);
      const links = tags(html, "link");
      assert.equal(links.find((l) => l.rel === "canonical")?.href, urlOf(page), page);
      const meta = Object.fromEntries(tags(html, "meta").map((m) => [m.property ?? m.name, m.content]));
      assert.equal(meta["og:url"], urlOf(page), page);
      for (const name of ["og:title", "og:description", "og:type", "og:locale", "description"]) assert.ok(meta[name], `${page}: ${name}`);
      const hreflang = Object.fromEntries(links.filter((l) => l.hreflang).map((l) => [l.hreflang, l.href]));
      assert.equal(hreflang[lang], urlOf(page), `${page}: hreflang to itself`);
      assert.ok(hreflang.en && hreflang.es, `${page}: both languages`);
      assert.equal(hreflang["x-default"], hreflang.en, page);
      alternates.set(urlOf(page), hreflang);
    }
    for (const [url, hreflang] of alternates) {
      for (const other of [hreflang.en, hreflang.es]) assert.deepEqual(alternates.get(other), hreflang, `${url} and ${other}`);
    }
    const listed = [...read(out, "sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert.deepEqual(listed.sort(), [...alternates.keys()].sort());
  }
});

test("the English hero is marked as English on the Spanish home", () => {
  assert.match(read(dist, "es/index.html"), /<h1[^>]*lang="en"/);
});

test("robots.txt, the empty feeds and the 404 page are published", () => {
  assert.match(read(dist, "robots.txt"), new RegExp(`Sitemap: ${SITE}/sitemap.xml`));
  for (const feed of ["rss.xml", "es/rss.xml"]) {
    const xml = read(withoutNotes, feed);
    assert.match(xml, /<rss [^>]*version="2\.0"/);
    for (const element of ["title", "link", "description", "language"]) assert.ok(xml.includes(`<${element}>`), `${feed}: ${element}`);
    assert.doesNotMatch(xml, /<item>/);
  }
  assert.match(read(dist, "404.html"), /noindex/);
});

test("a published note with an empty date fails the build", () => {
  const note = fixtureNote("Undated note").replace("date: 2026-01-15", "date:");
  assert.throws(
    () => build({ "src/content/notes/en/undated-note.md": note }),
    (error) => /A published note needs a date/.test(`${error.stdout}${error.stderr}`),
  );
});

/** Width and height of a PNG, read from its IHDR chunk. */
function pngSize(dir, path) {
  assert.ok(existsSync(join(dir, path)), `${path} is missing from the build`);
  const data = readFileSync(join(dir, path));
  assert.equal(data.subarray(1, 4).toString(), "PNG", path);
  return [data.readUInt32BE(16), data.readUInt32BE(20)];
}

test("every page with Open Graph has a share image and a Twitter card", () => {
  for (const out of [dist, published, withoutNotes]) {
    for (const page of pages(out)) {
      const meta = Object.fromEntries(tags(read(out, page), "meta").map((m) => [m.property ?? m.name, m.content]));
      if (!meta["og:url"]) continue;
      assert.equal(meta["og:image"], `${SITE}/og.png`, page);
      assert.deepEqual([meta["og:image:width"], meta["og:image:height"]], ["1200", "630"], page);
      assert.ok(meta["og:image:alt"], `${page}: og:image:alt`);
      assert.equal(meta["twitter:card"], "summary_large_image", page);
      assert.equal(meta["twitter:image"], meta["og:image"], page);
      assert.equal(meta["twitter:image:alt"], meta["og:image:alt"], page);
    }
    assert.deepEqual(pngSize(out, "og.png"), [1200, 630]);
  }
});

test("every page links a favicon in SVG, ICO and touch sizes", () => {
  for (const page of pages(dist)) {
    const links = tags(read(dist, page), "link");
    for (const [rel, href] of [["icon", "/favicon.ico"], ["icon", "/favicon.svg"], ["apple-touch-icon", "/apple-touch-icon.png"]]) {
      assert.ok(links.some((l) => l.rel === rel && l.href === href), `${page}: ${href}`);
      assert.ok(existsSync(join(dist, href)), `${href} is missing from the build`);
    }
  }
  assert.match(read(dist, "favicon.svg"), /<svg[^>]*viewBox=/);
  assert.equal(readFileSync(join(dist, "favicon.ico")).readUInt32LE(0), 0x10000, "favicon.ico is not an icon file");
  assert.deepEqual(pngSize(dist, "apple-touch-icon.png"), [180, 180]);
});

test("favicon.ico carries the logo at 16 and 32 px", () => {
  const ico = readFileSync(join(dist, "favicon.ico"));
  const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => [ico[6 + i * 16], ico[7 + i * 16]]);
  assert.deepEqual(sizes, [[16, 16], [32, 32]], "favicon.ico sizes");
});

/** The shapes of a drawing of the logo, without the background tile of the favicon. */
const logoShapes = (svg) => [...svg.matchAll(/<(path|rect|circle)\b[^>]*>/g)]
  .map((m) => [m[1], attributes(m[0])])
  .filter(([, shape]) => shape.width !== "120");
const ORBIT = { d: "M21 15 V60 A39 39 0 1 0 40.5 26.225", stroke: "#e7e7e3", "stroke-linecap": "round", fill: "none" };
const NUCLEUS = { rx: "1.5", transform: "rotate(45 60 60)", stroke: "#f3a573", fill: "none" };
const START = { cx: "21", cy: "15", fill: "#f3a573" };
const LOGO = [
  ["path", { ...ORBIT, "stroke-width": "7" }],
  ["rect", { ...NUCLEUS, x: "45", y: "45", width: "30", height: "30", "stroke-width": "5" }],
  ["circle", { ...START, r: "5" }],
];
/** The same drawing with heavier shapes, so that it reads at 16 px. Only the favicon uses it. */
const OPTICAL_LOGO = [
  ["path", { ...ORBIT, "stroke-width": "10" }],
  ["rect", { ...NUCLEUS, x: "47", y: "47", width: "26", height: "26", "stroke-width": "8" }],
  ["circle", { ...START, r: "8" }],
];

test("the favicon draws the optical variant of the logo", () => {
  assert.deepEqual(logoShapes(read(dist, "favicon.svg")), OPTICAL_LOGO);
});

test("the header shows the logo beside the name, in one home link, in both languages", () => {
  const withHeader = pages(published).filter((page) => page !== "404.html");
  for (const page of ["index.html", "es/index.html"]) assert.ok(withHeader.includes(page), page);
  for (const folder of ["work/", "es/trabajo/", "notes/", "es/notas/"]) assert.ok(withHeader.some((page) => page.startsWith(folder)), folder);
  for (const page of withHeader) {
    const header = read(published, page).match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? assert.fail(`${page}: no header`);
    const home = page.startsWith("es/") ? "/es/" : "/";
    const links = [...header.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map((m) => m[0]).filter((link) => /<svg\b/.test(link));
    assert.equal(links.length, 1, `${page}: links with the logo`);
    assert.equal(tags(links[0], "a")[0].href, home, page);
    const [svg] = links[0].match(/<svg\b[\s\S]*?<\/svg>/);
    assert.equal(links[0].replace(svg, "").replace(/<[^>]*>/g, "").trim(), "Lautaro Oliver", page);
    // Decorative: the link is read once, and no id is repeated.
    assert.equal(tags(svg, "svg")[0]["aria-hidden"], "true", page);
    assert.doesNotMatch(svg, /<title|<desc|\sid=|aria-label/, page);
    assert.equal(tags(svg, "svg")[0].viewBox, "0 0 120 120", page);
    assert.deepEqual(logoShapes(svg), LOGO, page);
  }
});

const HOMES = ["index.html", "es/index.html"];
/** The mark of a key phrase, with nothing inside but its words. */
const KEY = /<span class="key">([^<]+)<\/span>/g;
const chapterOf = (html, id) => html.match(new RegExp(`<article id="cl-${id}"[\\s\\S]*?</article>`))?.[0] ?? assert.fail(`no chapter ${id}`);

test("both home pages expose five Control Loop layers, a portrait and motion controls", () => {
  for (const page of HOMES) {
    const html = read(dist, page);
    assert.match(html, /data-control-loop(?:\s|=|>)/, page);
    assert.deepEqual([...html.matchAll(/data-chapter="(\d+)"/g)].map((m) => Number(m[1])), [0, 1, 2, 3, 4], page);
    assert.deepEqual([...html.matchAll(/data-go="(\d+)"/g)].map((m) => Number(m[1])), [0, 1, 2, 3, 4], page);
    // The case is one layer with three scroll steps: risk, review and decision.
    assert.deepEqual([...html.matchAll(/class="scroll-stop[^>]*data-layer="(\d+)"/g)].map((m) => Number(m[1])), [0, 1, 2, 2, 2, 3, 4], page);
    assert.deepEqual([...chapterOf(html, "case").matchAll(/data-phase="(\d+)"/g)].map((m) => Number(m[1])), [0, 1, 2], page);
    assert.match(html, /id="pause"/, page);
    assert.match(html, /src="\/control-loop\/lauti-portrait\.webp"/, page);
    assert.match(html, /data-work="0"/, page);
    // All chapters must remain readable without JavaScript; only the runtime can hide them.
    assert.doesNotMatch(html, /<(?:article|section)[^>]*data-(?:chapter|phase)[^>]*(?:\sinert|aria-hidden="true")/, page);
  }
  for (const page of pages(dist).filter((p) => !HOMES.includes(p))) {
    assert.doesNotMatch(read(dist, page), /data-control-loop(?:\s|=|>)/, page);
  }
});

test("the layer menu is the only progress control", () => {
  for (const page of HOMES) {
    const html = read(dist, page);
    assert.equal([...html.matchAll(/class="journey-nav"/g)].length, 1, page);
    assert.doesNotMatch(html, /id="(?:prev|next|depth-number|depth-meter|layer-name|progress)"/, page);
  }
});

test("the last layer joins the profile, the portrait text and the contact links", () => {
  for (const page of HOMES) {
    const about = chapterOf(read(dist, page), "about");
    assert.match(about, /href="mailto:lauti@lautioliver\.com"/, page);
    assert.match(about, /href="https:\/\/github\.com\/lautioliver"/, page);
    assert.match(about, /UCASAL/, page);
  }
});

test("the home shows the case summary once and still links the case from Work", () => {
  for (const [page, section, path, sentences] of [
    ["index.html", "work", "/work/the-valid-payment-the-system-could-refund/", [
      "In a payments system, two notices about the same payment could end in a wrong refund.",
      "An agent's review found it before the merge.",
      "I decided the new rule, and a test covers the case.",
    ]],
    ["es/index.html", "trabajo", "/es/trabajo/el-pago-valido-que-el-sistema-podia-devolver/", [
      "En un sistema de pagos, dos avisos de un mismo pago podían terminar en una devolución equivocada.",
      "Lo encontró la revisión de un agente antes del merge.",
      "Yo decidí la regla nueva, y un test cubre el caso.",
    ]],
  ]) {
    const html = read(dist, page).replaceAll("&#39;", "'").replace(KEY, "$1");
    const body = html.slice(html.indexOf("<body"));
    for (const sentence of sentences) {
      assert.equal(body.split(sentence).length - 1, 1, `${page}: ${sentence}`);
      assert.ok(chapterOf(html, "case").includes(sentence), `${page}: the case layer lacks: ${sentence}`);
    }
    const work = html.match(new RegExp(`<section[^>]*id="${section}"[\\s\\S]*?</section>`))[0];
    assert.match(work, new RegExp(`<h3><a href="${path}">`), page);
  }
});

test("the site has one accent colour and no system monospace", () => {
  const sheets = files(dist).filter((file) => file.endsWith(".css"));
  assert.ok(sheets.length > 0);
  const css = sheets.map((sheet) => read(dist, sheet)).join("\n");
  assert.match(css, /--accent:\s*#f3a573/);
  assert.match(css, /font-family:\s*["']?Geist Mono Variable/);
  // The two greens of the earlier designs.
  for (const text of [css, read(dist, "favicon.svg")]) assert.doesNotMatch(text, /#a3b8a0|#a4d8b9/i);
  assert.doesNotMatch(css, /ui-monospace|Courier/i);
  assert.match(read(dist, "favicon.svg"), /#f3a573/);
});

test("the home loads Three.js on demand, not with the page", () => {
  for (const page of HOMES) {
    const scripts = [...read(dist, page).matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1].slice(1));
    assert.ok(scripts.length > 0, page);
    for (const script of scripts) {
      const text = read(dist, script);
      assert.ok(text.length < 20_000, `${script}: ${text.length} bytes load with the page`);
      assert.match(text, /import\(/, `${script} does not load the scene`);
    }
  }
});

test("each explained layer marks its key phrase inside the approved text, in one piece", () => {
  const texts = readFileSync(join(ROOT, "src/i18n.ts"), "utf8");
  for (const [page, approach, risk, review, decision, barrilete, about] of [
    ["index.html", "how to trust the work of coding agents", "a wrong refund", "before the merge", "I decided the new rule",
      "take an idea from plan to code without losing control", "what goes wrong"],
    ["es/index.html", "cómo confiar en el trabajo de los agentes de código", "una devolución equivocada", "antes del merge", "Yo decidí la regla nueva",
      "llevar una idea del plan al código sin perder el control", "lo que sale mal"],
  ]) {
    const html = read(dist, page).replaceAll("&#39;", "'");
    const keys = (id) => [...chapterOf(html, id).matchAll(KEY)].map((m) => m[1]);
    assert.deepEqual(keys("approach"), [approach], page);
    assert.deepEqual(keys("case"), [risk, review, decision], page);
    assert.deepEqual(keys("barrilete"), [barrilete], page);
    assert.deepEqual(keys("about"), [about], page);
    // The paragraphs hold no other markup: they are read, selected and copied as normal text.
    for (const id of ["approach", "barrilete", "about"]) {
      const paragraphs = [...chapterOf(html, id).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(KEY, "$1"));
      assert.ok(paragraphs.length > 0, id);
      for (const text of paragraphs) assert.ok(!text.includes("<") && texts.includes(`"${text}"`), `${page}: changed text: ${text}`);
    }
  }
});

test("the scroll of each step fits its text, and Work stays about six screens down", async () => {
  const { END_HOLD, scrollFor } = await import("../src/experience/reading.js");
  for (const page of HOMES) {
    const html = read(dist, page);
    const stops = tags(html, "div").filter((tag) => tag.class === "scroll-stop");
    const words = (part) => [...part.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(KEY, "$1")).join(" ").match(/\S+/g).length;
    const phases = chapterOf(html, "case").split("data-phase=").slice(1);
    const expected = [0, words(chapterOf(html, "approach")), ...phases.map(words), words(chapterOf(html, "barrilete")), words(chapterOf(html, "about"))];
    assert.deepEqual(stops.map((stop) => Number(stop["data-words"])), expected, page);
    const heights = stops.map((stop) => Number(stop.style.match(/--scroll:\s*([\d.]+)/)[1]));
    heights.slice(0, -1).forEach((height, i) => assert.ok(Math.abs(height - scrollFor(expected[i + 1])) < 0.01, `${page}: step ${i}`));
    assert.equal(heights.at(-1), 100 + END_HOLD, page);
    const screens = heights.reduce((a, b) => a + b) / 100;
    assert.ok(screens <= 6.05, `${page}: Work is ${screens} screens down`);
  }
});
