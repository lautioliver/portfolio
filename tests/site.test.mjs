// Builds the site into temporary copies of the project and checks what would be published.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { after, before, test } from "node:test";

const ROOT = resolve(import.meta.dirname, "..");
const SITE = "https://lautioliver.com";
const temporary = [];

/** Builds a copy of the project, with extra content files, and returns the folder of its public files. */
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
  return join(dir, ".amplify/static");
}

const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)));

function read(dir, path) {
  assert.ok(existsSync(join(dir, path)), `${path} is missing from the build`);
  return readFileSync(join(dir, path), "utf8");
}

/** What the hosting gets with the public files: the routes, and the folder of the server function. */
const deployment = (dir) => ({
  manifest: JSON.parse(read(join(dir, ".."), "deployment-manifest.json")),
  compute: join(dir, "../compute/default"),
});

/** Starts the server function of a build; `get` asks it for an address, as the hosting does when no file answers. */
async function serve(dir) {
  const probe = createServer();
  const port = await new Promise((done) => probe.listen(0, "127.0.0.1", () => done(probe.address().port)));
  await new Promise((done) => probe.close(done));
  const { compute } = deployment(dir);
  const child = spawn(process.execPath, ["server/entry.mjs"], { cwd: compute, env: { ...process.env, HOST: "127.0.0.1", PORT: String(port) }, stdio: "ignore" });
  const get = (path) => fetch(`http://127.0.0.1:${port}${path}`, { redirect: "manual", headers: { accept: "text/html" } });
  for (let tries = 0; ; tries++) {
    try {
      await get("/");
      break;
    } catch (error) {
      if (tries > 100) {
        child.kill();
        throw error;
      }
      await new Promise((done) => setTimeout(done, 100));
    }
  }
  return { get, stop: () => child.kill() };
}

const fileFor = (pathname) => {
  const path = decodeURIComponent(pathname).slice(1);
  return path === "" || path.endsWith("/") ? `${path}index.html` : path;
};

const pages = (dir) => files(dir).filter((file) => file.endsWith(".html"));
const urlOf = (file) => `${SITE}/${file.replace(/index\.html$/, "")}`;
const attributes = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))].map((m) => attributes(m[0]));

// Every note of the repo is published, so the drafts are fixtures, in the build that has the others.
const DRAFT_TEXT = ["Unfinished note", "Nota sin terminar", "unfinished words", "palabras sin terminar", "unfinished-note", "nota-sin-terminar"];

// Text of the published notes: it must disappear when they become drafts.
const NOTE_TEXT = [
  "Un test que no puede fallar no prueba nada",
  "A test that can",
  "mutation testing",
  "All 209 cases",
  "Los 209 casos",
  "un-test-que-no-puede-fallar",
  "a-test-that-cant-fail",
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

const fixtureNote = (title, { key = "fixture", date = "2026-01-15", body = "Fixture body." } = {}) =>
  `---\ntitle: "${title}"\nsummary: "Fixture summary."\nkey: "${key}"\ndate: ${date}\ntopic: agents\n---\n\n${body}\n`;
const fixtureDraft = (title, body) => fixtureNote(title, { key: "fixture-draft", date: "2030-01-15", body }).replace("---\n", "---\ndraft: true\n");
const fixtureCase = (title, body) => `---\ntitle: "${title}"\nsummary: "Fixture case summary."\nkey: "fixture-case"\n---\n\n${body}\n`;

/** Enough notes to fill the section, one per day; the file names do not follow the dates. */
const MANY = Array.from({ length: 18 }, (_, i) => ({ slug: `many-${(i * 7) % 18}`, title: `Many ${i}`, date: `2025-03-${String(i + 1).padStart(2, "0")}` }));
const manyNotes = Object.fromEntries(MANY.flatMap(({ slug, title, date }) =>
  ["en", "es"].map((lang) => [`src/content/notes/${lang}/${slug}.md`, fixtureNote(title, { key: slug, date })])));

let dist;
let published;
let withoutNotes;

before(() => {
  dist = build();
  published = build({
    "src/content/notes/en/fixture-note.md": fixtureNote("Fixture note"),
    "src/content/notes/es/nota-de-prueba.md": fixtureNote("Nota de prueba", { body: "palabra ".repeat(401) }),
    "src/content/cases/en/fixture-case.md": fixtureCase("Fixture case", "## One\n\nText.\n\n## Two\n\nText."),
    // 393 words, 5 in the titles (the dash is not one) and 3 in the summary: 401.
    "src/content/cases/es/caso-de-prueba.md": fixtureCase("Caso de prueba", `## Qué pasó\n\n${"palabra ".repeat(393)}\n\n## Dos\n\n## Tres – 3`),
    "src/content/notes/en/unfinished-note.md": fixtureDraft("Unfinished note", "Some unfinished words."),
    "src/content/notes/es/nota-sin-terminar.md": fixtureDraft("Nota sin terminar", "Unas palabras sin terminar."),
    ...manyNotes,
  });
  withoutNotes = build(allNotesAsDrafts());
});

after(() => temporary.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

test("drafts are not in the build output", () => {
  for (const out of [dist, published, withoutNotes]) {
    // The server function too: a page rendered there would carry the content it reads.
    const { compute } = deployment(out);
    const code = files(compute).filter((name) => /\.(js|mjs|json|html)$/.test(name) && !name.startsWith("node_modules"));
    assert.ok(code.length > 0, "no server code was checked");
    const published = files(out).filter((name) => /\.(html|xml|txt|css|js|json)$/.test(name));
    for (const [dir, file] of [...published.map((name) => [out, name]), ...code.map((name) => [compute, name])]) {
      const text = `${file}\n${read(dir, file)}`;
      const drafts = out === withoutNotes ? [...DRAFT_TEXT, ...NOTE_TEXT] : DRAFT_TEXT;
      for (const draft of drafts) assert.ok(!text.includes(draft), `${file} contains draft text: ${draft}`);
    }
  }
});

test("without published notes there is no Notes section", () => {
  for (const file of ["index.html", "es/index.html"]) {
    const html = read(withoutNotes, file);
    assert.match(html, /id="(work|trabajo)"/);
    assert.doesNotMatch(html, /#(notes|notas)"|id="(notes|notas)"/);
  }
});

test("every published note appears in the home, its page, the sitemap and the feed", () => {
  const real = (lang) => ENGINEERING[lang].notes.map(({ path, title }) => [path.slice(1), title]);
  for (const [out, home, section, feed, path, title] of [
    ...real("en").map((note) => [dist, "index.html", "notes", "rss.xml", ...note]),
    ...real("es").map((note) => [dist, "es/index.html", "notas", "es/rss.xml", ...note]),
    [published, "index.html", "notes", "rss.xml", "notes/fixture-note/", "Fixture note"],
    [published, "es/index.html", "notas", "es/rss.xml", "es/notas/nota-de-prueba/", "Nota de prueba"],
  ]) {
    const html = read(out, home);
    assert.ok(html.includes(`id="${section}"`), `${home} lacks the Notes section`);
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
        if (url.hash) assert.ok(text.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `${page}: no ${url.hash} in ${target}`);
        checked += 1;
      }
    }
    assert.ok(checked > 20, `only ${checked} internal references were found`);
  }
});

test("each page has its language, canonical, reciprocal hreflang and Open Graph", () => {
  for (const out of [dist, published, withoutNotes]) {
    const indexed = pages(out);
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

test("robots.txt and the empty feeds are published", () => {
  assert.match(read(dist, "robots.txt"), new RegExp(`Sitemap: ${SITE}/sitemap.xml`));
  for (const feed of ["rss.xml", "es/rss.xml"]) {
    const xml = read(withoutNotes, feed);
    assert.match(xml, /<rss [^>]*version="2\.0"/);
    for (const element of ["title", "link", "description", "language"]) assert.ok(xml.includes(`<${element}>`), `${feed}: ${element}`);
    assert.doesNotMatch(xml, /<item>/);
  }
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

test("every page links a favicon with its version in SVG, ICO, PNG and touch sizes", () => {
  for (const page of pages(dist)) {
    const links = tags(read(dist, page), "link");
    for (const [rel, href] of [["icon", "/favicon.ico"], ["icon", "/favicon.svg"], ["icon", "/icon-192.png"], ["apple-touch-icon", "/apple-touch-icon.png"]]) {
      // The version makes browsers that kept an older icon ask for this one.
      assert.ok(links.some((l) => l.rel === rel && l.href === `${href}?v=2`), `${page}: ${href}`);
      assert.ok(existsSync(join(dist, href)), `${href} is missing from the build`);
    }
  }
  assert.match(read(dist, "favicon.svg"), /<svg[^>]*viewBox=/);
  assert.equal(readFileSync(join(dist, "favicon.ico")).readUInt32LE(0), 0x10000, "favicon.ico is not an icon file");
  assert.deepEqual(pngSize(dist, "apple-touch-icon.png"), [180, 180]);
});

// Google Search does not read SVG, and asks for more than 48 px.
test("every page links the icon in a PNG of 192 px, with its size and type", () => {
  for (const page of pages(dist)) {
    const png = tags(read(dist, page), "link").filter((link) => link.type === "image/png");
    assert.deepEqual(png, [{ rel: "icon", href: "/icon-192.png?v=2", sizes: "192x192", type: "image/png" }], page);
  }
  assert.deepEqual(pngSize(dist, "icon-192.png"), [192, 192]);
});

test("favicon.ico carries the logo at 16, 32 and 48 px", () => {
  const ico = readFileSync(join(dist, "favicon.ico"));
  const entries = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico.subarray(6 + i * 16, 22 + i * 16));
  assert.deepEqual(entries.map((entry) => [entry[0], entry[1]]), [[16, 16], [32, 32], [48, 48]], "favicon.ico sizes");
  // What each entry points to is a whole PNG of that size.
  for (const entry of entries) {
    const image = ico.subarray(entry.readUInt32LE(12), entry.readUInt32LE(12) + entry.readUInt32LE(8));
    assert.equal(image.subarray(1, 4).toString(), "PNG");
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [entry[0], entry[1]]);
    assert.equal(image.subarray(-8, -4).toString(), "IEND");
  }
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

/** What the owner approved for the home, word for word. */
const HOME = {
  en: {
    page: "index.html", work: "work", engineering: "engineering", notes: "notes", contact: "contact",
    intro: [
      "I'm Lautaro Oliver, a Computer Engineering student at UCASAL in Salta, Argentina.",
      "I'm interested in one specific problem: how to trust the work of coding agents. They now write a lot, and fast. The hard part is knowing what to review, which decisions not to delegate, and how to check that something works.",
      "I work on that with Barrilete, an open set of rules and tools to take an idea from plan to code without losing control. I also put it to the test in real products: at Abra Tickets and Poncho I build features, make architecture decisions and define how we work with agents.",
      "Here I write about what I build, what I decide and what goes wrong.",
    ],
    key: "how to trust the work of coding agents",
    portrait: "Professional portrait of Lautaro Oliver",
    products: [["https://abratickets.com", "Abra Tickets"], ["https://www.ponchocapital.com", "Poncho"]],
    links: [["https://barrilete.lautioliver.com", "Visit Barrilete"], ["https://www.skillsdirectory.com/authors/lautioliver", "Published skills"]],
    steps: ["Plan", "Code", "Review"],
    cases: [
      ["Case study · Security", "External code A person's yes", "A tool that reviews changes ran their tests without checking who had written them. We found it while investigating an alert that pointed at something else. I decided that a stranger's code does not run without a person's yes, and there are tests that hold that rule."],
      ["Case study · Business rules", "Notice A Notice B One payment", "In a payments system, two notices about the same payment could end in a wrong refund. An agent's review found it before the merge. I decided the new rule, and a test covers the case."],
    ],
  },
  es: {
    page: "es/index.html", work: "trabajo", engineering: "ingenieria", notes: "notas", contact: "contacto",
    intro: [
      "Soy Lautaro Oliver, estudiante de Ingeniería Informática en la UCASAL, en Salta, Argentina.",
      "Me interesa un problema concreto: cómo confiar en el trabajo de los agentes de código. Hoy escriben mucho y rápido. Lo difícil es saber qué revisar, qué decisiones no delegar y cómo comprobar que algo funciona.",
      "Trabajo en eso con Barrilete, un conjunto abierto de reglas y herramientas para llevar una idea del plan al código sin perder el control. También lo pongo a prueba en productos: en Abra Tickets y en Poncho desarrollo funcionalidades, tomo decisiones de arquitectura y defino cómo trabajamos con agentes.",
      "Acá escribo sobre lo que construyo, lo que decido y lo que sale mal.",
    ],
    key: "cómo confiar en el trabajo de los agentes de código",
    portrait: "Retrato profesional de Lautaro Oliver",
    products: [["https://abratickets.com", "Abra Tickets"], ["https://www.ponchocapital.com", "Poncho"]],
    links: [["https://barrilete.lautioliver.com/es/", "Visitar Barrilete"], ["https://www.skillsdirectory.com/authors/lautioliver", "Skills publicadas"]],
    steps: ["Plan", "Código", "Revisión"],
    cases: [
      ["Caso real · Seguridad", "Código externo Sí de una persona", "Una herramienta que revisa cambios corría sus tests sin mirar quién los había escrito. Lo encontramos investigando una alarma que apuntaba a otra cosa. Decidí que el código de un desconocido no corre sin el sí de una persona, y hay tests que sostienen esa regla."],
      ["Caso real · Reglas de negocio", "Aviso A Aviso B Un pago", "En un sistema de pagos, dos avisos de un mismo pago podían terminar en una devolución equivocada. Lo encontró la revisión de un agente antes del merge. Yo decidí la regla nueva, y un test cubre el caso."],
    ],
  },
};
/** Each case of the home: kind and area, title, diagram and summary. */
const homeCases = (html, id) => [...element(html, "section", `id="${id}"`).matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)].map(([, item]) => ({
  path: tags(item, "a")[0].href, kind: textOf(element(item, "p", 'class="kind"')), diagram: item.includes('class="diagram') ? textOf(element(item, "div", 'class="diagram')) : undefined,
  summary: textOf(element(item, "p", 'class="summary"')),
}));

test("the home opens with the name as its heading, the claim marked as English and the portrait", () => {
  for (const [lang, t] of Object.entries(HOME)) {
    const html = read(dist, t.page);
    assert.deepEqual([...html.matchAll(/<h1\b[\s\S]*?<\/h1>/g)].map((m) => textOf(m[0])), ["Lautaro Oliver"], lang);
    assert.equal(textOf(element(html, "p", 'lang="en"')), "I build software. I rethink how it gets built.", lang);
    const portrait = tags(html, "img").find((image) => image.src === "/control-loop/lauti-portrait.webp");
    assert.equal(portrait?.alt, t.portrait, lang);
  }
});

test("the home says each approved paragraph once, word for word, and marks one key phrase", () => {
  for (const [lang, t] of Object.entries(HOME)) {
    const main = element(read(dist, t.page), "main", "");
    // Only tags go away, with no space in their place: a mark or a link may not split or change the text.
    const paragraphs = [...main.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/<\/?(?:mark|a)\b[^>]*>/g, "").replaceAll("&#39;", "'").trim());
    for (const text of t.intro) assert.equal(paragraphs.filter((paragraph) => paragraph === text).length, 1, `${lang}: ${text}`);
    assert.deepEqual([...main.matchAll(/<mark>([\s\S]*?)<\/mark>/g)].map((m) => m[1]), [t.key], lang);
  }
});

/** The links of a piece of a page: address and text. */
const linksOf = (html) => [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], textOf(m[2])]);

test("the work section shows Barrilete with its links, and highlights the review step", () => {
  for (const [lang, t] of Object.entries(HOME)) {
    const work = element(read(dist, t.page), "section", `id="${t.work}"`);
    assert.equal(textOf(element(work, "h2", "")), "Barrilete", lang);
    assert.deepEqual(linksOf(element(work, "div", 'class="links"')), t.links, lang);
    assert.deepEqual([...work.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1])), t.steps, lang);
    assert.deepEqual([...work.matchAll(/<li class="on">([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1])), [t.steps[2]], lang);
  }
});

test("the paragraph about Barrilete links the two products it names, and nothing else in the home does", () => {
  for (const [lang, t] of Object.entries(HOME)) {
    const main = element(read(dist, t.page), "main", "");
    const paragraph = [...main.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map((m) => m[0]).find((text) => textOf(text).includes("Abra Tickets"));
    assert.deepEqual(linksOf(paragraph), t.products, lang);
    for (const [url] of t.products) assert.equal(main.split(`href="${url}"`).length - 1, 1, `${lang}: ${url}`);
  }
  // On copper the accent cannot be read: the links keep the colour of the text, and the underline tells them apart.
  const css = readFileSync(join(ROOT, "src/styles/home.css"), "utf8");
  const rule = (selector) => css.match(new RegExp(`(?:^|\\n)${selector.replaceAll(".", "\\.")} \\{([^}]*)\\}`))?.[1] ?? "";
  assert.match(rule(".feature p a"), /text-decoration: underline/);
  assert.match(rule(".feature a:hover"), /color: inherit/);
  assert.match(rule(".feature a:focus-visible"), /outline-color: var\(--on-copper\)/);
});

test("the home shows the kind, area, diagram and summary of every case, and a case without a diagram still reads whole", () => {
  for (const [lang, t] of Object.entries(HOME)) {
    const known = t.cases.map(([kind, diagram, summary]) => ({ kind, diagram, summary }));
    const shown = (out) => homeCases(read(out, t.page), t.engineering).map(({ path, ...rest }) => rest);
    assert.deepEqual(shown(dist), known, lang);
    assert.deepEqual(shown(published), [{ kind: ENGINEERING[lang].cases[2], diagram: undefined, summary: "Fixture case summary." }, ...known], lang);
  }
});

test("the anchors of the home stay, with and without notes", () => {
  for (const out of [dist, published, withoutNotes]) {
    for (const t of Object.values(HOME)) {
      const html = read(out, t.page);
      for (const id of [t.work, t.engineering, t.contact, ...(out === withoutNotes ? [] : [t.notes])]) {
        assert.equal(html.split(`id="${id}"`).length - 1, 1, `${t.page}: #${id}`);
      }
    }
  }
});

test("the home names and lists its notes as the engineering section does", () => {
  for (const [lang, t] of Object.entries(HOME)) {
    const notes = element(read(dist, t.page), "section", `id="${t.notes}"`);
    assert.equal(textOf(element(notes, "h2", "")), ENGINEERING[lang].articles[1], lang);
    assert.deepEqual(listed(read(dist, t.page), t.notes).map(({ path, title, meta }) => ({ path, title, meta })), ENGINEERING[lang].notes, lang);
  }
});

/** The contrast of two #rrggbb colours, as WCAG defines it. */
function contrast(...colours) {
  const [light, dark] = colours.map((colour) => {
    const [r, g, b] = colour.match(/[\da-f]{2}/gi).map((part) => parseInt(part, 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }).sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

test("the text colours have AA contrast on the page, on the panels and on both ends of the copper block", () => {
  const css = readFileSync(join(ROOT, "src/styles/global.css"), "utf8");
  const colour = (name) => css.match(new RegExp(`--${name}: (#[\\da-f]{6});`))?.[1] ?? assert.fail(`no --${name}`);
  for (const [text, grounds] of [["ink", ["bg", "panel"]], ["soft", ["bg", "panel"]], ["accent", ["bg", "panel"]], ["on-copper", ["copper-light", "accent", "copper-deep"]]]) {
    for (const ground of grounds) assert.ok(contrast(colour(text), colour(ground)) >= 4.5, `--${text} on --${ground}: ${contrast(colour(text), colour(ground))}`);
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

test("no published page runs JavaScript, and the 3D home left nothing behind", () => {
  assert.ok(pages(published).length > 40);
  for (const page of pages(published)) {
    // The site name block of the home at / is data, not a program.
    for (const [script] of read(published, page).matchAll(/<script\b[^>]*>/g)) assert.equal(attributes(script).type, "application/ld+json", page);
    assert.doesNotMatch(read(published, page), /\son[a-z]+="|rel="modulepreload"|<canvas|id="pause"/, page);
  }
  assert.ok(!existsSync(join(dist, "control-loop/three-license.txt")), "the license of Three.js is still published");
  assert.equal(JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).dependencies.three, undefined);
  // The string of the 404 page travels inside that page.
  assert.deepEqual(files(dist).filter((name) => name.endsWith(".js")), []);
});

const LOST = {
  en: { title: "This page doesn't exist.", home: "/", back: "Back to home" },
  es: { title: "Esta página no existe.", home: "/es/", back: "Volver al inicio" },
};

test("an unknown address answers 404 with the lost kite, in the language of the address", async () => {
  const server = await serve(dist);
  try {
    for (const [path, lang] of [
      ["/zz", "en"], ["/zz/", "en"], ["/a/b/c/d", "en"], ["/zz.png", "en"], ["/notes/zz", "en"], ["/work/zz/", "en"], ["/404", "en"],
      ["/estudio", "en"], ["/es/zz", "es"], ["/es/zz/", "es"], ["/es/notas/zz/", "es"], ["/es/a/b/c", "es"],
    ]) {
      const response = await server.get(path);
      assert.equal(response.status, 404, path);
      assert.match(response.headers.get("content-type"), /^text\/html/, path);
      assert.equal(response.headers.get("cache-control"), "no-store", path);
      const html = (await response.text()).replaceAll("&#39;", "'");
      const { title, home, back } = LOST[lang];
      assert.equal(tags(html, "html")[0].lang, lang, path);
      // The message, the kite and one link: no menu, no footer and no other text.
      const body = html.slice(html.indexOf("<body")).replace(/<script[\s\S]*?<\/script>/g, "");
      assert.equal(body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(), `${title} ${back}`, path);
      assert.ok(body.includes(`<h1>${title}</h1>`), `${path}: heading`);
      assert.deepEqual(tags(body, "a").map((link) => link.href), [home], path);
      assert.match(html, /<meta name="robots" content="noindex">/, path);
      assert.doesNotMatch(html, /rel="canonical"|rel="alternate" hreflang|property="og:/, path);
      // Its links and files exist: the page is not in the folder that the other tests read.
      for (const [, reference] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
        const url = new URL(reference, SITE);
        if (url.origin === SITE) read(dist, fileFor(url.pathname));
      }
    }
  } finally {
    server.stop();
  }
});

test("the 404 page never repeats the address it was asked for", async () => {
  const server = await serve(dist);
  try {
    for (const path of ["/zzmark", "/es/zzmark/", "/%3Cscript%3Ezzmark%3C/script%3E", "/x?q=%22%3E%3Cimg%20src=zzmark%3E", "/es/%22onload=%22zzmark"]) {
      const response = await server.get(path);
      assert.equal(response.status, 404, path);
      assert.doesNotMatch(await response.text(), /zzmark/, path);
    }
  } finally {
    server.stop();
  }
});

test("only the 404 page needs the server, and no address redirects", () => {
  for (const out of [dist, published, withoutNotes]) {
    const { routes } = deployment(out).manifest;
    assert.deepEqual(routes.filter((route) => route.target.kind === "redirect").map((route) => route.source), []);
    // The first route that matches an address is the one that answers.
    const answer = (path) => routes.find((route) => new RegExp(route.source).test(path));
    for (const file of pages(out).concat("rss.xml", "es/rss.xml", "sitemap.xml", "robots.txt", "og.png")) {
      const path = `/${file.replace(/index\.html$/, "")}`;
      for (const address of new Set([path, path.replace(/(.)\/$/, "$1")])) assert.equal(answer(address).target.kind, "static", address);
    }
    assert.equal(answer("/zz").fallback.kind, "compute");
    assert.ok(!files(out).some((file) => /(^|\/)404(\.html|\/)/.test(file)), "a 404 page is published as a file, with status 200");
  }
  // Amplify publishes the folder the adapter writes.
  assert.deepEqual(JSON.parse(readFileSync(join(ROOT, "amplify.jsonc"), "utf8")), { name: "lautioliver", deploy: { output_directory: ".amplify" } });
});

test("the 404 page is light: no Three.js, and all its files but the fonts stay under 60 KB", async () => {
  const server = await serve(dist);
  try {
    const html = await (await server.get("/zz")).text();
    assert.ok(!html.includes("<canvas") && !/scene|three/i.test(html), "it mentions the 3D scene");
    const own = [...html.matchAll(/\s(?:href|src)="(\/_astro\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(own.some((path) => path.endsWith(".webp")) && own.some((path) => path.endsWith(".css")), `own files: ${own}`);
    const bytes = html.length + own.reduce((sum, path) => sum + readFileSync(join(dist, path)).length, 0);
    assert.ok(bytes < 60_000, `${bytes} bytes`);
  } finally {
    server.stop();
  }
});

test("the image endpoint of the adapter is closed", async () => {
  for (const out of [dist, published, withoutNotes]) {
    const { manifest } = deployment(out);
    // Amplify's optimizer answers before the server function, so asking the function is not enough.
    assert.deepEqual(manifest.routes.filter((route) => route.target.kind === "imageOptimization").map((route) => route.source), []);
    assert.equal(manifest.imageSettings, undefined);
  }
  const server = await serve(dist);
  try {
    // Amplify's optimizer reads `url`; Astro's own endpoint reads `href`.
    for (const query of ["", "?url=/og.png&w=640&q=75", "?href=/og.png&w=640&f=webp", "?href=https://example.com/a.png&w=640&f=webp"]) {
      for (const path of ["/_image", "/_image/"]) {
        const response = await server.get(path + query);
        assert.equal(response.status, 404, path + query);
        assert.equal(await response.text(), "Not Found", path + query);
      }
    }
  } finally {
    server.stop();
  }
});

const ENGINEERING = {
  en: {
    path: "/engineering/", title: "Engineering", all: "All articles and cases", nav: "Main",
    intro: "Here I write about what I build, what I decide and what goes wrong.",
    articles: ["articles", "Technical articles", "Technical article"], cases: ["cases", "Case studies", "Case study"],
    inShort: "In short", contents: "Contents",
    // Newest first, as the section and the home list them.
    notes: [
      { path: "/notes/a-test-that-cant-fail-proves-nothing/", title: "A test that can't fail proves nothing", meta: "December 28, 2026 · Coding agents · 2 min read" },
      { path: "/notes/the-question-that-got-lost-when-we-switched-chats/", title: "The question that got lost when we switched chats", meta: "December 26, 2026 · Coding agents · 2 min read" },
    ],
    studies: [
      {
        path: "/work/the-review-that-could-run-a-strangers-code/", title: "The review that could run a stranger's code", meta: "3 min read",
        headings: ["Context", "Problem", "How it was found", "Decision", "How it was checked", "What I don't know", "What I learned"],
      },
      {
        path: "/work/the-valid-payment-the-system-could-refund/", title: "The valid payment the system could refund", meta: "2 min read",
        headings: ["Context", "Problem", "Why it happened", "Decision", "Result", "What I don't know", "What I learned"],
      },
    ],
  },
  es: {
    path: "/es/ingenieria/", title: "Ingeniería", all: "Todos los artículos y casos", nav: "Principal",
    intro: "Acá escribo sobre lo que construyo, lo que decido y lo que sale mal.",
    articles: ["articulos", "Artículos técnicos", "Artículo técnico"], cases: ["casos", "Casos reales", "Caso real"],
    inShort: "En breve", contents: "Contenido",
    notes: [
      { path: "/es/notas/un-test-que-no-puede-fallar-no-prueba-nada/", title: "Un test que no puede fallar no prueba nada", meta: "28 de diciembre de 2026 · Agentes de código · 2 min de lectura" },
      { path: "/es/notas/la-pregunta-que-se-perdio-al-cambiar-de-chat/", title: "La pregunta que se perdió al cambiar de chat", meta: "26 de diciembre de 2026 · Agentes de código · 2 min de lectura" },
    ],
    studies: [
      {
        path: "/es/trabajo/la-revision-que-podia-ejecutar-codigo-de-un-desconocido/", title: "La revisión que podía ejecutar código de un desconocido", meta: "2 min de lectura",
        headings: ["Contexto", "Problema", "Cómo se encontró", "Decisión", "Cómo se comprobó", "Lo que no sé", "Qué aprendí"],
      },
      {
        path: "/es/trabajo/el-pago-valido-que-el-sistema-podia-devolver/", title: "El pago válido que el sistema podía devolver", meta: "2 min de lectura",
        headings: ["Contexto", "Problema", "Por qué pasaba", "Decisión", "Resultado", "Lo que no sé", "Qué aprendí"],
      },
    ],
  },
};
const textOf = (html) => html.replace(/<[^>]*>/g, " ").replace(/&#39;|’/g, "'").replace(/\s+/g, " ").trim();
/** An element of a page by its tag and one attribute, up to its first closing tag; empty if it is not there. */
const element = (html, tag, attribute) => html.match(new RegExp(`<${tag}\\b[^>]*${attribute}[^>]*>[\\s\\S]*?</${tag}>`))?.[0] ?? "";
/** The section page of a language; it fails here, and not when reading it, while the page does not exist. */
function sectionPage(dir, lang) {
  const file = fileFor(ENGINEERING[lang].path);
  assert.ok(existsSync(join(dir, file)), `${file} is missing`);
  return read(dir, file);
}
/** What a group of the section lists: address, title and data of each piece. */
const listed = (html, id) => [...element(html, "section", `id="${id}"`).matchAll(/<article>([\s\S]*?)<\/article>/g)].map(([, item]) => ({
  path: tags(item, "a")[0].href, title: textOf(element(item, "h3", "")), meta: textOf(element(item, "p", 'class="meta"')), text: textOf(item),
}));

test("the engineering section lists the articles and both cases, in both languages", () => {
  for (const [lang, t] of Object.entries(ENGINEERING)) {
    const html = sectionPage(dist, lang);
    assert.equal(textOf(element(html, "h1", "")), t.title);
    assert.ok(textOf(html).includes(t.intro), `${lang}: intro`);
    assert.deepEqual([...html.matchAll(/<h2\b[\s\S]*?<\/h2>/g)].map((m) => textOf(m[0])), [t.articles[1], t.cases[1]], lang);
    const articles = listed(html, t.articles[0]);
    assert.deepEqual(articles.map(({ path, title, meta }) => ({ path, title, meta })), t.notes, lang);
    const cases = listed(html, t.cases[0]);
    assert.deepEqual(cases.map(({ path, title, meta }) => ({ path, title, meta })), t.studies.map(({ path, title, meta }) => ({ path, title, meta })), lang);
    for (const item of [...articles, ...cases]) assert.ok(item.text.length > item.title.length + item.meta.length + 40, `${item.path}: summary`);
  }
});

test("the engineering section puts the newest article first when there are many, after the newer ones of the site", () => {
  for (const [lang, t] of Object.entries(ENGINEERING)) {
    const html = sectionPage(published, lang);
    const titles = listed(html, t.articles[0]).map((item) => item.title);
    // The notes of the repo and the fixture are newer than these.
    const newer = t.notes.length + 1;
    assert.equal(titles.length, newer + MANY.length, lang);
    assert.deepEqual(titles.slice(newer), MANY.map((note) => note.title).reverse(), lang);
  }
});

test("the engineering sections of the site and of the home list the cases newest first, and one without a place in the order goes before them", () => {
  for (const [lang, t] of Object.entries(ENGINEERING)) {
    const [home, section, fixture] = lang === "es" ? ["es/index.html", "ingenieria", "/es/trabajo/caso-de-prueba/"] : ["index.html", "engineering", "/work/fixture-case/"];
    for (const [out, extra] of [[dist, []], [published, [fixture]]]) {
      const expected = [...extra, ...t.studies.map(({ path }) => path)];
      assert.deepEqual(listed(sectionPage(out, lang), t.cases[0]).map(({ path }) => path), expected, `${lang}: section`);
      assert.deepEqual(homeCases(read(out, home), section).map(({ path }) => path), expected, `${lang}: home`);
    }
  }
});

test("a kind with nothing published leaves no trace in the engineering section", () => {
  for (const [lang, t] of Object.entries(ENGINEERING)) {
    const html = sectionPage(withoutNotes, lang);
    assert.deepEqual([...html.matchAll(/<section\b[^>]*id="([^"]+)"/g)].map((m) => m[1]), [t.cases[0]], lang);
    assert.ok(!textOf(html).includes(t.articles[1]), lang);
  }
});

test("the menu of every page and the content of the home link the engineering section", () => {
  for (const [out, page] of [dist, withoutNotes].flatMap((dir) => pages(dir).map((name) => [dir, name]))) {
    const t = ENGINEERING[page.startsWith("es/") ? "es" : "en"];
    const html = read(out, page);
    const links = tags(element(html, "nav", `aria-label="${t.nav}"`), "a").filter((link) => link.href === t.path);
    assert.equal(links.length, 1, `${page}: menu`);
    assert.equal(links[0]["aria-current"], `/${page}` === `${t.path}index.html` ? "page" : undefined, page);
    if (HOMES.includes(page)) assert.ok(element(html, "main", "").includes(`<a href="${t.path}">${t.all}</a>`), `${page}: content`);
  }
});

test("the menu has the same four links on every page, with or without notes", () => {
  const menus = {
    en: [["/#work", "Work"], ["/engineering/", "Engineering"], ["#contact", "Contact"], "Español"],
    es: [["/es/#trabajo", "Trabajo"], ["/es/ingenieria/", "Ingeniería"], ["#contacto", "Contacto"], "English"],
  };
  for (const out of [dist, published, withoutNotes]) {
    for (const page of pages(out)) {
      const lang = page.startsWith("es/") ? "es" : "en";
      const html = read(out, page);
      const menu = element(html, "nav", `aria-label="${ENGINEERING[lang].nav}"`);
      const links = [...menu.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], textOf(m[2])]);
      // The last one goes to the same page in the other language.
      const [language] = links.splice(-1);
      const translation = tags(html, "link").find((link) => link.hreflang === (lang === "es" ? "en" : "es"));
      assert.equal(`${SITE}${language?.[0]}`, translation.href, page);
      assert.deepEqual([...links, language?.[1]], menus[lang], page);
    }
  }
});

test("every article and case say their kind and their data, and link back to the section", () => {
  for (const t of Object.values(ENGINEERING)) {
    for (const [path, meta] of [...t.notes.map(({ path, meta }) => [path, `${t.articles[2]} · ${meta}`]), ...t.studies.map(({ path, meta }) => [path, `${t.cases[2]} · ${meta}`])]) {
      const main = element(read(dist, fileFor(path)), "main", "");
      const back = element(main, "a", 'class="back"');
      assert.ok(back, `${path}: back link`);
      assert.deepEqual([tags(back, "a")[0].href, textOf(back)], [t.path, `← ${t.title}`], path);
      assert.equal(textOf(element(main, "p", 'class="meta"')), meta, path);
    }
  }
});

test("the reading time counts the words of the text, and the summary of a case", () => {
  for (const [path, minutes] of [
    ["/notes/fixture-note/", "1 min read"], ["/work/fixture-case/", "1 min read"],
    ["/es/notas/nota-de-prueba/", "3 min de lectura"], ["/es/trabajo/caso-de-prueba/", "3 min de lectura"],
  ]) assert.ok(textOf(element(read(published, fileFor(path)), "p", 'class="meta"')).endsWith(` ${minutes}`), path);
});

test("every case has a table of contents that follows its headings, and the articles, with few headings, have none", () => {
  for (const t of Object.values(ENGINEERING)) {
    for (const study of t.studies) {
      const main = element(read(dist, fileFor(study.path)), "main", "");
      const headings = [...main.matchAll(/<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => [`#${m[1]}`, textOf(m[2])]);
      assert.deepEqual(headings.map(([, text]) => text), study.headings, study.path);
      const contents = element(main, "nav", 'class="toc"');
      assert.ok(textOf(contents).startsWith(t.contents), study.path);
      assert.deepEqual([...contents.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], textOf(m[2])]), headings, study.path);
    }
    for (const { path } of t.notes) assert.ok(!read(dist, fileFor(path)).includes('class="toc"'), path);
  }
  assert.ok(!read(published, "work/fixture-case/index.html").includes('class="toc"'), "two headings");
});

test("the card of every case shows its summary, the page says each sentence of it only once, and an article has no card", () => {
  for (const t of Object.values(ENGINEERING)) {
    for (const { path } of t.studies) {
      const html = read(dist, fileFor(path));
      const summary = tags(html, "meta").find((meta) => meta.name === "description").content.replaceAll("&#39;", "'");
      const main = textOf(element(html, "main", ""));
      assert.equal(textOf(element(html, "aside", 'class="card"')), `${t.inShort} ${summary}`, path);
      // Sentence by sentence: the text of the file may not repeat a part of the card either.
      for (const sentence of summary.split(/(?<=\.)\s+/u)) assert.equal(main.split(sentence).length - 1, 1, `${path}: ${sentence}`);
    }
    for (const { path } of t.notes) assert.ok(!read(dist, fileFor(path)).includes('class="card"'), path);
  }
});

/** The illustration of each case, in the order of `studies`: what it draws, its caption and its text equivalent. */
const ILLUSTRATIONS = {
  en: [
    {
      drawing: [
        "Before the rule", "A change from outside", "The review opens its working copy and runs its tests", "The stranger's code runs on the reviewer's machine",
        "With the rule", "Where does the change come from?", "Outside or unknown", "Does a person who knows the risk say yes?",
        "Without that yes", "The review only reads the code and says what was left unchecked", "With that yes", "The code runs with the same permissions as before",
      ],
      caption: "The rule puts a person's yes before anything runs. It does not isolate the code.",
      text: "Before the rule: a change came from outside, the review opened its working copy and ran its tests, and the stranger's code ran on the reviewer's machine. With the rule: the first question is where the change comes from. If it comes from outside, or that is unknown, nothing runs without the yes of a person who knows the risk. Without that yes, the review only reads the code and says what was left unchecked. With that yes, the code runs with the same permissions as before.",
    },
    {
      drawing: [
        "Old rule", "One charge", "First notice", "Identifier A", "Second notice", "Identifier B", "Taken as the payment", "Taken as a duplicate charge and refunded",
        "New rule", "One charge", "One notice", "Identifier A", "Another notice", "Identifier B", "In either order", "One payment, no refund",
      ],
      caption: "One charge, two notices: the old rule refunded the second one; the new rule treats both as the same payment.",
      text: "Old rule: one charge arrived in two notices, each with its own identifier. The first was taken as the payment and the second as a duplicate charge, which was refunded. New rule: both notices are the same payment, in either order, and there is no refund.",
    },
  ],
  es: [
    {
      drawing: [
        "Antes de la regla", "Un cambio de afuera", "La revisión abre su copia de trabajo y corre sus tests", "El código del desconocido corre en la máquina de quien revisa",
        "Con la regla", "¿De dónde viene el cambio?", "De afuera o no se sabe", "¿Dice que sí una persona que sabe lo que arriesga?",
        "Sin ese sí", "La revisión solo lee el código y aclara qué quedó sin comprobar", "Con ese sí", "El código corre con los mismos permisos que antes",
      ],
      caption: "La regla pone el sí de una persona antes de ejecutar algo. No aísla el código.",
      text: "Antes de la regla: llegaba un cambio de afuera, la revisión abría su copia de trabajo y corría sus tests, y el código del desconocido corría en la máquina de quien revisaba. Con la regla: lo primero es saber de dónde viene el cambio. Si viene de afuera, o no se sabe, no se ejecuta nada sin el sí de una persona que sabe lo que arriesga. Sin ese sí, la revisión solo lee el código y aclara qué quedó sin comprobar. Con ese sí, el código corre con los mismos permisos que antes.",
    },
    {
      drawing: [
        "Regla vieja", "Un cobro", "Primer aviso", "Identificador A", "Segundo aviso", "Identificador B", "Se toma como el pago", "Se toma como un cobro duplicado y se devuelve",
        "Regla nueva", "Un cobro", "Un aviso", "Identificador A", "Otro aviso", "Identificador B", "En cualquier orden", "Un solo pago, sin devolución",
      ],
      caption: "Un cobro, dos avisos: la regla vieja devolvía el segundo; la nueva trata a los dos como el mismo pago.",
      text: "Regla vieja: un cobro llegaba en dos avisos, cada uno con su identificador. El primero se tomaba como el pago y el segundo, como un cobro duplicado, que se devolvía. Regla nueva: los dos avisos son el mismo pago, en cualquier orden, y no hay devolución.",
    },
  ],
};
/** The text of a case, from its heading to the end of the article, without its illustration. */
const FIGURE = /<figure\b[\s\S]*?<\/figure>/g;
const proseOf = (html) => html.match(/<div class="prose">([\s\S]*?)<\/article>/)?.[1] ?? "";

test("every case has one illustration, at the end of the section that explains it, with a caption and a text equivalent", () => {
  for (const [lang, t] of Object.entries(ENGINEERING)) {
    t.studies.forEach(({ path, headings }, i) => {
      const prose = proseOf(read(dist, fileFor(path)));
      const [figure, ...more] = prose.match(FIGURE) ?? [];
      assert.ok(figure, `${path}: no illustration`);
      assert.equal(more.length, 0, path);
      const { drawing, caption, text } = ILLUSTRATIONS[lang][i];
      assert.equal(textOf(element(figure, "figcaption", "")), caption, path);
      assert.equal(textOf(element(figure, "p", 'class="equivalent"')), text, path);
      // A screen reader gets the text, not the loose labels.
      const hidden = figure.match(/<div class="drawing" aria-hidden="true">([\s\S]*)<\/div>\s*<p class="equivalent">/)?.[1] ?? "";
      assert.equal(textOf(hidden), drawing.join(" "), path);
      // Between the heading of the decision and the next one.
      const at = headings.findIndex((heading) => /^Decisi/.test(heading));
      const before = [...prose.slice(0, prose.indexOf(figure)).matchAll(/<h2\b[\s\S]*?<\/h2>/g)].map((m) => textOf(m[0]));
      assert.deepEqual(before, headings.slice(0, at + 1), path);
      assert.match(prose.slice(prose.indexOf(figure) + figure.length), /^\s*<h2\b/, `${path}: it does not close the section`);
    });
  }
});

test("the illustrations leave the text of the cases as it is written", () => {
  const plain = (text) => text.replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
  let checked = 0;
  for (const file of files(join(ROOT, "src/content/cases")).filter((name) => name.endsWith(".md"))) {
    const [lang, slug] = file.replace(/\.md$/, "").split("/");
    const [, body] = readFileSync(join(ROOT, "src/content/cases", file), "utf8").match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
    const page = `${lang === "es" ? "es/trabajo" : "work"}/${slug}/index.html`;
    assert.equal(plain(textOf(proseOf(read(dist, page)).replace(FIGURE, "").replaceAll("&quot;", '"'))), plain(body.replace(/^#+ /gm, "")), file);
    checked += 1;
  }
  assert.equal(checked, 4);
});

test("a case without an illustration and a note have no figure, and keep their text", () => {
  for (const [path, text] of [["/work/fixture-case/", "One Text. Two Text."], ["/notes/fixture-note/", "Fixture body."]]) {
    const prose = proseOf(read(published, fileFor(path)));
    assert.equal(textOf(prose), text, path);
    assert.doesNotMatch(prose, /<figure/, path);
  }
});

test("an illustration for a section that its case does not have fails the build", () => {
  const text = readFileSync(join(ROOT, "src/i18n.ts"), "utf8");
  const wrong = text.replace('section: "decision"', 'section: "nowhere"');
  let output = "";
  try {
    build({ "src/i18n.ts": wrong });
  } catch (error) {
    output = `${error.stdout}${error.stderr}`;
  }
  assert.match(output, /No section "nowhere"/);
});

test("the two languages of each article and case are one piece", () => {
  const pieces = ({ notes, studies }) => [...notes, ...studies];
  pieces(ENGINEERING.en).forEach(({ path }, i) => {
    const pair = { en: `${SITE}${path}`, es: `${SITE}${pieces(ENGINEERING.es)[i].path}` };
    for (const url of Object.values(pair)) {
      const links = tags(read(dist, fileFor(new URL(url).pathname)), "link").filter((link) => link.hreflang);
      assert.deepEqual(Object.fromEntries(links.map((link) => [link.hreflang, link.href])), { ...pair, "x-default": pair.en }, url);
    }
  });
});

test("a published note without a topic, or with one that has no name, fails the build", () => {
  // CI colours the output: there are codes between the name of the field and its message.
  for (const [topic, message] of [["", /A published note needs a topic/], ["topic: nothing\n", /topic\S*: Invalid /]]) {
    const note = fixtureNote("Wrong note").replace("topic: agents\n", topic);
    let output = "";
    try {
      build({ "src/content/notes/en/fixture-wrong.md": note });
    } catch (error) {
      output = `${error.stdout}${error.stderr}`;
    }
    assert.match(output, message);
  }
});

/** The text of every JSON-LD block of a page. */
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

test("the home at / tells search engines the name of the site, once", () => {
  for (const out of [dist, published, withoutNotes]) {
    const blocks = jsonLd(read(out, "index.html"));
    assert.equal(blocks.length, 1);
    assert.deepEqual(JSON.parse(blocks[0]), {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Lautaro Oliver",
      alternateName: ["Lauti Oliver", "lautioliver.com"],
      url: `${SITE}/`,
    });
  }
});

test("no other page carries structured data, the 404 page included", async () => {
  for (const out of [dist, published, withoutNotes]) {
    const others = pages(out).filter((page) => page !== "index.html");
    assert.ok(others.includes("es/index.html"));
    for (const page of others) assert.doesNotMatch(read(out, page), /application\/ld\+json/, page);
  }
  const server = await serve(dist);
  try {
    for (const path of ["/zz", "/es/zz"]) {
      const response = await server.get(path);
      assert.equal(response.status, 404, path);
      assert.doesNotMatch(await response.text(), /application\/ld\+json/, path);
    }
  } finally {
    server.stop();
  }
});

test("the site name block takes its name and address from the constants, and cannot close its script", () => {
  const change = (path, from, to) => {
    const text = readFileSync(join(ROOT, path), "utf8");
    assert.ok(text.includes(from), `${path} no longer has ${from}`);
    return text.replace(from, to);
  };
  const name = "Zz </script><b>";
  const out = build({
    "src/i18n.ts": change("src/i18n.ts", 'SITE_NAME = "Lautaro Oliver"', `SITE_NAME = "${name}"`),
    "astro.config.mjs": change("astro.config.mjs", `site: "${SITE}"`, 'site: "https://example.test"'),
  });
  const blocks = jsonLd(read(out, "index.html"));
  assert.equal(blocks.length, 1);
  const block = JSON.parse(blocks[0]);
  assert.equal(block.name, name);
  assert.equal(block.url, "https://example.test/");
  assert.doesNotMatch(blocks[0], /</);
});
