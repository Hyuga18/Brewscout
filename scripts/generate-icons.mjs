// Exports the PNG icons from public/icon.svg. Run after editing it: node scripts/generate-icons.mjs
import sharp from "sharp";

for (const [name, size] of [["icon-512", 512], ["icon-192", 192], ["apple-touch-icon", 180]]) {
  await sharp("public/icon.svg").resize(size, size).png().toFile(`public/${name}.png`);
  console.log(`Wrote public/${name}.png`);
}
