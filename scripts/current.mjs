// Credentials and complete provider responses never enter the Pages artifact.
import {steamActivity, exophaseStats} from './activity.mjs';
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const day = d => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(d);
const title = s => typeof s === 'string' && s.trim() ? s.trim().slice(0,160) : null;

export async function snapshot(env, request = fetch, now = new Date()) {
  // Never log response bodies, titles, usernames, URLs or credentials.
  function report(service, state) {
    if (env.GITHUB_ACTIONS === 'true') console.log('::notice::Feed ' + service + ' ' + state);
  }
  const data = {checked:now.toISOString()};
  async function read(url, options = {}) {
    const res = await request(url, {redirect:'error', ...options, signal:AbortSignal.timeout(12000)});
    if (!res.ok) throw Object.assign(Error('Unavailable'), {status:res.status});
    return res;
  }
  const sources = {
    github: async () => {
      const html = await (await read('https://github.com/users/pranayesse/contributions')).text();
      const hit = html.match(/([\d,]+)\s+contributions?\s+in the last year/i);
      return hit ? Number(hit[1].replaceAll(',','')) : null;
    },
    exophase: async () => exophaseStats(await (await read('https://www.exophase.com/user/pranaymokida/')).text()),
    steam: () => steamActivity(read,now,env.STEAM_WEB_API_KEY),
    book: async () => {
      if (!env.HARDCOVER_TOKEN) return report('Hardcover','missing token');
      const res = await read('https://api.hardcover.app/v1/graphql', {
        method:'POST',
        headers:{'Content-Type':'application/json',authorization:'Bearer '+env.HARDCOVER_TOKEN.replace(/^Bearer\s+/i,'')},
        body:JSON.stringify({query:'{ me { user_books(where: {status_id: {_eq: 2}, privacy_setting_id: {_eq: 1}}, order_by: {updated_at: desc}, limit: 1) { book { title } } } }'})
      });
      const result = await res.json();
      const books = result.data?.me?.[0]?.user_books;
      if (result.errors?.length || !Array.isArray(books)) return report('Hardcover','query rejected');
      report('Hardcover','connected');
      return title(books[0]?.book?.title);
    },
    movie: async () => {
      if (!env.TRAKT_CLIENT_ID) return report('Trakt','missing client ID');
      if (!env.TRAKT_USER) return report('Trakt','missing username');
      const res = await read('https://api.trakt.tv/users/'+encodeURIComponent(env.TRAKT_USER)+'/watching', {
        headers:{'trakt-api-version':'2','trakt-api-key':env.TRAKT_CLIENT_ID,'Content-Type':'application/json'}
      });
      report('Trakt','connected');
      if (res.status !== 204) return title((await res.json()).movie?.title);
    },
    walk: async () => {
      if (!env.WALK_GOAL_URL || new URL(env.WALK_GOAL_URL).protocol !== 'https:') return;
      const res = await read(env.WALK_GOAL_URL, {
        headers:env.WALK_GOAL_TOKEN ? {Authorization:'Bearer '+env.WALK_GOAL_TOKEN} : {}
      });
      const {date, reached} = await res.json();
      if (date === day(now) && typeof reached === 'boolean') return reached;
    }
  };
  await Promise.all(Object.entries(sources).map(async ([key, get]) => {
    try {
      const value = await get();
      if (key === 'steam') {
        Object.assign(data,value);
        report('Steam', value.steam ? 'playing' : value.lastGame?.at ? 'last played time' :
          value.lastGame ? 'last played date' : Object.keys(value).length ? 'presence only' : 'no public activity');
      } else if (value != null) {
        data[key] = value;
      }
    } catch (error) {
      const service = {book:'Hardcover',movie:'Trakt',steam:'Steam'}[key];
      if (service) report(service, Number.isInteger(error.status) ? 'HTTP ' + error.status : 'unavailable');
      console.warn(key + ' unavailable. Omitting from this snapshot.');
    }
  }));
  return data;
}
// The public Steam profile rotates its recent list. Keep older cartridges on
// the Gaming shelf while the profile is still sharing games.
export function earlierGames(current, previous) {
  const seen = new Set(current.map(game => String(game.app)));
  const archive = [];
  for (const game of [...(previous.games || []), ...(previous.archive || [])]) {
    const app = String(game.app);
    if (seen.has(app) || !/^\d+$/.test(app) || typeof game.name !== 'string') continue;
    seen.add(app);
    const {name, hours, earned, total, genres, developer, release, description, image} = game;
    const entry = {app, name, hours, earned, total, genres, developer, release, description};
    if (/^https:\/\/[\w.-]+\.(steamstatic|steamusercontent)\.com\//i.test(image)) entry.image = image;
    archive.push(entry);
  }
  return archive;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = await snapshot(process.env);
  if (data.games?.length) {
    try {
      const response = await fetch('https://pranaymokida.xyz/current.json', {
        signal:AbortSignal.timeout(8000), redirect:'error', cache:'no-store'
      });
      if (response.ok) data.archive = earlierGames(data.games, await response.json());
    } catch {
      console.warn('Previous gaming shelf unavailable. Publishing recent games.');
    }
  }
  await writeFile('current.json', JSON.stringify(data));
}
