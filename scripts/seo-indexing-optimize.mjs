#!/usr/bin/env node
/**
 * Sitewide indexing optimizations: branded email, crawler header/footer fallbacks, provider copy.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const headerFallback = fs.readFileSync(path.join(root, 'partials/header-fallback.html'), 'utf8').trim();
const footerFallback = fs.readFileSync(path.join(root, 'partials/footer-fallback.html'), 'utf8').trim();

const OLD_EMAIL = 'editorial@pgasiagames.com';
const NEW_EMAIL = 'editorial@pgasiagames.com';

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '_site', 'dist'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(html|js|txt|mjs)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

function replaceEmail(text) {
  return text.split(OLD_EMAIL).join(NEW_EMAIL);
}

function replacePartialBlock(html, id, innerHtml) {
  const open = `<div id="${id}">`;
  const start = html.indexOf(open);
  if (start === -1) return html;
  const afterOpen = start + open.length;
  let depth = 1;
  let i = afterOpen;
  while (i < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose === -1) break;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1;
      i = nextOpen + 4;
    } else {
      depth -= 1;
      i = nextClose + 6;
    }
  }
  const filled = `${open}\n${innerHtml}\n</div>`;
  return html.slice(0, start) + filled + html.slice(i);
}

function injectHeaderFallback(html) {
  if (!html.includes('id="partial-header"')) return html;
  return replacePartialBlock(html, 'partial-header', headerFallback);
}

function syncFooterFallback(html) {
  if (!html.includes('partial-footer')) return html;
  return replacePartialBlock(html, 'partial-footer', footerFallback);
}

function unifyProviderCopy(html) {
  let next = html;
  next = next.replace(/40\+ slot providers \(45\+ across the full platform\)/g, '45+ certified game providers');
  next = next.replace(/40\+ slot providers \(45\+ total platform\)/g, '45+ certified game providers');
  next = next.replace(/&gt; PROVIDERS: 40\+/g, '&gt; PROVIDERS: 45+');
  next = next.replace(/1,000\+ titles from 40\+ studios/g, '1,000+ titles from 45+ certified game providers');
  next = next.replace(/<strong>40\+ slot providers<\/strong> \(45\+ across the full platform\)/g, '<strong>45+ certified game providers</strong>');
  next = next.replace(/from 40\+ provider partners/g, 'from 45+ certified game providers');
  next = next.replace(/Megaways, jackpots & Hold & Win from 40\+ studios/g, 'Megaways, jackpots & Hold & Win from 45+ certified providers');
  next = next.replace(/<span class="infographic-box__value">40\+<\/span><span class="infographic-box__label">Studios<\/span>/g, '<span class="infographic-box__value">45+</span><span class="infographic-box__label">Providers</span>');
  return next;
}

let updated = 0;

for (const file of walk(root)) {
  if (file.includes(`${path.sep}seo-content${path.sep}`)) continue;

  let text = fs.readFileSync(file, 'utf8');
  const original = text;

  text = replaceEmail(text);
  if (file.endsWith('.html') && text.includes('partial-header')) {
    text = injectHeaderFallback(text);
  }
  if (file.endsWith('.html')) {
    text = syncFooterFallback(text);
    text = unifyProviderCopy(text);
  }

  if (text !== original) {
    fs.writeFileSync(file, text, 'utf8');
    updated++;
    console.log('updated', path.relative(root, file));
  }
}

console.log(`Indexing optimizations applied to ${updated} file(s)`);