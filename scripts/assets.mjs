import sharp from 'sharp';
import fs from 'node:fs/promises';
const source = await fs.readFile('mobile/assets/mark.svg');
const mark = await sharp(source).resize(1024,1024).png().toBuffer();
await fs.writeFile('mobile/assets/mark.png',mark);
await sharp({create:{width:1024,height:1024,channels:4,background:'#0E0F11'}}).composite([{input:mark}]).png().toFile('mobile/assets/icon.png');
console.log('launcher and splash assets rendered from approved mark');
