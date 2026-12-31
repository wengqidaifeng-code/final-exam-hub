import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const boot = index.match(/<script>([\s\S]*?)<\/script>/)[1];

function openBookmark(href) {
  const redirects = [];
  const listeners = {};
  const panel = { hidden: true, querySelector: () => button };
  const button = { addEventListener: (name, fn) => { listeners[name] = fn; } };
  vm.runInNewContext(boot, {
    URL,
    navigator: { onLine: true },
    window: {
      addEventListener: (name, fn) => { listeners[name] = fn; },
      removeEventListener: (name) => { delete listeners[name]; }
    },
    location: { href, replace: (url) => redirects.push(url) },
    document: { getElementById: () => panel },
    setTimeout: () => 1, clearTimeout: () => {}
  });
  return { redirects, listeners, panel };
}

test('old Pages paths on the new domain retain the bookmarked subject, query and hash', () => {
  const suffix = '?from=test#/subject/probability/types';
  assert.deepEqual(openBookmark('https://20268686.xyz/final-exam-hub/' + suffix).redirects,
    ['https://20268686.xyz/' + suffix]);
  assert.deepEqual(openBookmark('https://www.20268686.xyz/subject/probability').redirects,
    ['https://www.20268686.xyz/#/subject/probability']);
  for (const base of ['https://wengqidaifeng-code.github.io/final-exam-hub/', 'https://20268686.xyz/']) {
    assert.deepEqual(openBookmark(base + suffix).redirects, []);
  }
});

test('entry failure retries once, without dropping the route or looping', () => {
  const event = { target: { tagName: 'SCRIPT', type: 'module' } };
  const first = openBookmark('https://20268686.xyz/#/subject/probability');
  first.listeners.error(event);
  const url = new URL(first.redirects[0]);
  assert.ok(url.searchParams.has('_v'));
  assert.equal(url.hash, '#/subject/probability');
  const retry = openBookmark(url.href);
  retry.listeners.error(event);
  assert.deepEqual(retry.redirects, []);
  assert.equal(retry.panel.hidden, false);
  retry.listeners.click();
  assert.equal(retry.redirects.length, 1);
  first.listeners['feh:boot']();
  assert.equal(first.listeners.error, undefined);
});

test('Chrome manual navigation can reuse v7 HTML that followed /index.html to /', async () => {
  const base = 'https://20268686.xyz/';
  const ctx = vm.createContext({
    URL, Response, self: { location: new URL('sw.js', base), addEventListener() {} }
  });
  vm.runInContext(fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), ctx);
  function redirected(url) {
    const res = new Response('<html>saved</html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    Object.defineProperties(res, { redirected: { value: true }, url: { value: url } });
    return res;
  }
  const req = new Request(base, { redirect: 'manual' });
  for (const key of [base, base + 'index.html']) {
    const cache = { match: async (k) => (k.url || k) === key ? redirected(base) : undefined };
    const res = await ctx.matchNavigateFallback(cache, req);
    assert.equal(res.redirected, false);
    assert.equal(await res.text(), '<html>saved</html>');
  }
  const external = { match: async () => redirected('https://other.invalid/') };
  assert.equal(await ctx.matchNavigateFallback(external, req), undefined);
});

test('SW keeps the working bookmark shell when a deploy is incomplete or mixed', async () => {
  const code = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  const base = 'https://20268686.xyz/';
  for (const problem of ['manifest missing', 'wrong HTML', 'script returned HTML']) {
    const writes = [];
    const response = (body, type) => {
      const res = new Response(body, { headers: { 'Content-Type': type } });
      Object.defineProperty(res, 'type', { value: 'basic' });
      return res;
    };
    const context = vm.createContext({
      URL, self: { location: new URL('sw.js', base), addEventListener() {} },
      fetch: async (url) => {
        if (url.endsWith('.json')) {
          if (problem === 'manifest missing') throw new Error('unavailable');
          return response(JSON.stringify({ assets: ['./assets/current.js'] }), 'application/json');
        }
        return problem === 'script returned HTML' ? response('<html></html>', 'text/html') : response('ok', 'text/javascript');
      }
    });
    vm.runInContext(code, context);
    const cache = { match: async () => undefined, put: async (key) => writes.push(key) };
    const name = problem === 'wrong HTML' ? 'old' : 'current';
    await context.syncAppShellFromManifest(cache, response('<script src="./assets/' + name + '.js"></script>', 'text/html'));
    assert.ok(!writes.includes(base));
    assert.ok(!writes.includes(base + 'index.html'));
    assert.ok(!writes.includes(base + 'offline-manifest.json'));
  }
});
