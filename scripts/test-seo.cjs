'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');

const PUBLIC_PAGES = [
  'index.html',
  'app/index.html',
  'churches/index.html',
  'support.html',
  'identidad.html',
  'feedback.html',
  'privacy.html',
  'terms.html',
  'catalogo/index.html',
  'hymn/186/index.html',
  'hymn/1/index.html',
  'hymn/E1/index.html',
];

test('All public SEO pages have description, canonical, and valid JSON-LD structured data', () => {
  for (const rel of PUBLIC_PAGES) {
    const full = path.join(DOCS, rel);
    assert.ok(fs.existsSync(full), `Missing page: ${rel}`);
    const html = fs.readFileSync(full, 'utf8');
    assert.match(html, /<meta\s+name="description"\s+content="[^"]{20,}"/i, `Missing meta description in ${rel}`);
    assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/himnarioebp\.com\/[^"]*"/i, `Missing canonical in ${rel}`);

    const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    assert.ok(ldMatches.length >= 1, `Missing JSON-LD in ${rel}`);
    for (const m of ldMatches) {
      const parsed = JSON.parse(m[1]);
      assert.equal(parsed['@context'], 'https://schema.org', `Invalid @context in ${rel}`);
    }
  }
});

test('robots.txt, sitemap.xml, and crawlable /catalogo/ directory are complete and clean', () => {
  const robots = fs.readFileSync(path.join(DOCS, 'robots.txt'), 'utf8');
  assert.ok(robots.includes('Sitemap: https://himnarioebp.com/sitemap.xml'));
  assert.ok(robots.includes('Disallow: /login'));
  assert.ok(robots.includes('Disallow: /account'));
  assert.ok(robots.includes('Disallow: /README.md'));
  assert.ok(!robots.includes('Disallow: /mockups'), 'Must not block hero mockup images');

  const sitemap = fs.readFileSync(path.join(DOCS, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  const uniq = new Set(locs);
  assert.equal(locs.length, 770, `Expected 770 canonical URLs in sitemap.xml, got ${locs.length}`);
  assert.equal(uniq.size, 770, 'Duplicate URLs detected in sitemap.xml');
  for (const u of locs) {
    assert.ok(u.startsWith('https://himnarioebp.com/'), `Non-canonical origin in sitemap: ${u}`);
    assert.ok(!/\/(login|account|himno)(\/|\.html|$)/.test(u), `Forbidden URL in sitemap: ${u}`);
  }

  assert.ok(!fs.existsSync(path.join(DOCS, 'indice')), 'Must not create docs/indice/ directory (collides with /indice SPA route)');
  const idxHtml = fs.readFileSync(path.join(DOCS, 'catalogo', 'index.html'), 'utf8');
  const hymnLinks = [...idxHtml.matchAll(/href="\/hymn\/[^"]+\/"/g)];
  assert.equal(hymnLinks.length, 761, `Expected 761 canonical hymn links in /catalogo/, got ${hymnLinks.length}`);

  // Homepage defers heavy map scripts instead of eager render-blocking tags in <head>
  const homeHtml = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
  assert.ok(!homeHtml.includes('maplibre-gl.css'), 'Homepage should lazy-load MapLibre CSS only on fallback');
  assert.ok(!homeHtml.includes('mapkit.core.js'), 'Homepage should lazy-load MapKit JS via IntersectionObserver');
  assert.ok(homeHtml.includes('href="/catalogo/"'), 'Homepage footer should link to /catalogo/ for crawlability');
  assert.ok(homeHtml.includes('fetchpriority="high"'), 'Homepage LCP hero image must declare fetchpriority="high"');
  assert.ok(homeHtml.includes('home-480w.webp'), 'Homepage should serve responsive 480w WebP hero mockup');
  assert.ok(homeHtml.includes('media="print" onload="this.media=\'all\'"'), 'Secondary reader CSS should load non-blocking on homepage');

  // Accessibility & Agentic Browsing guards across public pages
  assert.ok(homeHtml.includes('id="quick-search" type="search" aria-label='), 'Navbar quick-search input must have aria-label');
  assert.ok(homeHtml.includes('id="cwb-drawer"') && homeHtml.includes('aria-hidden="true" inert'), 'Collapsed drawer must have inert');
  for (const rel of PUBLIC_PAGES) {
    const html = fs.readFileSync(path.join(DOCS, rel), 'utf8');
    const badDivAria = [...html.matchAll(/<div\b(?![^>]*\brole=)[^>]*\baria-label=/gi)];
    assert.equal(badDivAria.length, 0, `Prohibited aria-label on role-less <div> in ${rel}`);
  }

  // llms.txt, ARD manifest, full favicon suite & long-lived asset cache headers
  const llms = fs.readFileSync(path.join(DOCS, 'llms.txt'), 'utf8');
  assert.ok(llms.includes('# Himnario El Buen Pastor') && llms.includes('https://himnarioebp.com/catalogo/'));
  const ard = JSON.parse(fs.readFileSync(path.join(DOCS, '.well-known', 'ard.json'), 'utf8'));
  assert.ok(Array.isArray(ard.entries) && ard.entries.length >= 1, 'ARD manifest must contain entries[]');
  for (const e of ard.entries) {
    assert.match(e.identifier, /^urn:air:himnarioebp\.com:[a-z0-9-]+:[a-z0-9-]+$/);
    assert.ok(e.displayName && e.type && e.url && !e.inline && Array.isArray(e.representativeQueries) && e.representativeQueries.length >= 2);
  }
  assert.ok(homeHtml.includes('rel="ard" href="/.well-known/ard.json"'));
  for (const fav of ['favicon.ico', 'favicon.svg', 'favicon-48x48.png', 'favicon-96x96.png', 'favicon-192x192.png', 'favicon-512x512.png', 'apple-touch-icon.png', 'site.webmanifest']) {
    assert.ok(fs.existsSync(path.join(DOCS, fav)), `Missing favicon asset: docs/${fav}`);
  }
  assert.ok(homeHtml.includes('href="/favicon.svg"') && homeHtml.includes('href="/favicon-48x48.png"') && homeHtml.includes('href="/apple-touch-icon.png"') && homeHtml.includes('href="/site.webmanifest"'));
  // Ensure unified.css stays after non-blocking secondary CSS in <head> so cascade priority holds on /himnos
  assert.ok(homeHtml.indexOf('/css/catalog.css') < homeHtml.indexOf('/css/unified.css'), 'unified.css must appear after catalog/website CSS in index.html');
  // Official doctrinal church entity consistency across core SEO pages and llms.txt
  const OFFICIAL_ENTITY = 'Iglesia del Dios Vivo, Columna y Apoyo de la Verdad';
  for (const rel of ['index.html', 'identidad.html', 'churches/index.html', 'app/index.html', 'catalogo/index.html', 'hymn/186/index.html']) {
    const html = fs.readFileSync(path.join(DOCS, rel), 'utf8');
    assert.ok(html.includes(OFFICIAL_ENTITY), `Expected official entity name in ${rel}`);
    assert.ok(!html.includes('Iglesia de Dios Vivo'), `Outdated "Iglesia de Dios Vivo" spelling found in ${rel}`);
  }
  assert.ok(llms.includes(OFFICIAL_ENTITY) && !llms.includes('Iglesia de Dios Vivo'), 'llms.txt must use official entity name');
  const headers = fs.readFileSync(path.join(DOCS, '_headers'), 'utf8');
  assert.ok(headers.includes('/llms.txt') && headers.includes('/mockups/*') && headers.includes('max-age=31536000, immutable'));
});
