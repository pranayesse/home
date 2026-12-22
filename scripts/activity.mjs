function clean(value, limit = 160) {
  return value?.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'")
    .replace(/&quot;/g,'"').replace(/\s+/g,' ').trim().slice(0,limit);
}
function tag(xml, name) {
  const raw = xml.match(new RegExp('<'+name+'>([\\s\\S]*?)</'+name+'>','i'))?.[1];
  return raw?.trim().replace(/^<!\[CDATA\[|\]\]>$/g,'');
}
export function steamProfile(xml, now) {
  const state = tag(xml,'onlineState')?.toLowerCase();
  if (!state || tag(xml,'privacyState') === 'private') return {};
  const message = clean(tag(xml,'stateMessage')) || '';
  const result = {};
  if (state === 'in-game') {
    const game = clean(tag(tag(xml,'inGameInfo') || xml,'gameName'));
    if (game) result.steam = game;
  }
  if (['online','in-game'].includes(state)) result.steamOnline = true;
  // Steam's "last online" describes account presence, not a game session.
  if (state === 'offline' && /last online/i.test(message) && /ago/i.test(message)) {
    let duration = 0;
    for (const [,number,unit] of message.matchAll(/(\d+)\s*(days?|hours?|hrs?|minutes?|mins?)\b/gi)) {
      duration += Number(number)*({d:1440,h:60,m:1}[unit[0].toLowerCase()]);
    }
    if (duration > 0) result.onlineAt = new Date(now.getTime()-duration*60000).toISOString();
  }
  return result;
}

// Only use the first card in Steam's recent activity section. "Most played"
// and two-week totals do not identify the last game or the end of a session.
export function recentGame(html) {
  const card = html.split(/class="recent_game"/)[1];
  const name = clean(card?.match(/class="game_name"[^>]*>([\s\S]*?)<\/div>/)?.[1]);
  const played = clean(card?.match(/last played on\s*([^<\n]+)/i)?.[1]);
  if (name && played && /^[a-z0-9, .-]{3,28}$/i.test(played)) return {name,played};
}

async function storeDetails(read, app) {
  try {
    const url = new URL('https://store.steampowered.com/api/appdetails');
    url.search = new URLSearchParams({appids:app,l:'english',cc:'us'});
    const entry = (await (await read(url.href)).json())[app];
    if (!entry?.success || !entry.data) return {};
    const data = entry.data;
    const image = typeof data.header_image === 'string' &&
      /^https:\/\/(?:[\w-]+\.)*(?:steamstatic\.com|steamusercontent\.com)\//i.test(data.header_image)
      ? data.header_image : undefined;
    return {
      image,
      description:clean(data.short_description, 500),
      genres:data.genres?.slice(0,3).map(genre=>clean(genre.description)).filter(Boolean),
      developer:clean(data.developers?.[0]),
      release:clean(data.release_date?.date)
    };
  } catch {
    return {};
  }
}

export async function steamActivity(read, now, key) {
  const base = 'https://steamcommunity.com/id/Pranayesse/';
  let xml = '';
  try {
    xml = await (await read(base+'?xml=1',{redirect:'follow'})).text();
  } catch { /* The public HTML profile may still be available. */ }
  const result = steamProfile(xml,now);
  if (tag(xml,'privacyState') === 'private') return result;
  const id = tag(xml,'steamID64');
  if (key && /^\d{17}$/.test(id)) {
    try {
      const url = new URL('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/');
      url.search = new URLSearchParams({key,steamid:id,include_appinfo:'1',include_played_free_games:'1'});
      const library = (await (await read(url.href)).json()).response?.games || [];
      const played = library.filter(game=>game.name && game.playtime_forever > 0);
      if (played.length) {
        result.library = {
          played:played.length,
          hours:Math.round(played.reduce((sum,game)=>sum+game.playtime_forever,0)/60),
          top:played.sort((a,b)=>b.playtime_forever-a.playtime_forever).slice(0,8)
            .map(game=>({name:clean(game.name),app:String(game.appid),hours:Math.round(game.playtime_forever/6)/10}))
        };
      }
      const game = library.filter(g => g.name && g.rtime_last_played > 0 && g.rtime_last_played <= now/1000)
        .sort((a,b)=>b.rtime_last_played-a.rtime_last_played)[0];
      if (game) result.lastGame = {name:clean(game.name),at:new Date(game.rtime_last_played*1000).toISOString()};
    } catch { /* Fall back to the public profile, without a key. */ }
  }
  try {
    const html = await (await read(base+'?l=english',{redirect:'follow'})).text();
    const playing = clean(html.match(/class="profile_in_game_name"[^>]*>([\s\S]*?)<\/div>/)?.[1]);
    const games = recentGames(html);
    if (games.length) {
      result.games = await Promise.all(games.map(async game=>({...game,...await storeDetails(read,game.app)})));
    }
    if (playing || result.steam) return {...result,steam:playing || result.steam,steamOnline:true};
    const game = recentGame(html);
    if (game && !result.lastGame) result.lastGame = game;
  } catch { /* Preserve any valid online status. */ }
  return result;
}

// Read only the first (combined) statistics block, never per-platform rows.
export function exophaseStats(html) {
  const block = html.split('class="column-rank"')[0].split('class="col col-last column-units"')[1];
  if (!block) return;
  const stats = {};
  for (const [key,label] of Object.entries({
    games:'Games Owned', hours:'Cumulative Gameplay Hours',
    earned:'Total Trophies and Achievements Earned', completed:'Completed Games'
  })) {
    const value = block.split('data-tippy-content="'+label+'"')[1]?.match(/^[^>]*>\s*<i[^>]*><\/i>([\d,]+)/);
    if (!value) return;
    stats[key] = Number(value[1].replaceAll(',',''));
  }
  return stats;
}

export function recentGames(html) {
  return html.split(/class="recent_game"/).slice(1,4).flatMap(card => {
    const name = clean(card.match(/class="game_name"[^>]*>([\s\S]*?)<\/div>/)?.[1]);
    const app = card.match(/steamcommunity\.com\/app\/(\d+)"/)?.[1];
    if (!name || !app) return [];
    const game = {name,app};
    const hours = card.match(/([\d,.]+) hrs? on record/i);
    if (hours) game.hours = hours[1];
    const progress = card.match(/(\d+)\s*\/\s*(\d+) Achievements/i);
    if (progress && +progress[2] && +progress[1] <= +progress[2]) {
      game.earned = +progress[1];
      game.total = +progress[2];
    }
    return [game];
  });
}
