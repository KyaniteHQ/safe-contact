// Draws a hidden link as two stacked plates, in the style of the layer drawing
// on kyanitelabs.com (colours from its DESIGN.md). The lit upper plate is what
// people see, the real address. The lower plate is what the HTML holds, the
// decoy, which a bot copies letter by letter.
// Used by banner.js (the README banner) and demo.js (the live drawing).
//
// Text is drawn as outlines, because an SVG in a README cannot load fonts.
// plates-outlines.json holds them: Geist Mono 500 for addresses and chips, one
// glyph per character, and Geist for the fixed lines (both SIL Open Font License).
import { readFileSync } from "node:fs";
import { mailto, render } from "../dist/index.js";

const { mono, lines } = JSON.parse(readFileSync(new URL("plates-outlines.json", import.meta.url), "utf8"));

const DARK = {
  page: "#000", ink: "#f8fafc", ink2: "#a3a3a8", guide: "#4a4d57",
  screen: "#f4f4f5", address: "#1d4ed8", edge: "#86a8ff", sideLit: "#1d2a55", hatchLit: "#86a8ff",
  plate: "#17181c", plateEdge: "#3f3f46", side: "#0b0b0d", hatch: "#5a5d68", decoy: "#a3a3a8", taken: "#3f3f46", takenInk: "#f8fafc",
  chip: "#27282e", chipInk: "#f8fafc", tile: "#cacaca", glyph: "#18181b",
};
const LIGHT = {
  ...DARK, page: "#f4f5f7", ink: "#0b0c10", ink2: "#4a4c55", guide: "#a9adb8",
  screen: "#fff", edge: "#1d4ed8", sideLit: "#dbe4ff", hatchLit: "#1d4ed8",
  plate: "#e4e5ea", plateEdge: "#b9bcc6", side: "#d3d5db", hatch: "#8f94a1", decoy: "#4a4c55", taken: "#c3c6d0", takenInk: "#0b0c10",
  chip: "#dcdee4", chipInk: "#0b0c10", tile: "#4a4c55", glyph: "#fff",
};
const COBALT = "#1d4ed8";

const n = (value) => String(Math.round(value * 100) / 100);
const vars = (theme) => Object.entries(theme).map(([name, value]) => `--${name}:${value}`).join(";");

/** What the library puts in the HTML for this address: read from render(), not made up here. */
function decoyOf(address) {
  return /<span[^>]*>([^<]*)<\/span>/.exec(render(mailto(address)))[1];
}

function monoText(text, x, y, size) {
  const scale = size / mono.unitsPerEm;
  return Array.from(text, (char, i) => {
    if (!mono.glyphs[char]) throw new Error(`plates-outlines.json has no outline for ${JSON.stringify(char)}`);
    return `<path transform="translate(${n(x + i * mono.advance * size)} ${n(y)})scale(${n(scale * 1e4)}e-4)" d="${mono.glyphs[char]}"/>`;
  }).join("");
}

const line = (key, x, y, size, fill) =>
  `<path fill="var(--${fill})" transform="translate(${n(x)} ${n(y)})scale(${n((size / lines[key].unitsPerEm) * 1e4)}e-4)" d="${lines[key].d}"/>`;

// A plate lies flat, turned a little: U runs along the text, V towards the viewer.
const U = [0.985, 0.1];
const V = [-0.3, 0.64];
const flat = `matrix(${[...U, ...V, 0, 0]})`;

/** The sizes of a plate whose characters are `cell` wide. */
function plateSize(address, cell) {
  const pad = cell * 0.55;
  return { cell, pad, w: address.length * cell + 2 * pad, d: cell * 2.75, thick: cell * 0.32, size: cell / mono.advance };
}

/** One plate with its far left corner at 0,0. `content` is drawn on its surface. */
function plate({ w, d, thick }, lit, content) {
  const at = (u, v, down = 0) => `${n(u * U[0] + v * V[0])} ${n(u * U[1] + v * V[1] + down)}`;
  const sides = `M${at(0, d)}L${at(w, d)}L${at(w, 0)}L${at(w, 0, thick)}L${at(w, d, thick)}L${at(0, d, thick)}z`;
  const front = `M${at(0, d)}L${at(w, d)}L${at(w, d, thick)}L${at(0, d, thick)}z`; // the end face is too thin for the hatch
  const [side, hatch, top, edge] = lit ? ["sideLit", "hatchLit", "screen", "edge"] : ["side", "hatch", "plate", "plateEdge"];
  return `<path fill="var(--${side})" d="${sides}"/><path fill="url(#${hatch})" d="${front}"/>
<g transform="${flat}"><path fill="var(--${top})" d="M0 0H${n(w)}V${n(d)}H0z"/>${content}<path fill="none" stroke="var(--${edge})" stroke-width="2" d="M0 0H${n(w)}V${n(d)}H0z"/></g>`;
}

const pattern = (id, step) =>
  `<pattern id="${id}" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path fill="var(--${id})" d="M0 0h${n(step * 0.34)}v${step}H0z"/></pattern>`;

const baseline = (p) => p.d / 2 + p.size * 0.32;

function people(address, p, withText = true) {
  const y = baseline(p);
  const text = `<g fill="var(--address)">${monoText(address, p.pad, y, p.size)}<path d="M${n(p.pad)} ${n(y + p.size * 0.17)}h${n(p.w - 2 * p.pad)}v${n(p.size * 0.055)}h${n(2 * p.pad - p.w)}z"/></g>`;
  return plate(p, true, withText ? text : "");
}

function bots(decoy, p, still) {
  const y = baseline(p);
  const cells = Array.from(decoy, (char, i) =>
    `<g class="taken t${i}" opacity="${i <= still ? 1 : 0}"><path fill="var(--taken)" d="M${n(p.pad + i * p.cell - 0.3)} ${n(p.d * 0.14)}h${n(p.cell + 0.6)}v${n(p.d * 0.72)}h${n(-p.cell - 0.6)}z"/><g fill="var(--takenInk)">${monoText(char, p.pad + i * p.cell, y, p.size)}</g></g>`).join("");
  const head = `<path class="head" transform="translate(${n(still * p.cell)} 0)" fill="var(--ink)" d="M${n(p.pad + p.cell - 1.5)} ${n(p.d * 0.05)}h3v${n(p.d * 0.9)}h-3z"/>`;
  return plate(p, false, `<g class="marks"><g fill="var(--decoy)">${monoText(decoy, p.pad, y, p.size)}</g>${cells}${head}</g>`);
}

const GLYPHS = {
  people: '<circle cx="50" cy="32" r="18"/><path d="M14 86c0-22 16-33 36-33s36 11 36 33z"/>',
  bots: '<path fill-rule="evenodd" d="M46 8h8v16h28v60H18V24h28zM33 44v16h12V44zM55 44v16h12V44z"/>',
};

/** A label chip as on the site: a glyph tile, then one word. Returns its markup and width. */
function chip(word, x, y, h, lit) {
  const size = h * 0.7;
  const w = h + size * 0.35 * 2 + word.length * mono.advance * size;
  const box = lit ? COBALT : "var(--chip)";
  return {
    w,
    svg: `<path fill="${box}" d="M${n(x)} ${n(y)}h${n(w)}v${h}h${n(-w)}z"/><path fill="var(--tile)" d="M${n(x)} ${n(y)}h${h}v${h}h${-h}z"/>
<g fill="var(--glyph)" transform="translate(${n(x + h * 0.21)} ${n(y + h * 0.21)})scale(${n(h * 0.0058 * 1e4)}e-4)">${GLYPHS[word]}</g>
<g fill="${lit ? "#fff" : "var(--chipInk)"}">${monoText(word, x + h + size * 0.35, y + h * 0.73, size)}</g>`,
  };
}

const MARK = "M55.657 5.594L94.336 44.272Q99.992 49.929 94.336 55.586L55.657 94.265Q50 99.922 44.343 94.265L5.664 55.586Q.008 49.929 5.664 44.272L44.343 5.594Q50-.063 55.657 5.594Z";
const mark = (x, y, size) => `<path fill="url(#mark)" transform="translate(${n(x)} ${n(y)})scale(${size / 100})" d="${MARK}"/>`;
const DEFS = `${pattern("hatchLit", 7)}${pattern("hatch", 7)}<linearGradient id="mark" x2="1" y2="1"><stop stop-color="#5b8cff"/><stop offset="1" stop-color="${COBALT}"/></linearGradient>`;

// One loop, in seconds. The bot copies a letter per step, then everything rests,
// and the plates close and open again (or, without a gap to close, just start over).
const STEP = 0.3;
const REST = 8;
const LOOP = 9.8;
const at = (seconds) => `${n((seconds / LOOP) * 100)}%`;

function copying(count, cell) {
  const over = REST + 0.7;
  const taken = Array.from({ length: count }, (_, i) =>
    `@keyframes t${i}{0%,${at(i * STEP)}{opacity:${i ? 0 : 1}}${at(i * STEP + 0.01)},${at(over)}{opacity:1}${at(over + 0.01)},100%{opacity:${i ? 0 : 1}}}.t${i}{animation-name:t${i}}`).join("");
  const steps = Array.from({ length: count }, (_, i) =>
    `${at(i * STEP)},${at(i < count - 1 ? (i + 1) * STEP - 0.01 : over)}{transform:translate(${n(i * cell)}px,0)}`).join("");
  return `.taken{animation:${LOOP}s linear infinite}${taken}
.head{animation:head ${LOOP}s linear infinite}@keyframes head{${steps}${at(over + 0.01)},100%{transform:translate(0,0)}}`;
}
const CALM = "@media (prefers-reduced-motion:reduce){svg *{animation:none!important;transition:none!important}}";
const STILL = 9; // the letter the bot has reached when nothing moves

function wrap(w, h, address, decoy, theme, css, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="safe-contact: people see ${address}, bots copy ${decoy}">
<style>
svg{${vars(theme)}}
${copying(address.length, css.cell)}${css.more ?? ""}
${CALM}
</style>
<defs>${DEFS}</defs>
<path fill="var(--page)" d="M0 0h${w}v${h}H0z"/>
${body}
</svg>
`;
}

/** The README banner: a self-contained SVG that plays by itself. */
export function banner(address, dark) {
  const decoy = decoyOf(address);
  const p = plateSize(address, 712 / address.length);
  const [x, y, gap] = [396, 176, 122];
  const closed = -(gap - p.thick);
  const move = (open, shut) => `0%,${at(REST)}{${open}}${at(REST + 0.6)},${at(LOOP - 0.8)}{${shut}}${at(LOOP - 0.1)},100%{${open}}`;
  const label = (word, cy, lit) => {
    const c = chip(word, 50, cy - 16, 32, lit);
    const end = x + (p.d / 2) * V[0] - 8;
    return `${c.svg}<path stroke="var(--${lit ? "edge" : "guide"})" stroke-width="2" d="M${n(50 + c.w + 10)} ${n(cy)}H${n(end)}"/>${line(word, 50, cy + 46, 24, "ink2")}`;
  };
  const corner = (u, v) => [x + u * U[0] + v * V[0], y + u * U[1] + v * V[1]];
  const guides = [corner(0, p.d), corner(p.w, p.d), corner(p.w, 0)].map(([gx, gy]) => `M${n(gx)} ${n(gy + p.thick)}V${n(gy + gap)}`).join("");
  return wrap(1200, 490, address, decoy, dark ? DARK : LIGHT, {
    cell: p.cell,
    more: `\n.lower{animation:lower ${LOOP}s ease-in-out infinite}@keyframes lower{${move("transform:translate(0,0)", `transform:translate(0,${n(closed)}px)`)}}
.marks{animation:marks ${LOOP}s linear infinite}@keyframes marks{0%,${at(REST - 0.35)}{opacity:1}${at(REST)},${at(LOOP - 0.3)}{opacity:0}100%{opacity:1}}
.apart{animation:apart ${LOOP}s ease-in-out infinite}@keyframes apart{${move("opacity:1", "opacity:0")}}`,
  }, `${line("name", 46, 92, 74, "ink")}
${line("lead", 50, 138, 29, "ink2")}
${mark(1150 - lines.brand.width * 25 - 38, 47, 28)}${line("brand", 1150 - lines.brand.width * 25, 70, 25, "ink")}
<g class="apart">${label("bots", y + (p.d / 2) * V[1] + gap, false)}<path stroke="var(--guide)" stroke-width="2" stroke-dasharray="3 5" d="${guides}"/></g>
<g transform="translate(${x} ${y + gap})"><g class="lower">${bots(decoy, p, STILL)}</g></g>
${label("people", y + (p.d / 2) * V[1], true)}
<g transform="translate(${x} ${y})">${people(address, p)}</g>`);
}

const NARROW = 540; // the width of the narrow drawing: the phone banner and the demo
/** The two plates one below the other, each under its label. */
function narrow(address, y, lower) {
  const p = plateSize(address, 456 / address.length);
  const row = (word, cy, lit) => {
    const c = chip(word, 20, cy - 13, 26, lit);
    return c.svg + line(word, 20 + c.w + 12, cy + 7, 20.5, "ink2");
  };
  const x = 20 - p.d * V[0];
  return { p, x, y: y + 30, svg: (text) => `${row("people", y, true)}
<g transform="translate(${n(x)} ${y + 30})">${people(address, p, text)}</g>
<g class="who">${row("bots", y + 132, false)}</g>
<g transform="translate(${n(x)} ${y + 162})">${lower(p)}</g>` };
}

/** The same banner for narrow screens. */
export function phoneBanner(address, dark) {
  const decoy = decoyOf(address);
  const art = narrow(address, 206, (p) => bots(decoy, p, STILL));
  return wrap(NARROW, 494, address, decoy, dark ? DARK : LIGHT, { cell: art.p.cell }, `${mark(20, 24, 24)}${line("brand", 52, 43, 21, "ink")}
${line("name", 16, 116, 75, "ink")}
${line("lead", 20, 156, 22.9, "ink2")}
${art.svg(true)}`);
}

/**
 * The drawing for the demo page, around a real link: demo/style.css lays the
 * link over the upper plate, and demo/plates.js writes its live href on the
 * lower plate, which lights up when someone reaches for the link.
 */
export function livePlates(address) {
  const decoy = decoyOf(address);
  const art = narrow(address, 16, (p) => `${bots(decoy, p, STILL)}<g class="real" transform="${flat}"><path fill="${COBALT}" d="M0 0H${n(p.w)}V${n(p.d)}H0z"/><text x="${n(p.w / 2)}" y="${n(p.d / 2 + 10)}" text-anchor="middle" font-size="30"></text></g>`);
  return `<svg viewBox="19 0 ${NARROW - 32} 296" aria-hidden="true">
<style>
.plates svg{${vars(LIGHT)}}
@media (prefers-color-scheme:dark){.plates svg{${vars(DARK)}}}
.plates a{--u:calc(100cqw / ${NARROW - 32});left:calc(${n(art.x - 19)}*var(--u));top:calc(${art.y}*var(--u));width:calc(${n(art.p.w)}*var(--u));height:calc(${n(art.p.d)}*var(--u));font-size:calc(${n(art.p.size)}*var(--u));line-height:calc(${n(art.p.d)}*var(--u));text-indent:calc(${n(art.p.pad)}*var(--u));transform:${flat}}
${copying(address.length, art.p.cell)}
${CALM}
</style>
<defs>${DEFS}</defs>
${art.svg(false)}
</svg>`;
}
