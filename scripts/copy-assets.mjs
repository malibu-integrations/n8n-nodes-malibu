import fs from 'node:fs';
import path from 'node:path';

const pairs = [
  ['nodes/Malibu/malibu.png', 'dist/nodes/Malibu/malibu.png'],
  ['nodes/Malibu/malibu.dark.png', 'dist/nodes/Malibu/malibu.dark.png'],
  ['nodes/MalibuChatModel/malibu.png', 'dist/nodes/MalibuChatModel/malibu.png'],
  ['nodes/MalibuChatModel/malibu.dark.png', 'dist/nodes/MalibuChatModel/malibu.dark.png'],
];

for (const [src, dst] of pairs) {
  const dstDir = path.dirname(dst);
  fs.mkdirSync(dstDir, { recursive: true });
  fs.copyFileSync(src, dst);
}
