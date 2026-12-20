import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const content=n=>readFileSync(`dist/${n}`,'utf8');
test('desktop files are self-contained and reference only bundled ESM assets',()=>{
 for (const n of ['index.html','main.js','market.mjs','workbench.mjs','paper.mjs','style.css','demo.json'])
  assert(existsSync(`dist/${n}`),n);
 assert.match(content('index.html'),/\.\/main.js/);
 assert.match(content('main.js'),/\.\/paper.mjs/);
 assert.match(content('main.js'),/\.\/workbench.mjs/);
 assert.match(content('index.html'),/Local Paper/);
 assert.doesNotMatch(content('main.js'),/\/src\/paper\.mjs|\/src\/workbench\.mjs|fetch\('\/examples/);
});
test('bundled desktop has no broker API adapter, credentials, or network proxy',()=>{
 assert.equal(existsSync('dist/alpaca-readonly.mjs'),false);
 assert.equal(existsSync('dist/server.mjs'),false);
 assert.equal(existsSync('dist/.env'),false);
 assert.doesNotMatch(content('main.js'),/submit_order|trade_updates|ALPACA_SECRET_KEY/);
});
