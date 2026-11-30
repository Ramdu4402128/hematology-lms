// Builds the single-file Thrombocyte game from games/ sources into public/games/.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const stages = [1, 2, 3, 4, 5, 6].map((n) => read(`games/stages/stage${n}.js`)).join('\n');

// stage artwork is inlined, so the game stays a single file that works offline
const artDir = join(root, 'games/art');
const art = {};
if (existsSync(artDir)) {
  for (const f of readdirSync(artDir).filter((n) => /\.(webp|png|jpg|jpeg)$/i.test(n))) {
    const ext = f.split('.').pop().toLowerCase();
    const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    art[f.replace(/\.[^.]+$/, '')] = `data:${mime};base64,${readFileSync(join(artDir, f)).toString('base64')}`;
  }
}
// น้องเกล็ดน้อย poses, with each pose's body box so the engine can size them alike
const spriteDir = join(root, 'games/sprites');
const sprites = {};
if (existsSync(join(spriteDir, 'meta.json'))) {
  const meta = JSON.parse(readFileSync(join(spriteDir, 'meta.json'), 'utf8'));
  for (const [name, m] of Object.entries(meta)) {
    const file = join(spriteDir, `${name}.webp`);
    if (!existsSync(file)) continue;
    sprites[name] = { ...m, src: `data:image/webp;base64,${readFileSync(file).toString('base64')}` };
  }
}
const artJs = `window.ART = ${JSON.stringify(art)};\nwindow.SPRITES = ${JSON.stringify(sprites)};`;
const html = read('games/template.html')
  .replace('{{STYLE}}', () => read('games/shared/style.css').trim())
  .replace('{{DEFS}}', () => read('games/shared/defs.html').trim())
  .replace('{{PLUGKIT}}', () => artJs + '\n' + read('games/shared/plugkit.js').trim())
  .replace('{{ENGINE}}', () => read('games/shared/engine.js').trim())
  .replace('{{STAGES}}', () => stages.trim());

mkdirSync(join(root, 'public/games'), { recursive: true });
writeFileSync(join(root, 'public/games/thrombocyte.html'), html);
console.log('built public/games/thrombocyte.html', (html.length / 1024).toFixed(1) + ' KB');

// isometric 3D prototype: stage 1 only, same rules and engine
const html3d = read('games/template-3d.html')
  .replace('{{STYLE}}', () => read('games/shared/style.css').trim())
  .replace('{{STYLE3D}}', () => read('games/shared/style3d.css').trim())
  .replace('{{DEFS}}', () => read('games/shared/defs.html').trim())
  .replace('{{PLUGKIT}}', () => `window.SPRITES = ${JSON.stringify(sprites)};` + '\n' + read('games/shared/plugkit.js').trim())
  .replace('{{ENGINE}}', () => read('games/shared/engine.js').trim())
  .replace('{{RENDER3D}}', () => read('games/shared/render3d.js').trim())
  .replace('{{STAGE}}', () => read('games/stages/stage1.js').trim());
writeFileSync(join(root, 'public/games/thrombocyte-3d.html'), html3d);
console.log('built public/games/thrombocyte-3d.html', (html3d.length / 1024).toFixed(1) + ' KB');
