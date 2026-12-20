// One-time Worker build assets, never a per-article deployment.
import fs from 'node:fs';
import {manifestFor} from './weekly-integrity.mjs';
import {weeklyPublicAssets} from './weekly-public-assets.mjs';

const content=weeklyPublicAssets();
const manifest=manifestFor(content);
const moduleText = Object.entries(content)
  .map(([name,value])=>'export const '+name+'='+JSON.stringify(value)+';\n').join('');
fs.writeFileSync('backend/src/public-assets.generated.mjs','// Generated public allowlist only.\n'+moduleText);
fs.mkdirSync('output/weekly-review',{recursive:true});
fs.writeFileSync('output/weekly-review/manifest.json', JSON.stringify(manifest,null,2)+'\n');
console.log('Public assets and local review manifest generated. Nothing deployed.');
