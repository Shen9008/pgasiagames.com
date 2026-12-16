#!/usr/bin/env node
/**
 * Embed crawler-visible internal linking + E-E-A-T blocks across blog posts and core pages.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const compactGuides = fs.readFileSync(path.join(root, 'partials/blog-guides-compact.html'), 'utf8').trim();
const hubGuides = fs.readFileSync(path.join(root, 'partials/blog-guides-hub.html'), 'utf8').trim();
const eeatSources = fs.readFileSync(path.join(root, 'partials/eeat-sources.html'), 'utf8').trim();
const relatedLinks = fs.readFileSync(path.join(root, 'partials/related-links.html'), 'utf8').trim();

const blogHubSection = `
    <section class="container section section--tight blog-article-hubs" aria-label="Explore PGAsia guides and policies">
      <div id="partial-blog-guides-compact">
${compactGuides}
      </div>
      <div id="partial-eeat-sources">
${eeatSources}
      </div>
      <div id="partial-related-links">
${relatedLinks}
      </div>
    </section>`;

const pageHubSection = `
                <section class="section section--tight" aria-label="Site resources and policies">
                    <div id="partial-eeat-sources">
${eeatSources}
                    </div>
                    <div id="partial-related-links">
${relatedLinks}
                    </div>
                </section>`;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '_site', 'dist'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/index\.html$/i.test(entry.name)) out.push(full);
  }
  return out;
}

function inferBlogTopic(slug) {
  if (/slot|rtp|megaways|jackpot|mahjong|bandito|neko|pokies|reels|volatil|wild-|pg-soft|fish-shoot|candy|slot-|spin/.test(slug)) {
    return 'slots';
  }
  if (/live|baccarat|roulette|dragon-tiger|teen|andar|crash-game|dealer/.test(slug)) {
    return 'live-casino';
  }
  if (/betting|football|world-cup|sports|esports|nba|handicap|parlay|soccero|nrl|cricket|underrated-national/.test(slug)) {
    return 'sports-betting';
  }
  return '';
}

function injectBlogHubs(html) {
  if (html.includes('blog-article-hubs')) return html;
  if (!html.includes('data-blog-slug=')) return html;
  const marker = /(\s*<\/article>)\s*\n\s*<\/main>/;
  if (!marker.test(html)) return html;
  let next = html.replace(marker, `$1\n${blogHubSection}\n  </main>`);
  const slugMatch = next.match(/data-blog-slug="([^"]+)"/);
  if (slugMatch && !/data-blog-topic=/.test(next)) {
    const topic = inferBlogTopic(slugMatch[1]);
    if (topic) {
      next = next.replace(/<body([^>]*data-page="blog")/, `<body$1 data-blog-topic="${topic}"`);
    }
  }
  return next;
}

function injectEeatBeforeRelated(html) {
  if (html.includes('id="partial-eeat-sources"')) return html;
  if (!html.includes('id="partial-related-links"')) return html;
  return html.replace(
    /<div id="partial-related-links"><\/div>/g,
    `<div id="partial-eeat-sources"></div>\n                    <div id="partial-related-links"></div>`
  );
}

function injectPageHubs(html) {
  if (html.includes('id="partial-eeat-sources"')) return html;
  const footerMarker = /<div id="partial-footer">/;
  if (!footerMarker.test(html)) return html;
  return html.replace(footerMarker, `${pageHubSection}\n    <div id="partial-footer">`);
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

function embedPlaceholder(html, id, innerHtml) {
  if (!html.includes(`id="${id}"`)) return html;
  if (html.includes(`id="${id}">\n<`) || html.includes(`id="${id}">\r\n<`)) return html;
  const empty = `<div id="${id}"></div>`;
  if (html.includes(empty)) {
    return html.replace(empty, `<div id="${id}">\n${innerHtml}\n</div>`);
  }
  return replacePartialBlock(html, id, innerHtml);
}

function embedCrawlerHubs(html) {
  let next = html;
  next = embedPlaceholder(next, 'partial-blog-guides', hubGuides);
  next = embedPlaceholder(next, 'partial-eeat-sources', eeatSources);
  next = embedPlaceholder(next, 'partial-related-links', relatedLinks);
  return next;
}

const corePages = [
  'privacy-policy/index.html',
  'editorial-policy/index.html',
  'payments/index.html',
  'blog/index.html',
  'sitemap/index.html',
];

let updated = 0;

for (const file of walk(path.join(root, 'blog'))) {
  let html = fs.readFileSync(file, 'utf8');
  const original = html;
  html = injectBlogHubs(html);
  if (html !== original) {
    fs.writeFileSync(file, html, 'utf8');
    updated++;
    console.log('blog', path.relative(root, file));
  }
}

for (const rel of corePages) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, 'utf8');
  const original = html;
  html = injectPageHubs(html);
  if (html !== original) {
    fs.writeFileSync(file, html, 'utf8');
    updated++;
    console.log('page', rel);
  }
}

const indexPath = path.join(root, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');
if (!indexHtml.includes('partial-eeat-sources')) {
  indexHtml = indexHtml.replace(
    /<div id="partial-blog-guides"><\/div>/,
    `<div id="partial-blog-guides"></div>\n                <div id="partial-eeat-sources"></div>\n                <div id="partial-related-links"></div>`
  );
  fs.writeFileSync(indexPath, indexHtml, 'utf8');
  updated++;
  console.log('page index.html');
}

for (const file of walk(root)) {
  if (!file.includes(`${path.sep}blog${path.sep}`) && file !== indexPath) {
    if (!file.endsWith(`${path.sep}index.html`)) continue;
  } else if (file.includes(`${path.sep}blog${path.sep}`)) {
    continue;
  }
  if (file === indexPath) continue;
  let html = fs.readFileSync(file, 'utf8');
  const original = html;
  html = injectEeatBeforeRelated(html);
  if (html !== original) {
    fs.writeFileSync(file, html, 'utf8');
    updated++;
    console.log('eeat+related', path.relative(root, file));
  }
}

const hubTargets = [
  'index.html',
  'slots/index.html',
  'live-casino/index.html',
  'sports-betting/index.html',
  'bonus/index.html',
  'about-us/index.html',
  'help-center/index.html',
  'responsible-gambling/index.html',
  'terms-conditions/index.html',
];

for (const rel of hubTargets) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, 'utf8');
  const embedded = embedCrawlerHubs(html);
  if (embedded !== html) {
    fs.writeFileSync(file, embedded, 'utf8');
    updated++;
    console.log('embed hubs', rel);
  }
}

console.log(`Internal linking blocks added/updated on ${updated} file(s)`);