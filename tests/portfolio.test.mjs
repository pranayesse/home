import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {snapshot} from '../scripts/current.mjs';

const recon = readFileSync(new URL('../js/recon.js',import.meta.url),'utf8');
async function visit(prefs = {}, home = true) {
  const calls = [];
  const document = {getElementById:id => id === 'recon-line' && !home ? null : {}};
  runInNewContext(recon, {
    document, navigator:{userAgent:'Android Mobile Chrome/140',...prefs}, AbortSignal,
    fetch:async (url,opts) => {
      calls.push({url,opts});
      return Response.json({ip:'192.0.2.2',city:'Private'});
    }
  });
  await new Promise(resolve=>setImmediate(resolve));
  return calls;
}
test('only one minimal homepage POST, with no storage, identifiers or referrer',async()=>{
  const calls = await visit();
  assert.equal(calls.length,2);
  assert.deepEqual(JSON.parse(calls[1].opts.body),{browser:'Chrome',os:'Android',device:'Phone',ip:'192.0.2.2'});
  for (const {opts} of calls) {
    assert.equal(opts.referrerPolicy,'no-referrer');
    assert.equal(opts.credentials,'omit');
  }
});
test('no network requests for local recon, GPC or Do Not Track',async()=>{
  assert.deepEqual(await visit({},false),[]);
  assert.deepEqual(await visit({globalPrivacyControl:true}),[]);
  assert.deepEqual(await visit({doNotTrack:'1'}),[]);
});

const date = new Date('2026-12-05T19:00:00Z');
const env = {WALK_GOAL_URL:'https://example.org/walk',WALK_GOAL_TOKEN:'private',
  HARDCOVER_TOKEN:'private',TRAKT_CLIENT_ID:'private',TRAKT_USER:'reader'};
test('publishes only current titles, rolling total and boolean, with Hyderabad date',async()=>{
  const results = await snapshot(env, async url=>{
    switch(new URL(url).hostname){
      case 'api.github.com':return Response.json([]);
      case 'github.com':return new Response('1,250\n contributions in the last year');
      case 'steamcommunity.com':return new Response('<onlineState>in-game</onlineState><gameName><![CDATA[Now]]></gameName>');
      case 'api.trakt.tv':return Response.json({movie:{title:'Current movie'},history:['secret']});
      case 'api.hardcover.app':return Response.json({data:{me:[{user_books:[{book:{title:'Current book'}}]}]}});
      case 'example.org':return Response.json({date:'2026-12-06',reached:false,steps:4000,route:'secret'});
    }
  },date);
  assert.deepEqual(results,{checked:date.toISOString(),github:1250,steam:'Now',steamOnline:true,movie:'Current movie',book:'Current book',walk:false});
});
test('old goals, previous games, idle players and unavailable services are omitted',async()=>{
  const results = await snapshot(env,async url=>{
    if(url.includes('example.org')) return Response.json({date:'2026-12-05',reached:true});
    if(url.includes('steamcommunity')) return new Response('<onlineState>offline</onlineState><gameName>Old</gameName>');
    if(url.includes('trakt')) return new Response(null,{status:204});
    if(url.includes('hardcover')) return Response.json({errors:[{}]});
    return new Response(null,{status:503});
  },date);
  assert.deepEqual(results,{checked:date.toISOString()});
});
test('no configured accounts means only public sources queried',async()=>{
  const calls=[];
  await snapshot({},async url=>{calls.push(new URL(url).hostname);return new Response('');});
  assert.deepEqual(calls,['github.com','api.github.com','www.exophase.com','steamcommunity.com','steamcommunity.com']);
});

import {recentCommits,steamActivity} from '../scripts/activity.mjs';

test('only three public commit subjects and link fields are exported in date order',async()=>{
  const repo = {owner:{login:'pranayesse'},private:false,pushed_at:date.toISOString()};
  const row = n => ({sha:String(n).repeat(40),commit:{message:'Title '+n+'\nsecret',committer:{date:'2026-11-0'+n+'T01:00:00Z',email:'secret'}}});
  const commits = await recentCommits(async url=>{
    if(url.includes('/users/')) return Response.json([{...repo,name:'private',private:true},{...repo,name:'fork',fork:true},{...repo,name:'one'},{...repo,name:'two'}]);
    if(url.includes('/one/')) return Response.json([row(3),row(2),row(1)]);
    assert.match(url,/\/two\//);
    return Response.json([row(4),row(3)]);
  });
  assert.deepEqual(commits.map(c=>c.subject),['Title 4','Title 3','Title 2']);
  assert.doesNotMatch(JSON.stringify(commits),/secret/);
});

test('Steam uses last online separately from last played and omits the library',async()=>{
  const xml = '<steamID64>12345678901234567</steamID64><onlineState>offline</onlineState><stateMessage>Last Online 2 hrs, 10 mins ago</stateMessage>';
  const now = date.getTime();
  const data = await steamActivity(async url=>url.includes('xml=') ? new Response(xml) :
    Response.json({response:{games:[{name:'Earlier',rtime_last_played:100},{name:'Latest',rtime_last_played:now/1000-14400}]}}),date,'test');
  assert.deepEqual(data,{onlineAt:new Date(now-130*60000).toISOString(),lastGame:{name:'Latest',at:new Date(now-14400000).toISOString()}});
  const profile = await steamActivity(async url=>new Response(url.includes('xml=') ? '' :
    '<div class="recent_game"><div class="game_name"><a>A &amp; B</a></div>last played on 12 Dec<br></div>'),date);
  assert.deepEqual(profile,{lastGame:{name:'A & B',played:'12 Dec'}});
  assert.deepEqual(await steamActivity(async()=>new Response('<privacyState>private</privacyState><onlineState>online</onlineState>'),date),{});
});

import {recentGames,exophaseStats} from '../scripts/activity.mjs';
test('public Steam cards preserve zero achievements and limit the snapshot',()=>{
  const card = '<div class="recent_game"><div class="game_name"><a href="https://steamcommunity.com/app/123">A &amp; B</a></div>1.2 hrs on record 0 / 12 Achievements</div>';
  assert.deepEqual(recentGames(card.repeat(4)),Array(3).fill({name:'A & B',app:'123',hours:'1.2',earned:0,total:12}));
  assert.deepEqual(recentGames('private'),[]);
});
test('Exophase requires a complete combined block',()=>{
  const block = 'class="col col-last column-units">' +
    ['Games Owned','Cumulative Gameplay Hours','Total Trophies and Achievements Earned','Completed Games']
      .map((label,i)=>'<span data-tippy-content="'+label+'"><i></i>'+['12','1,200','60','0'][i]+'</span>').join('');
  assert.deepEqual(exophaseStats(block),{games:12,hours:1200,earned:60,completed:0});
  assert.equal(exophaseStats(block.replace('Games Owned','Unknown')),undefined);
});
