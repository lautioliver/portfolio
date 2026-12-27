// UI labels and the home copy. The Spanish copy is the owner's, verbatim; the English one is a translation.
// License: the code here is MIT; the copy (hero, intro and the words of the illustrations) is all rights reserved (see README.md).
export const locales = ["en", "es"] as const;
export type Locale = (typeof locales)[number];

export const SITE_NAME = "Lautaro Oliver";
export const EMAIL = "lauti@lautioliver.com";
export const GITHUB = "https://github.com/lautioliver";
export const SKILLS = "https://www.skillsdirectory.com/authors/lautioliver";
/** The products the third paragraph of the intro names, linked there. The text itself carries no address. */
export const PRODUCTS: Record<string, string> = {
  "Abra Tickets": "https://abratickets.com",
  Poncho: "https://www.ponchocapital.com",
};
export const PLACE = "Salta, Argentina";
/** The hero is in English in both languages. */
export const HERO = ["I build software.", "I rethink how it gets built."] as const;

/** Topics of the notes. A new one is added here with its name in both languages, and the notes use its key. */
export const topics = {
  agents: { en: "Coding agents", es: "Agentes de código" },
} as const satisfies Record<string, Record<Locale, string>>;
export type Topic = keyof typeof topics;

/** What a drawing of a case says: one or two things on the left lead to one on the right, with a lock if it stops there. */
export interface Diagram {
  from: readonly string[];
  to: string;
  locked?: boolean;
}
/** The area and the diagram of each case in the home, by its `key`. A case that is not here is shown without them. */
export const caseExtras: Record<string, Record<Locale, { area: string; diagram?: Diagram }>> = {
  "review-stranger-code": {
    en: { area: "Security", diagram: { from: ["External code"], to: "A person's yes", locked: true } },
    es: { area: "Seguridad", diagram: { from: ["Código externo"], to: "Sí de una persona", locked: true } },
  },
  "valid-payment": {
    en: { area: "Business rules", diagram: { from: ["Notice A", "Notice B"], to: "One payment" } },
    es: { area: "Reglas de negocio", diagram: { from: ["Aviso A", "Aviso B"], to: "Un pago" } },
  },
};

/** A box of an illustration. `tag` is the small line over it: which notice it is, or the answer that leads to it. */
export interface Box {
  tag?: string;
  label: string;
  /** What the decision of the case adds. */
  key?: boolean;
}
/** The drawing inside a case: two panels, before and after its decision. Each row of one or two boxes leads to the next. */
export interface Illustration {
  /** The `id` of the heading whose section it closes. */
  section: string;
  panels: readonly { title: string; rows: readonly (readonly Box[])[] }[];
  caption: string;
  /** The same in words, for whoever does not see the drawing. */
  text: string;
}
/** The illustration of each case, by its `key`. A case that is not here is shown without one. */
export const illustrations: Record<string, Record<Locale, Illustration>> = {
  "review-stranger-code": {
    en: {
      section: "decision",
      panels: [
        {
          title: "Before the rule",
          rows: [
            [{ label: "A change from outside" }],
            [{ label: "The review opens its working copy and runs its tests" }],
            [{ label: "The stranger's code runs on the reviewer's machine" }],
          ],
        },
        {
          title: "With the rule",
          rows: [
            [{ label: "Where does the change come from?" }],
            [{ tag: "Outside or unknown", label: "Does a person who knows the risk say yes?", key: true }],
            [
              { tag: "Without that yes", label: "The review only reads the code and says what was left unchecked" },
              { tag: "With that yes", label: "The code runs with the same permissions as before" },
            ],
          ],
        },
      ],
      caption: "The rule puts a person's yes before anything runs. It does not isolate the code.",
      text: "Before the rule: a change came from outside, the review opened its working copy and ran its tests, and the stranger's code ran on the reviewer's machine. With the rule: the first question is where the change comes from. If it comes from outside, or that is unknown, nothing runs without the yes of a person who knows the risk. Without that yes, the review only reads the code and says what was left unchecked. With that yes, the code runs with the same permissions as before.",
    },
    es: {
      section: "decisión",
      panels: [
        {
          title: "Antes de la regla",
          rows: [
            [{ label: "Un cambio de afuera" }],
            [{ label: "La revisión abre su copia de trabajo y corre sus tests" }],
            [{ label: "El código del desconocido corre en la máquina de quien revisa" }],
          ],
        },
        {
          title: "Con la regla",
          rows: [
            [{ label: "¿De dónde viene el cambio?" }],
            [{ tag: "De afuera o no se sabe", label: "¿Dice que sí una persona que sabe lo que arriesga?", key: true }],
            [
              { tag: "Sin ese sí", label: "La revisión solo lee el código y aclara qué quedó sin comprobar" },
              { tag: "Con ese sí", label: "El código corre con los mismos permisos que antes" },
            ],
          ],
        },
      ],
      caption: "La regla pone el sí de una persona antes de ejecutar algo. No aísla el código.",
      text: "Antes de la regla: llegaba un cambio de afuera, la revisión abría su copia de trabajo y corría sus tests, y el código del desconocido corría en la máquina de quien revisaba. Con la regla: lo primero es saber de dónde viene el cambio. Si viene de afuera, o no se sabe, no se ejecuta nada sin el sí de una persona que sabe lo que arriesga. Sin ese sí, la revisión solo lee el código y aclara qué quedó sin comprobar. Con ese sí, el código corre con los mismos permisos que antes.",
    },
  },
  "valid-payment": {
    en: {
      section: "decision",
      panels: [
        {
          title: "Old rule",
          rows: [
            [{ label: "One charge" }],
            [{ tag: "First notice", label: "Identifier A" }, { tag: "Second notice", label: "Identifier B" }],
            [{ label: "Taken as the payment" }, { label: "Taken as a duplicate charge and refunded" }],
          ],
        },
        {
          title: "New rule",
          rows: [
            [{ label: "One charge" }],
            [{ tag: "One notice", label: "Identifier A" }, { tag: "Another notice", label: "Identifier B" }],
            [{ tag: "In either order", label: "One payment, no refund", key: true }],
          ],
        },
      ],
      caption: "One charge, two notices: the old rule refunded the second one; the new rule treats both as the same payment.",
      text: "Old rule: one charge arrived in two notices, each with its own identifier. The first was taken as the payment and the second as a duplicate charge, which was refunded. New rule: both notices are the same payment, in either order, and there is no refund.",
    },
    es: {
      section: "decisión",
      panels: [
        {
          title: "Regla vieja",
          rows: [
            [{ label: "Un cobro" }],
            [{ tag: "Primer aviso", label: "Identificador A" }, { tag: "Segundo aviso", label: "Identificador B" }],
            [{ label: "Se toma como el pago" }, { label: "Se toma como un cobro duplicado y se devuelve" }],
          ],
        },
        {
          title: "Regla nueva",
          rows: [
            [{ label: "Un cobro" }],
            [{ tag: "Un aviso", label: "Identificador A" }, { tag: "Otro aviso", label: "Identificador B" }],
            [{ tag: "En cualquier orden", label: "Un solo pago, sin devolución", key: true }],
          ],
        },
      ],
      caption: "Un cobro, dos avisos: la regla vieja devolvía el segundo; la nueva trata a los dos como el mismo pago.",
      text: "Regla vieja: un cobro llegaba en dos avisos, cada uno con su identificador. El primero se tomaba como el pago y el segundo, como un cobro duplicado, que se devolvía. Regla nueva: los dos avisos son el mismo pago, en cualquier orden, y no hay devolución.",
    },
  },
};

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
    readCase: "Read case",
    approach: "My approach",
    portrait: "Professional portrait of Lautaro Oliver",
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
    /** A phrase of the second paragraph, shown in the accent colour in the home. The text is not changed. */
    keyPhrase: "how to trust the work of coding agents",
    barrilete: {
      url: "https://barrilete.lautioliver.com",
      kind: "Open source project",
      visit: "Visit Barrilete",
      skills: "Published skills",
      steps: ["Plan", "Code", "Review"],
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
    readCase: "Leer caso",
    approach: "Mi enfoque",
    portrait: "Retrato profesional de Lautaro Oliver",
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
    keyPhrase: "cómo confiar en el trabajo de los agentes de código",
    barrilete: {
      url: "https://barrilete.lautioliver.com/es/",
      kind: "Proyecto open source",
      visit: "Visitar Barrilete",
      skills: "Skills publicadas",
      steps: ["Plan", "Código", "Revisión"],
    },
  },
} as const;
