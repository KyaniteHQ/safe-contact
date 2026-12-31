// The contact model, shared by every environment: build a Contact with
// mailto(), tel() or sms(); scramble it with encode() for the page; get it back
// with decode(). Also the two markup rules both renderers follow, so the HTML
// string renderer and the React component cannot drift apart: hiddenAttributes()
// and decoy(), the made-up address the page shows until the reveal.

/** What a link shows and where it goes. Build one with mailto(), tel() or sms(). */
export interface Contact {
  /** What the link shows, e.g. "hello@example.com" or "+39 012 345 6789". */
  text: string;
  /** Where it goes: a mailto:, tel: or sms: URL. */
  href: string;
}

export interface MailtoFields {
  subject?: string;
  body?: string;
  cc?: string | string[];
  bcc?: string | string[];
}

/** The attribute that marks a hidden link and holds its scrambled contact. */
export const ATTRIBUTE = "data-safe-contact";

const ADDRESS = /^[^\s@<>"'?&]+@[^\s@<>"'?&]+$/;
const SCHEME = /^(mailto|tel|sms):/i;

/** An email contact: `mailto("hello@example.com", { subject: "Hi" })`. */
export function mailto(address: string, fields: MailtoFields = {}): Contact {
  const text = address.trim();
  if (!ADDRESS.test(text)) throw new TypeError(`safe-contact: not an email address: ${JSON.stringify(address)}`);
  const { cc, bcc, subject, body } = fields;
  return { text, href: withQuery(`mailto:${text}`, { cc, bcc, subject, body }) };
}

/** A phone contact that calls: `tel("+39 012 345 6789")`. */
export function tel(number: string): Contact {
  return { text: number.trim(), href: `tel:${digits(number)}` };
}

/** A phone contact that opens the messaging app: `sms("+39 012 345 6789", "Hi!")`. */
export function sms(number: string, body?: string): Contact {
  return { text: number.trim(), href: withQuery(`sms:${digits(number)}`, { body }) };
}

/** Adds the non-empty fields, in the given order, percent-encoded (spaces as %20, which mail apps show as spaces). */
function withQuery(base: string, fields: Record<string, string | string[] | undefined>): string {
  const query = Object.entries(fields)
    .filter(([, value]) => value?.length)
    .map(([key, value]) => `${key}=${encodeURIComponent([value].flat().join(","))}`)
    .join("&");
  return query ? `${base}?${query}` : base;
}

function digits(number: string): string {
  const kept = number.replace(/[^\d+]/g, "");
  if (!/^\+?\d{3,}$/.test(kept)) throw new TypeError(`safe-contact: not a phone number: ${JSON.stringify(number)}`);
  return kept;
}

/** Scrambles a contact into the value of the data-safe-contact attribute. */
export function encode({ text, href }: Contact): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(reverse(`${text}\n${href}`))));
}

/** Unscrambles an attribute value; null if it is not one, or not a mailto:, tel: or sms: link. */
export function decode(data: string): Contact | null {
  try {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const plain = reverse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    // The href is percent-encoded, so the last line break is the separator.
    const cut = plain.lastIndexOf("\n");
    const contact = { text: plain.slice(0, cut), href: plain.slice(cut + 1) };
    return cut > 0 && SCHEME.test(contact.href) ? contact : null;
  } catch {
    return null;
  }
}

/** Reverses a string by code point, so emoji and accents survive. */
export function reverse(text: string): string {
  return Array.from(text).reverse().join("");
}

/**
 * What the HTML holds in place of the contact: a made-up address or number
 * that looks ordinary, so a harvester takes it for the real one. For an email
 * it is a common name at a made-up .com, .net or .org domain; for a phone
 * number, random digits after "+0", a country code that does not exist. People
 * never see it: the script draws the real contact over it as soon as it runs.
 *
 * It is derived from the contact, so the same contact always gets the same
 * decoy: server and client render alike, and builds are reproducible. It has
 * the length of the real text, so nothing moves when it is drawn or revealed.
 */
export function decoy({ text, href }: Contact): string {
  const next = random(seed(`${text}\n${href}`));
  return href.startsWith("mailto:") ? fakeAddress(text, next) : fakeNumber(text, next);
}

// Each list has words of every length from 3 to 7, so words() can fill any length.
// Marked pure so the browser script, which makes no decoys, leaves them out.
const NAMES = /* @__PURE__ */ "ana ben eva ian kai leo mia tom zoe anna dave emma jack lena luca nina noah sara alice clara david elena james laura marco peter sofia amelia carlos daniel hannah martin oliver sophie charlie gabriel jessica natalie patrick vanessa william".split(" ");
const SURNAMES = /* @__PURE__ */ "fox kim lee bell cole reed ward adams baker clark evans moore carter foster harris miller murphy bennett collins jenkins sanders simmons".split(" ");
const PLACES = /* @__PURE__ */ "ash bay elm fig fir ivy oak cove fern mill mint birch cedar maple stone copper harbor meadow willow juniper lantern orchard saffron".split(" ");

type Next = () => number;

const between = (next: Next, min: number, max: number) => min + Math.floor(next() * (max - min + 1));
const pick = <T>(next: Next, from: readonly T[]): T => from[between(next, 0, from.length - 1)]!;
const number = (count: number, next: Next) => String(between(next, 10 ** (count - 1), 10 ** count - 1));

/** One word of exactly `length` characters, 3 to 7. */
const word = (length: number, next: Next, list: string[]) => pick(next, list.filter((w) => w.length === length));

/** Words joined by `separator`, `length` characters in all: one from `first`, then from `rest`, never the same twice in a row. */
function words(length: number, separator: string, next: Next, first: string[], rest: string[]): string {
  let out = "";
  for (let list = first, last = ""; ; list = rest) {
    const room = length - out.length;
    // A word that ends it, or one that leaves room for a separator and at least 3 letters.
    last = pick(next, list.filter((w) => w !== last && (w.length === room || w.length <= room - 4)));
    out += last;
    if (last.length === room) return out;
    out += separator;
  }
}

/** e.g. "clara.reed@oak-meadow.com", as long as the real address. */
function fakeAddress(address: string, next: Next): string {
  const at = address.indexOf("@") < 0 ? address.length : address.indexOf("@"); // encode() takes any text
  const domain = address.slice(at + 1);
  let user: string, host: string;
  do user = fakeUser(at, next); while (user === address.slice(0, at));
  do host = fakeDomain(domain.length, next); while (host === domain);
  return `${user}@${host}`;
}

/** A first name, a first name and a surname, or a first name and a number. */
function fakeUser(length: number, next: Next): string {
  if (length < 3) return Array.from({ length }, () => pick(next, [..."abcdefghjklmnprstw"])).join("");
  if (length > 7) return words(length, pick(next, [".", ".", "_"]), next, NAMES, SURNAMES);
  return length > 4 && next() < 0.4 ? word(length - 2, next, NAMES) + number(2, next) : word(length, next, NAMES);
}

/**
 * Two words and a hyphen, or, when that is too long, a word and a number: they
 * read like a small site's name, and are far less often taken than one word.
 */
function fakeDomain(length: number, next: Next): string {
  const name = Math.max(length - 4, 4);
  return `${name > 6 ? words(name, "-", next, PLACES.filter((w) => w.length < name), PLACES) : word(3, next, PLACES) + number(name - 3, next)}.${pick(next, ["com", "com", "net", "org"])}`;
}

/** The number as written, every digit random, after "+0": no country code starts with 0. */
function fakeNumber(number: string, next: Next): string {
  let first = true;
  return `+${number.replace(/^\+/, "").replace(/\d/g, () => (first ? ((first = false), "0") : String(between(next, 0, 9))))}`;
}

/** FNV-1a, a 32-bit hash of the text. */
function seed(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

/** mulberry32: numbers in [0, 1) that are the same for the same seed everywhere. */
function random(state: number): Next {
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A link to a spot on the same page, such as "#email-note". */
export type InPageHref = `#${string}`;

const isInPage = (href: string): href is InPageHref => href.startsWith("#");

export function inPageHref(href: string): InPageHref {
  if (!isInPage(href)) throw new TypeError(`safe-contact: placeholderHref must be an in-page link that starts with "#": ${JSON.stringify(href)}`);
  return href;
}

/**
 * The attributes of a link before its reveal, in order: a placeholder href, so
 * browsers and site CSS treat it as a link; the scrambled contact; and, unless
 * a label shows instead of the address, what screen readers hear. `data` is
 * encode(contact) for render(), or "" for React, which reveals the link itself:
 * the empty value still marks the link for CSS but gives the browser script
 * nothing to act on.
 */
export function hiddenAttributes(
  contact: Contact,
  data: string,
  { hint, labelled, placeholderHref = "#" }: { hint?: string; labelled: boolean; placeholderHref?: InPageHref },
) {
  const defaultHint = contact.href.startsWith("mailto:") ? "Email address, activate to show" : "Phone number, activate to show";
  return { href: inPageHref(placeholderHref), [ATTRIBUTE]: data, "aria-label": labelled ? undefined : hint ?? defaultHint };
}
