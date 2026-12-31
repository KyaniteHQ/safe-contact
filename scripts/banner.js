// Draws the README banner in .github/: wide and phone, light and dark.
// Run it after changing plates.js or how decoys are made: npm run build && node scripts/banner.js
import { writeFileSync } from "node:fs";
import { banner, phoneBanner } from "./plates.js";

const EMAIL = "sara@example.com";

for (const theme of ["light", "dark"]) {
  writeFileSync(`.github/banner-${theme}.svg`, banner(EMAIL, theme === "dark"));
  writeFileSync(`.github/banner-phone-${theme}.svg`, phoneBanner(EMAIL, theme === "dark"));
}
console.log("4 banners written to .github/");
