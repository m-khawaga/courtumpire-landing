// Run after drill-frames.cjs. Leave detail and print artwork untouched.
const sharp = require('sharp');
const fs = require('node:fs');
(async () => {
  const { illustrations } = await import('../practice/illustrations.mjs');
  fs.mkdirSync('assets/drills/posters', { recursive: true });
  for (const id of illustrations.keys()) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) continue;
    const name = id + '-preview.webp';
    await sharp('assets/drills/' + name)
      .resize(320)
      .webp({ quality: 82 })
      .toFile('assets/drills/posters/' + name);
  }
})();
