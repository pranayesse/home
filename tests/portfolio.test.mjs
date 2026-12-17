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
      case 'github.com':return new Response('1,250\n contributions in the last year');
      case 'steamcommunity.com':return new Response('<onlineState>in-game</onlineState><gameName><![CDATA[Now]]></gameName>');
      case 'api.trakt.tv':return Response.json({movie:{title:'Current movie'},history:['secret']});
      case 'api.hardcover.app':return Response.json({data:{me:[{user_books:[{book:{title:'Current book'}}]}]}});
      case 'example.org':return Response.json({date:'2026-12-06',reached:false,steps:4000,route:'secret'});
    }
  },date);
  assert.deepEqual(results,{checked:date.toISOString(),github:1250,steam:'Now',movie:'Current movie',book:'Current book',walk:false});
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
  assert.deepEqual(calls,['github.com','steamcommunity.com']);
});
