// Build the public HTML from the same article index and Markdown used in local previews.
import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {marked} from 'marked';
import assert from 'node:assert/strict';

const read = path => readFileSync(path, 'utf8');
const site = 'https://pranaymokida.xyz/';
const posts = runInNewContext(read('blog-data.js') + '\nBLOG_POSTS');
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths = new Set(posts.map(post => 'posts/' + post.slug + '.html'));
assert.equal(posts.length, paths.size, 'Duplicate article slug');

mkdirSync('public', {recursive:true});
for (const entry of readdirSync('.', {withFileTypes:true})) {
  const asset = ['.well-known','assets','behind-my-eyes','css','js','posts'].includes(entry.name);
  const page = entry.isFile() && (entry.name.endsWith('.html') ||
    ['.nojekyll','CNAME','blog-data.js','og-image.png','pgp-key.txt','Pranay-Mokida.vcf','privacy.txt',
     'robots.txt','security.txt','sitemap.xml'].includes(entry.name));
  if (page || asset) {
    cpSync(entry.name, 'public/' + entry.name, {recursive:true});
  }
}

const links = posts.map(post =>
  '<a class="blog-card" href="posts/' + post.slug + '.html"><span class="blog-card-title">' +
  escape(post.title) + '</span></a>').join('\n');
const listing = read('blog.html').replace('<div class="blog-empty">Loading posts...</div>', () => links);
assert.ok(listing.includes(links), 'Missing article index placeholder');
writeFileSync('public/blog.html', listing);

function adjacent(post, direction) {
  if (!post) return '';
  const title = escape(post.title);
  const label = direction === 'prev' ? '← ' + title : title + ' →';
  return '<a class="btn btn-outline" style="font-size:0.78rem;white-space:normal" href="' +
    post.slug + '.html">' + label + '</a>';
}

for (const [index, post] of posts.entries()) {
  assert.match(post.slug, /^[a-z0-9-]+$/);
  const file = 'posts/' + post.slug;
  const markdown = read(file + '.md').replace(/^\s*# .*(\r?\n)+/, '');
  const body = marked.parse(markdown);
  assert.ok(body.trim() && !body.includes('<h1>'), 'Check article body in ' + file);
  const html = read(file + '.html')
    .replace(/<article class="post-body" id="post-body">[\s\S]*?<\/article>/,
      () => '<article class="post-body" id="post-body">\n' + body + '</article>')
    .replace(/<script src="(?:https:\/\/cdn\.jsdelivr\.net\/npm\/marked\/marked\.min\.js|\.\.\/blog-data\.js|\.\.\/js\/post-render\.js)"><\/script>/g, '')
    .replace(/<a id="prev-post"[^>]*>.*?<\/a>/, () => adjacent(posts[index-1], 'prev'))
    .replace(/<a id="next-post"[^>]*>.*?<\/a>/, () => adjacent(posts[index+1], 'next'));
  assert.ok(html.includes(body) && !html.includes('post-render.js'), 'Article template changed in ' + file);
  writeFileSync('public/' + file + '.html', html);
}

// Catch missing pages, conflicting canonical URLs and malformed metadata before deployment.
const urls = Array.from(read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]);
assert.equal(urls.length, new Set(urls).size, 'Duplicate sitemap entry');
for (const path of paths) assert.ok(urls.includes(site + path), 'Missing from sitemap: ' + path);
for (const url of urls) {
  assert.ok(url.startsWith(site), 'Unexpected sitemap URL');
  const path = url.slice(site.length) + (url.endsWith('/') ? 'index.html' : '');
  const html = read('public/' + path);
  if (paths.has(path)) assert.ok(html.includes('id="post-body"') && !html.includes('Loading…'), path);
  assert.ok(html.includes('rel="canonical" href="' + url + '"'), 'Check canonical in ' + path);
  assert.match(html, /<title>[^<]+<\/title>/, path);
  assert.match(html, /<meta name="description" content="[^"]+"/, path);
  for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g)) {
    const schema = JSON.parse(block[1]);
    if (paths.has(path)) assert.equal(schema.url, url, 'Article URL mismatch in ' + path);
  }
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const [,link] of markup.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const dest = new URL(link, url);
    if (!dest.href.startsWith(site)) continue;
    const target = 'public' + dest.pathname + (dest.pathname.endsWith('/') ? 'index.html' : '');
    assert.ok(existsSync(target), path + ' links to missing ' + link);
  }
}
console.log('Checked ' + urls.length + ' sitemap pages including ' + posts.length + ' rendered articles.');
