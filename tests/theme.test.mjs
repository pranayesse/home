import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
function visit(sessionStorage) {
  const events = {};
  const on = (type, handler) => { events[type] = handler; };
  const toggle = {addEventListener:on, setAttribute() {}};
  const root = {setAttribute(k,v) { this[k]=v; }, getAttribute(k) { return this[k]; }};
  const document = {documentElement:root, getElementById:id => id === 'theme-toggle' ? toggle : null,
    querySelectorAll:()=>[]};
  runInNewContext(main, {document, sessionStorage, window:{addEventListener:on}});
  events.DOMContentLoaded();
  return {events, theme:()=>root['data-theme']};
}
test('theme follows the tab across pages and back navigation',()=>{
  const values = new Map();
  const storage = {getItem:k=>values.get(k), setItem:(k,v)=>values.set(k,v)};
  const home = visit(storage);
  assert.equal(home.theme(),'light');
  home.events.click();
  const shelf = visit(storage);
  assert.equal(shelf.theme(),'dark');
  shelf.events.click();
  home.events.pageshow({persisted:true});
  assert.equal(home.theme(),'light');
});
test('blocked storage leaves the theme toggle functional',()=>{
  const deny = ()=>{throw Error('Blocked');};
  const page = visit({getItem:deny,setItem:deny});
  assert.equal(page.theme(),'light');
  page.events.click();
  assert.equal(page.theme(),'dark');
});
