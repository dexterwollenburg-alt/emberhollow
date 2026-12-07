const fs = require('fs'), vm = require('vm');
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : any, apply: () => any, construct: () => any, set: () => true });
const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, Boolean, parseInt, parseFloat, isNaN, Infinity, setTimeout: () => 0, setInterval: () => 0, clearTimeout() {}, clearInterval() {}, performance: { now: () => 0 }, requestAnimationFrame() {}, document: any, navigator: any, location: any, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, sessionStorage: any, fetch: () => ({ then: () => ({ then: () => ({ catch() {} }), catch() {} }) }), addEventListener() {}, removeEventListener() {}, innerWidth: 400, innerHeight: 800, matchMedia: () => ({ matches: false, addEventListener() {} }), Image: function () {}, AudioContext: function () {}, URL, Blob: function () {}, Uint8ClampedArray, Uint32Array, Int32Array, Float32Array, Uint8Array, Uint16Array, ImageData: function () {}, Promise, Symbol, Proxy, Reflect, WeakMap, Error, RegExp };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
const files = ['data', 'art', 'world', 'game', 'skills', 'music', 'ui', 'skills2', 'skills3', 'skills4', 'links', 'woodwork', 'places', 'handin', 'combat'];
let src = '';
for (const f of files) src += `try { ${fs.readFileSync('js/' + f + '.js', 'utf8').replace(/^'use strict';/, '')}\n } catch (e) { console.error('${f}', e.message) }\n`;
// one script so the files share their top-level consts
src = files.map(f => fs.readFileSync('js/' + f + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n;\n') + '\n;globalThis.__ITEMS = ITEMS;';
try { vm.runInContext(src, ctx); } catch (e) { console.error('stopped:', e.message, (e.stack || '').split('\n')[1]); }
const I = ctx.__ITEMS || {};
console.error(Object.keys(I).length, 'items');
fs.writeFileSync(process.argv[2], JSON.stringify(Object.entries(I).map(([k, v]) => [k, v.name, v.icon])));
