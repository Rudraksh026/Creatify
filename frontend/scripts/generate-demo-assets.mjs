// Generates clearly labelled demo product images (SVG) into public/images/demo.
// These are placeholders, not AI output.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const out = join(process.cwd(), "public", "images", "demo");
mkdirSync(out, { recursive: true });

const shapes = {
  bottle: (c) => `
    <rect x="335" y="250" width="130" height="330" rx="26" fill="${c.body}"/>
    <rect x="365" y="200" width="70" height="60" rx="8" fill="${c.body}"/>
    <rect x="355" y="160" width="90" height="52" rx="10" fill="${c.cap}"/>
    <rect x="350" y="360" width="100" height="120" rx="8" fill="${c.label}"/>
    <rect x="365" y="385" width="70" height="8" rx="4" fill="${c.body}" opacity=".7"/>
    <rect x="365" y="405" width="50" height="6" rx="3" fill="${c.body}" opacity=".5"/>
    <rect x="352" y="270" width="14" height="290" rx="7" fill="#fff" opacity=".18"/>`,
  jar: (c) => `
    <rect x="290" y="300" width="220" height="230" rx="34" fill="${c.body}"/>
    <rect x="280" y="240" width="240" height="70" rx="16" fill="${c.cap}"/>
    <rect x="310" y="370" width="180" height="90" rx="8" fill="${c.label}"/>
    <rect x="335" y="395" width="130" height="8" rx="4" fill="${c.body}" opacity=".7"/>
    <rect x="335" y="415" width="90" height="6" rx="3" fill="${c.body}" opacity=".5"/>
    <rect x="305" y="320" width="14" height="190" rx="7" fill="#fff" opacity=".16"/>`,
  box: (c) => `
    <polygon points="270,330 520,330 520,560 270,560" fill="${c.body}"/>
    <polygon points="270,330 330,285 580,285 520,330" fill="${c.cap}"/>
    <polygon points="520,330 580,285 580,515 520,560" fill="${c.label}" opacity=".85"/>
    <rect x="310" y="395" width="170" height="80" rx="6" fill="${c.label}"/>
    <rect x="330" y="418" width="120" height="8" rx="4" fill="${c.body}" opacity=".7"/>
    <rect x="330" y="438" width="80" height="6" rx="3" fill="${c.body}" opacity=".5"/>`,
  can: (c) => `
    <rect x="320" y="230" width="160" height="340" rx="18" fill="${c.body}"/>
    <ellipse cx="400" cy="232" rx="80" ry="16" fill="${c.cap}"/>
    <rect x="320" y="340" width="160" height="110" fill="${c.label}"/>
    <rect x="345" y="378" width="110" height="9" rx="4" fill="${c.body}" opacity=".8"/>
    <rect x="345" y="400" width="70" height="7" rx="3" fill="${c.body}" opacity=".5"/>
    <rect x="336" y="250" width="12" height="300" rx="6" fill="#fff" opacity=".2"/>`,
};

const products = {
  bottle: { body: "#B45309", cap: "#111827", label: "#FEF3C7" },
  jar: { body: "#E7D9C3", cap: "#7C3AED", label: "#FFFFFF" },
  box: { body: "#1E3A8A", cap: "#3B82F6", label: "#E0E7FF" },
  can: { body: "#0EA5E9", cap: "#CBD5E1", label: "#FFFFFF" },
};

const backgrounds = {
  studio: ["#D9DEE7", "#B8C0CF"],
  violet: ["#312E81", "#7C3AED"],
  peach: ["#FDBA74", "#F472B6"],
  forest: ["#14532D", "#65A30D"],
  night: ["#0B1120", "#334155"],
};

function svg(kind, bgKey, label) {
  const [a, b] = backgrounds[bgKey];
  const ad = bgKey !== "studio";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#fff" stop-opacity="${ad ? ".28" : ".5"}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#glow)"/>
  ${ad ? '<circle cx="640" cy="150" r="90" fill="#fff" opacity=".08"/><circle cx="150" cy="620" r="130" fill="#fff" opacity=".06"/>' : ""}
  <ellipse cx="400" cy="585" rx="190" ry="26" fill="#000" opacity=".28"/>
  ${shapes[kind](products[kind])}
  <text x="24" y="776" font-family="Arial, sans-serif" font-size="18" fill="#fff" opacity=".75">${ad ? "Demo output" : "Demo product photo"}</text>
</svg>`;
}

const files = {
  "orig-bottle": ["bottle", "studio", "Amber serum bottle, demo product photo"],
  "orig-jar": ["jar", "studio", "Cream jar, demo product photo"],
  "orig-box": ["box", "studio", "Tea gift box, demo product photo"],
  "orig-can": ["can", "studio", "Sparkling drink can, demo product photo"],
  "gen-bottle-1": ["bottle", "violet", "Amber serum bottle on violet backdrop, demo output"],
  "gen-bottle-2": ["bottle", "night", "Amber serum bottle on dark backdrop, demo output"],
  "gen-bottle-3": ["bottle", "peach", "Amber serum bottle on warm backdrop, demo output"],
  "gen-jar-1": ["jar", "peach", "Cream jar on warm backdrop, demo output"],
  "gen-jar-2": ["jar", "forest", "Cream jar on green backdrop, demo output"],
  "gen-box-1": ["box", "night", "Tea gift box on dark backdrop, demo output"],
  "gen-box-2": ["box", "violet", "Tea gift box on violet backdrop, demo output"],
  "gen-can-1": ["can", "forest", "Drink can on green backdrop, demo output"],
  "gen-can-2": ["can", "violet", "Drink can on violet backdrop, demo output"],
};

for (const [name, [kind, bg, label]] of Object.entries(files)) {
  writeFileSync(join(out, `${name}.svg`), svg(kind, bg, label));
}
console.log(`Generated ${Object.keys(files).length} demo images`);
