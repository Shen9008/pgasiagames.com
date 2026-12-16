import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const strip = fs.readFileSync(path.join(root, 'partials/article-trust-strip.html'), 'utf8').trim();
const marker = '<div class="article-prose blog-prose">';
const injection = `${marker}\n            ${strip}`;

function walk(dir, n = 0) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) n = walk(full, n);
    else if (entry.name === 'index.html') {
      let html = fs.readFileSync(full, 'utf8');
      if (!html.includes('data-blog-slug=')) continue;
      if (html.includes('article-trust-strip')) continue;
      if (!html.includes(marker)) continue;
      fs.writeFileSync(full, html.replace(marker, injection), 'utf8');
      n++;
    }
  }
  return n;
}

console.log('trust strips added:', walk(path.join(root, 'blog')));