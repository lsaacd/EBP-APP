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
});
