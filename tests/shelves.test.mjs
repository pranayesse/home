import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicBooks, earlierGames} from '../scripts/current.mjs';

function page(rows) {
  return Response.json({data:{me:[{user_books:rows}]}});
}
function reading(id) {
  return {privacy_setting_id:1,status_id:2,book:{title:'Book ' + id,slug:'book-' + id,pages:300},
    user_book_reads:[{progress_pages:40,edition:{pages:200}}]};
}
const first = Array.from({length:50}, (_,id)=>reading(id));

test('bookshelf advances past 50 books and filters private and duplicate results',async()=>{
  const offsets = [];
  const books = await publicBooks('mock',async (url,opts)=>{
    const offset = JSON.parse(opts.body).variables.offset;
    offsets.push(offset);
    return page(offset ? [reading(49),reading(50),{...reading(51),privacy_setting_id:3}] : first);
  });
  assert.deepEqual(offsets,[0,50]);
  assert.equal(books.length,51);
  assert.equal(books.at(-1).slug,'book-50');
  assert.equal(books[0].pages,200);
  assert.equal(books[0].page,40);
});
test('repeated Hardcover pages stop instead of looping',async()=>{
  let calls = 0;
  await assert.rejects(publicBooks('mock',async()=>{
    if (++calls > 2) throw Error('Too many requests');
    return page(first);
  }),/pagination stalled/);
});
test('an empty public shelf and an API rejection are distinct',async()=>{
  assert.deepEqual(await publicBooks('mock',async()=>page([])),[]);
  await assert.rejects(publicBooks('mock',async()=>Response.json({errors:[{}]})),/Shelf unavailable/);
});
test('returning Steam titles replace earlier cartridges without duplicating the shelf',()=>{
  const recent = {app:'101',name:'Recent',hours:'8'};
  const other = {app:'102',name:'Older',hours:'2'};
  const archive = earlierGames([recent],{games:[other],archive:[recent,other]});
  assert.deepEqual(archive.map(game=>game.app),['102']);
  assert.deepEqual(earlierGames([recent,other],{archive}),[]);
});
