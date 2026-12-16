import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'blog');
const oldBlock =
  '            <h3 class="blog-sidebar__heading">Explore the site</h3>\r\n' +
  '            <p class="blog-sidebar-cta__text">Slots, live casino, sports, and bonuses on pgasiagames.com.</p>\r\n' +
  '            <a href="/bonus/" class="btn btn--gold">View bonuses</a>';
const newBlock =
  '            <h3 class="blog-sidebar__heading">Explore the site</h3>\r\n' +
  '            <ul class="blog-sidebar-links">\r\n' +
  '              <li><a href="/slots/">Slots lobby</a></li>\r\n' +
  '              <li><a href="/live-casino/">Live casino</a></li>\r\n' +
  '              <li><a href="/sports-betting/">Sportsbook</a></li>\r\n' +
  '              <li><a href="/payments/">Payments</a></li>\r\n' +
  '              <li><a href="/bonus/">Promotions</a></li>\r\n' +
  '              <li><a href="/about-us/">About PGAsia</a></li>\r\n' +
  '              <li><a href="/editorial-policy/">Editorial Policy</a></li>\r\n' +
  '              <li><a href="/responsible-gambling/">Responsible Gambling</a></li>\r\n' +
  '            </ul>\r\n' +
  '            <a href="/bonus/" class="btn btn--gold">View bonuses</a>';

function walk(dir, n = 0) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) n = walk(full, n);
    else if (entry.name === 'index.html') {
      let html = fs.readFileSync(full, 'utf8');
      if (html.includes(oldBlock)) {
        fs.writeFileSync(full, html.split(oldBlock).join(newBlock), 'utf8');
        n++;
      }
    }
  }
  return n;
}

console.log('sidebar patches:', walk(root));