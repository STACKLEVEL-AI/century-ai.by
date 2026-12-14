import { readFile, writeFile } from "node:fs/promises";

const brand = new URL("../public/brand/", import.meta.url);

// Keep the supplied PNG masters untouched. These self-contained SVG wrappers
// display their original lettering without the avatar's square background.
// The old 221 × 58 frame is retained for existing header/footer/product layouts.
const variants = [
  { source: "century-avatar-black.png", output: "century-logo-white.svg", ink: "#FFFFFF", backgroundGreen: 35, foregroundGreen: 255 },
  { source: "century-avatar-white.png", output: "century-logo.svg", ink: "#4C4F53", backgroundGreen: 248, foregroundGreen: 79 },
];

for (const variant of variants) {
  const png = (await readFile(new URL(variant.source, brand))).toString("base64");
  const channelScale = 255 / (variant.foregroundGreen - variant.backgroundGreen);
  const channelOffset = -variant.backgroundGreen / (variant.foregroundGreen - variant.backgroundGreen);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="221" height="58" viewBox="0 0 1824 480" fill="none">
  <defs>
    <filter id="artwork-alpha" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 ${channelScale} 0 0 ${channelOffset}"/>
    </filter>
    <mask id="wordmark" x="0" y="0" width="1824" height="480" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style="mask-type:alpha">
      <image x="-112" y="-784" width="2048" height="2048" href="data:image/png;base64,${png}" filter="url(#artwork-alpha)"/>
    </mask>
  </defs>
  <path fill="${variant.ink}" d="M0 0h1824v480H0z" mask="url(#wordmark)"/>
</svg>
`;
  await writeFile(new URL(variant.output, brand), svg);
  console.log(`Created public/brand/${variant.output}`);
}

// The supplied monogram is three rounded vertical bars, in a 4:5 lockup.
const bars = '<rect width="2" height="5" rx="0.125"/><rect x="6" width="2" height="5" rx="0.125"/><rect x="3" y="5" width="2" height="5" rx="0.125"/>';
for (const [file, fill] of [["century-symbol.svg", "#4C4F53"], ["century-symbol-white.svg", "#FFFFFF"]]) {
  await writeFile(new URL(file, brand), `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="100" viewBox="0 0 8 10" fill="${fill}">${bars}</svg>\n`);
}

await writeFile(new URL("../src/app/icon.svg", import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="13" fill="#1F2328"/><g transform="translate(16 12) scale(4)" fill="#FFFFFF">${bars}</g></svg>\n`);
console.log("Created Century monogram variants and app icon");
