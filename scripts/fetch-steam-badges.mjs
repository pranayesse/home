#!/usr/bin/env node
/**
 * fetch-steam-badges.mjs
 * ======================
 * Reads the public Steam badges page and writes steam-badges.json, which the
 * site shows in the Trophies app and the Gaming panel.
 *
 * Run by .github/workflows/steam-badges-sync.yml on a schedule. New badges
 * appear on the site automatically after the next run. Safe to run locally:
 *   node scripts/fetch-steam-badges.mjs
 *
 * Config (optional):
 *   STEAM_PROFILE  Profile URL (default: https://steamcommunity.com/id/Pranayesse/)
 *
 * No API key needed: the badges page is public as long as the Steam profile
 * and game details are public. Steam has no official badge feed with names
 * and images, so this parses the HTML. On any failure the script logs and
 * exits 0 WITHOUT touching steam-badges.json, so the last good data stays.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'steam-badges.json');
const PROFILE = (process.env.STEAM_PROFILE || 'https://steamcommunity.com/id/Pranayesse/').replace(/\/?$/, '/');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const MAX_PAGES = 20;

const log = (...a) => console.log('[steam-badges]', ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
function text(html) {
  return (html || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e) => {
      if (ENT[e.toLowerCase()] != null) return ENT[e.toLowerCase()];
      if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
      return m;
    })
    .replace(/\s+/g, ' ')
    .trim();
}
const first = (re, s) => { const m = re.exec(s); return m ? m[1] : ''; };

/** Parse "Unlocked Mar 3, 2020 @ 4:12pm" / "Unlocked 3 Mar @ 4:12pm" into ISO (date only). */
export function parseUnlocked(s, now = new Date()) {
  const m = /Unlocked\s+(.+?)(?:\s*@|$)/i.exec(s || '');
  if (!m) return null;
  let d = m[1].replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
  if (!/\d{4}/.test(d)) d += ' ' + now.getUTCFullYear();
  const t = Date.parse(d + ' UTC');
  return isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}

/** Parse one badges page. Exported for the self-test. */
export function parsePage(html) {
  // Steam puts other attributes (data-panel, role…) before class, so split on the class itself.
  const rows = html.split(/class="badge_row(?:\s[^"]*)?"/).slice(1);
  const badges = rows.map((row) => {
    const link = first(/class="badge_row_overlay"\s+href="([^"]+)"/, row) || first(/href="([^"]+\/(?:gamecards|badges)\/[^"]*)"/, row);
    const img = first(/class="badge_info_image"[\s\S]*?<img[^>]+src="([^"]+)"/, row);
    const name = text(first(/class="badge_info_title"[^>]*>([\s\S]*?)<\/div>/, row));
    const game = text(first(/class="badge_title"[^>]*>([\s\S]*?)(?:<span class="badge_view_details"|<\/div>)/, row));
    const desc = text(first(/class="badge_info_description"[^>]*>([\s\S]*?)<div class="badge_info_unlocked"/, row) ||
                      first(/class="badge_info_description"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/, row));
    const unlockedRaw = text(first(/class="badge_info_unlocked"[^>]*>([\s\S]*?)<\/div>/, row));
    const level = +(first(/Level\s+(\d+)/i, desc) || 0) || null;
    const xp = +(first(/([\d,]+)\s*XP/i, desc).replace(/,/g, '') || 0) || null;
    const appid = first(/\/gamecards\/(\d+)/, link) || null;
    const foil = /border=1|foil/i.test(link) || /foil/i.test(name);
    return {
      name: name || game || 'Steam badge',
      game: game && game !== name ? game : null,
      image: img || null,
      level, xp, foil,
      appid,
      unlocked: parseUnlocked(unlockedRaw),
      link: link || null
    };
  }).filter((b) => b.image && b.unlocked);   // only earned badges (in-progress rows have no unlock date)

  const steamLevel = +(first(/class="friendPlayerLevelNum"[^>]*>\s*(\d+)/, html) || first(/profile_xp_block_level[\s\S]*?(\d+)/, html) || 0) || null;
  const totalXp = +(first(/profile_xp_block_xp[^>]*>[\s\S]*?([\d,]+)\s*XP/i, html).replace(/,/g, '') || 0) || null;
  return { badges, steamLevel, totalXp };
}

async function get(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'Steam_Language=english' }, signal: ctrl.signal });
    return { ok: r.ok, status: r.status, text: await r.text() };
  } finally { clearTimeout(t); }
}

async function main() {
  const all = [];
  const seen = new Set();
  let level = null, totalXp = null;
  for (let p = 1; p <= MAX_PAGES; p++) {
    const url = PROFILE + 'badges/?sort=a&p=' + p + '&l=english';
    let res;
    try { res = await get(url); } catch (e) { log('fetch failed:', e.message); return; }
    if (!res.ok) { log('HTTP', res.status, 'on', url); if (p === 1) return; break; }
    if (/profile is private|This profile is private/i.test(res.text)) { log('profile is private; leaving data unchanged'); return; }
    const page = parsePage(res.text);
    if (p === 1) {
      const count = (re) => (res.text.match(re) || []).length;
      log('page 1: HTTP', res.status, 'bytes', res.text.length, 'title:', text(first(/<title>([\s\S]*?)<\/title>/i, res.text)).slice(0, 80));
      log('markers: badge_row', count(/badge_row/g), 'badge_info_image', count(/badge_info_image/g),
          'badge_info_title', count(/badge_info_title/g), 'badge_info_unlocked', count(/badge_info_unlocked/g),
          'private', count(/profile_private_info|private_profile/g), 'parsed', page.badges.length);
      const d = res.text.indexOf('badge_info_description');
      if (d >= 0) log('desc snippet:', res.text.slice(d - 20, d + 500).replace(/\s+/g, ' '));
      const t = res.text.indexOf('class="badge_title"');
      if (t >= 0) log('title snippet:', res.text.slice(t, t + 300).replace(/\s+/g, ' '));
      const x = res.text.search(/profile_xp_block|badges_sheet_xp|XP<\/span>/);
      if (x >= 0) log('xp snippet:', res.text.slice(x - 100, x + 500).replace(/\s+/g, ' '));
      const i = res.text.indexOf('badge_row');
      if (i >= 0) log('snippet:', res.text.slice(Math.max(0, i - 40), i + 600).replace(/\s+/g, ' '));
      else log('head snippet:', res.text.slice(0, 400).replace(/\s+/g, ' '));
    }
    if (p === 1) { level = page.steamLevel; totalXp = page.totalXp; }
    const fresh = page.badges.filter((b) => { const k = b.name + '|' + (b.appid || '') + '|' + b.foil; if (seen.has(k)) return false; seen.add(k); return true; });
    if (!fresh.length) break;
    all.push(...fresh);
    await sleep(1500);
  }
  if (!all.length) { log('no badges parsed; leaving data unchanged (page layout may have changed)'); return; }

  all.sort((a, b) => (b.unlocked || '').localeCompare(a.unlocked || ''));
  const data = { profile: PROFILE, badgesUrl: PROFILE + 'badges/', steamLevel: level, totalXp, count: all.length, updated: new Date().toISOString(), badges: all };

  let prev = null;
  try { prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { /* first run */ }
  const strip = (d) => d && JSON.stringify({ ...d, updated: null });
  if (prev && strip(prev) === strip(data)) { log('no changes (' + all.length + ' badges)'); return; }
  fs.writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
  log('wrote', all.length, 'badges, level', level);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((e) => { log('unexpected error:', e.message); process.exit(0); });
}
