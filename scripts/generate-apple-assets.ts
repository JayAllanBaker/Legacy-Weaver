import sharp from "sharp";
import fs from "fs";
import path from "path";

const ICON_SIZES = [20, 29, 40, 60, 76, 83, 120, 152, 167, 180, 1024];
const SPLASH_SIZES = [
  { name: "iphone-se", width: 640, height: 1136 },
  { name: "iphone-14", width: 1170, height: 2532 },
  { name: "iphone-pro-max", width: 1290, height: 2796 },
  { name: "ipad", width: 2048, height: 2732 },
];

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" fill="none">
  <rect width="1024" height="1024" rx="192" fill="#FAF8F5"/>
  <rect x="200" y="120" width="420" height="784" rx="32" fill="#8B4513" opacity="0.9"/>
  <rect x="264" y="120" width="420" height="784" rx="32" fill="#FFF8F0" stroke="#D4A574" stroke-width="8"/>
  <line x1="360" y1="280" x2="600" y2="280" stroke="#8B4513" stroke-width="20" stroke-linecap="round" opacity="0.6"/>
  <line x1="360" y1="376" x2="580" y2="376" stroke="#8B4513" stroke-width="20" stroke-linecap="round" opacity="0.4"/>
  <line x1="360" y1="472" x2="600" y2="472" stroke="#8B4513" stroke-width="20" stroke-linecap="round" opacity="0.4"/>
  <line x1="360" y1="568" x2="540" y2="568" stroke="#8B4513" stroke-width="20" stroke-linecap="round" opacity="0.4"/>
  <circle cx="740" cy="700" r="180" fill="#6B8E63" stroke="#FAF8F5" stroke-width="24"/>
  <path d="M676 700C676 656 708 620 740 620C772 620 804 656 804 700" stroke="white" stroke-width="20" stroke-linecap="round" fill="none"/>
  <circle cx="740" cy="732" r="20" fill="white"/>
  <path d="M740 756V796" stroke="white" stroke-width="20" stroke-linecap="round"/>
</svg>`;

const SPLASH_SVG = (w: number, h: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none">
  <rect width="${w}" height="${h}" fill="#FAF8F5"/>
  <text x="${w / 2}" y="${h / 2 - 40}" text-anchor="middle" font-family="serif" font-size="${Math.round(w * 0.06)}" font-weight="bold" fill="#8B4513">Legacy</text>
  <text x="${w / 2}" y="${h / 2 + 30}" text-anchor="middle" font-family="sans-serif" font-size="${Math.round(w * 0.025)}" fill="#6B8E63">Your Life Story</text>
</svg>`;

async function main() {
  const iconDir = path.join(process.cwd(), "mobile", "assets", "icons");
  const splashDir = path.join(process.cwd(), "mobile", "assets", "splash");
  const webDir = path.join(process.cwd(), "client", "public");

  fs.mkdirSync(iconDir, { recursive: true });
  fs.mkdirSync(splashDir, { recursive: true });

  console.log("Generating app icons...");
  const iconBuffer = Buffer.from(ICON_SVG);
  for (const size of ICON_SIZES) {
    const outPath = path.join(iconDir, `icon-${size}x${size}.png`);
    await sharp(iconBuffer).resize(size, size).png().toFile(outPath);
    console.log(`  ${outPath}`);
  }

  const appleTouchPath = path.join(webDir, "apple-touch-icon.png");
  await sharp(iconBuffer).resize(180, 180).png().toFile(appleTouchPath);
  console.log(`  ${appleTouchPath}`);

  console.log("\nGenerating splash screens...");
  for (const splash of SPLASH_SIZES) {
    const svg = Buffer.from(SPLASH_SVG(splash.width, splash.height));
    const outPath = path.join(splashDir, `splash-${splash.name}.png`);
    await sharp(svg).resize(splash.width, splash.height).png().toFile(outPath);
    console.log(`  ${outPath}`);
  }

  console.log("\nDone! All assets generated.");
}

main().catch(console.error);
