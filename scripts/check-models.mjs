/**
 * Audits public/models/ for size optimization opportunities and missing iOS .usdz files.
 * Run with: npm run models:check
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { productItems } from '../shared/products.js';

const MODELS_DIR = path.resolve(process.cwd(), 'public', 'models');

async function main() {
  const entries = await fs.readdir(MODELS_DIR);
  let totalBytes = 0;

  console.log('\n=== 3D Model Asset Audit ===\n');
  for (const name of entries.sort()) {
    const stat = await fs.stat(path.join(MODELS_DIR, name));
    totalBytes += stat.size;
    const mb = (stat.size / (1024 * 1024)).toFixed(2);
    const flag = stat.size > 5 * 1024 * 1024 ? ' [>5 MB - consider compressing]' : '';
    console.log(`  ${name.padEnd(24)} ${mb.padStart(6)} MB${flag}`);
  }
  console.log(`\nTotal: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB across ${entries.length} files.`);

  const missingUsdz = productItems.filter((item) => !item.iOSSrc);
  if (missingUsdz.length > 0) {
    console.log('\nMissing iOS .usdz assets:');
    missingUsdz.forEach((item) => {
      console.log(`  - ${item.name} (${item.modelSrc})`);
    });
    console.log('\nConvert on macOS with Reality Converter or usd_from_gltf:');
    console.log('  usd_from_gltf public/models/chair.glb public/models/chair.usdz');
    console.log('  usd_from_gltf public/models/night_stand_lamp.glb public/models/night_stand_lamp.usdz');
  }

  console.log('\nOptional Meshopt/WebP compression (requires @gltf-transform/cli):');
  console.log('  npx @gltf-transform/cli optimize public/models/pot.glb public/models/pot.glb --texture-compress webp\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
