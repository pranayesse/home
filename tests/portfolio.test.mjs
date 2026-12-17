import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const widget = main.slice(main.indexOf('const ua = navigator.userAgent;', main.indexOf('Recon Visitor Widget')),
  main.lastIndexOf('const ctrl = new AbortController()'));

function visit(preferences = {}) {
  const rows = [], listeners = {}, storage = new Map();
  let time = 0;
  const document = {
    referrer: 'https://www.linkedin.com/in/example?secret',
    hidden: false,
    getElementById: id => id === 'activity' && {
      id, getBoundingClientRect: () => ({ top: 0, bottom: 400, height: 400 })
    },
    addEventListener(type, fn) { (listeners[type] ??= []).push(fn); }
  };
  runInNewContext(widget + '\nlogRecon({city:"Test"}); logRecon({});', {
    document, window: document, innerHeight: 800, URL,
    location: new URL('https://example.org/?secret#fragment'),
    navigator: { userAgent: 'Android Mobile', ...preferences },
    performance: { now: () => time },
    sessionStorage: { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) },
    fetch: async (_, opts) => rows.push(JSON.parse(opts.body))
  });
  return { rows, document, fire(type, ms, event) {
    time = ms;
    for (const fn of listeners[type] || []) fn(event);
  }};
}

test('one session row and a separate coarse page view', () => {
  const { rows } = visit({ webdriver: true });
  assert.deepEqual(rows.map(r => r.event), ['portfolio_view', 'recon']);
  assert.equal(rows[0].traffic_hint, 'possible_automation');
  assert.equal(rows[0].device, 'mobile');
  assert.equal(rows[0].source, 'linkedin');
  assert.equal(rows[1].city, 'Test');
  assert.equal(rows[1].referrer, 'https://www.linkedin.com');
  assert.ok(!JSON.stringify(rows).includes('secret'));
});

test('exclude idle and hidden time and flush each count once', () => {
  const { rows, document, fire } = visit();
  fire('scroll', 40000);
  for (const href of ['https://github.com/', 'https://example.org/blog.html', 'https://example.org/cv.pdf']) {
    const link = Object.assign(new URL(href), { hasAttribute: () => false });
    fire('click', 41000, { target: { closest: s => s === 'a[href]' && link } });
  }
  document.hidden = true;
  fire('visibilitychange', 42000);
  fire('pagehide', 42000);
  document.hidden = false;
  fire('visibilitychange', 90000);
  fire('pagehide', 91000);
  assert.equal(rows.length, 4);
  const { ts, ...first } = rows[2];
  assert.deepEqual(first, { event: 'portfolio_engagement', active_ms: 32000,
    view_activity: 1, click_github: 1, click_resume: 1 });
  assert.equal(rows[3].active_ms, 1000);
  assert.equal(rows[3].view_activity, undefined);
});

test('privacy signals suppress all Sheet writes', () => {
  assert.deepEqual(visit({ globalPrivacyControl: true }).rows, []);
  assert.deepEqual(visit({ doNotTrack: '1' }).rows, []);
});
