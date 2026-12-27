// UI labels and the home copy. The Spanish copy is the owner's, verbatim; the English one is a translation.
// License: the code here is MIT; the copy (hero, intro and Barrilete summary) is all rights reserved (see README.md).
export const locales = ["en", "es"] as const;
export type Locale = (typeof locales)[number];

export const SITE_NAME = "Lautaro Oliver";
export const EMAIL = "lauti@lautioliver.com";
export const GITHUB = "https://github.com/lautioliver";
export const SKILLS = "https://www.skillsdirectory.com/authors/lautioliver";
/** The hero is in English in both languages. */
export const HERO = ["I build software.", "I rethink how it gets built."] as const;

/** Topics of the notes. A new one is added here with its name in both languages, and the notes use its key. */
export const topics = {
  agents: { en: "Coding agents", es: "Agentes de código" },
} as const satisfies Record<string, Record<Locale, string>>;
export type Topic = keyof typeof topics;

export const ui = {
  en: {
    home: "/",
    ogLocale: "en_US",
    workPath: "/work/",
    notesPath: "/notes/",
    engineeringPath: "/engineering/",
    feed: "/rss.xml",
    work: "Work",
    workId: "work",
    notes: "Notes",
    notesId: "notes",
    engineering: "Engineering",
    engineeringId: "engineering",
    allPieces: "All articles and cases",
    articles: { id: "articles", title: "Technical articles", one: "Technical article" },
    cases: { id: "cases", title: "Case studies", one: "Case study" },
    readingTime: "min read",
    contents: "Contents",
    inShort: "In short",
    contact: "Contact",
    contactId: "contact",
    navigation: "Main",
    skip: "Skip to content",
    languageName: "English",
    lost: { title: "This page doesn't exist.", back: "Back to home" },
    intro: [
      "I'm Lautaro Oliver, a Computer Engineering student at UCASAL in Salta, Argentina.",
      "I'm interested in one specific problem: how to trust the work of coding agents. They now write a lot, and fast. The hard part is knowing what to review, which decisions not to delegate, and how to check that something works.",
      "I work on that with Barrilete, an open set of rules and tools to take an idea from plan to code without losing control. I also put it to the test in real products: at Abra Tickets and Poncho I build features, make architecture decisions and define how we work with agents.",
      "Here I write about what I build, what I decide and what goes wrong.",
    ],
    /** One phrase of each explained layer of the home, shown in the accent colour. The text is not changed. */
    keyPhrases: [
      "how to trust the work of coding agents",
      "a wrong refund",
      "before the merge",
      "I decided the new rule",
      "take an idea from plan to code without losing control",
      "what goes wrong",
    ],
    barrilete: {
      url: "https://barrilete.lautioliver.com",
      summary: "Open rules and tools to take an idea from plan to code without losing control.",
    },
  },
  es: {
    home: "/es/",
    ogLocale: "es_AR",
    workPath: "/es/trabajo/",
    notesPath: "/es/notas/",
    engineeringPath: "/es/ingenieria/",
    feed: "/es/rss.xml",
    work: "Trabajo",
    workId: "trabajo",
    notes: "Notas",
    notesId: "notas",
    engineering: "Ingeniería",
    engineeringId: "ingenieria",
    allPieces: "Todos los artículos y casos",
    articles: { id: "articulos", title: "Artículos técnicos", one: "Artículo técnico" },
    cases: { id: "casos", title: "Casos reales", one: "Caso real" },
    readingTime: "min de lectura",
    contents: "Contenido",
    inShort: "En breve",
    contact: "Contacto",
    contactId: "contacto",
    navigation: "Principal",
    skip: "Saltar al contenido",
    languageName: "Español",
    lost: { title: "Esta página no existe.", back: "Volver al inicio" },
    intro: [
      "Soy Lautaro Oliver, estudiante de Ingeniería Informática en la UCASAL, en Salta, Argentina.",
      "Me interesa un problema concreto: cómo confiar en el trabajo de los agentes de código. Hoy escriben mucho y rápido. Lo difícil es saber qué revisar, qué decisiones no delegar y cómo comprobar que algo funciona.",
      "Trabajo en eso con Barrilete, un conjunto abierto de reglas y herramientas para llevar una idea del plan al código sin perder el control. También lo pongo a prueba en productos: en Abra Tickets y en Poncho desarrollo funcionalidades, tomo decisiones de arquitectura y defino cómo trabajamos con agentes.",
      "Acá escribo sobre lo que construyo, lo que decido y lo que sale mal.",
    ],
    keyPhrases: [
      "cómo confiar en el trabajo de los agentes de código",
      "una devolución equivocada",
      "antes del merge",
      "Yo decidí la regla nueva",
      "llevar una idea del plan al código sin perder el control",
      "lo que sale mal",
    ],
    barrilete: {
      url: "https://barrilete.lautioliver.com/es/",
      summary: "Reglas y herramientas abiertas para llevar una idea del plan al código sin perder el control.",
    },
  },
} as const;
