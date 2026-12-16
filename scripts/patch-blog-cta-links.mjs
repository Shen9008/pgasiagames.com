import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'blog');
const oldLine =
  'for slots, live tables, sports, and promos—and keep play within limits you set.</p>';
const newLine =
  'for slots, live tables, sports, and promos—and keep play within limits you set. This is an affiliate link; see our <a href="/editorial-policy/">Editorial Policy</a> and hub pages for <a href="/slots/">slots</a>, <a href="/payments/">payments</a>, and <a href="/responsible-gambling/">safer play</a>.</p>';

function walk(dir, n = 0) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) n = walk(full, n);
    else if (entry.name === 'index.html') {
      let html = fs.readFileSync(full, 'utf8');
      if (html.includes(oldLine) && !html.includes('This is an affiliate link; see our')) {
        fs.writeFileSync(full, html.split(oldLine).join(newLine), 'utf8');
        n++;
      }
    }
  }
  return n;
}

console.log('blog CTA patches:', walk(root));