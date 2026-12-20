import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreviewServer} from '../src/server.mjs';
import http from 'node:http';

test('local preview serves only allowlisted static paths, no broker proxy or writes',async()=>{
  const server=createPreviewServer();
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const host=`http://127.0.0.1:${server.address().port}`;
  try {
    const index=await fetch(host+'/');
    assert.equal(index.status,200);
    assert.match(await index.text(),/thinkandwin-Alpaca/);
    assert.match(index.headers.get('content-security-policy'),/default-src 'self'/);
    assert.equal((await fetch(host+'/src/market.mjs')).status,200);
    assert.equal((await fetch(host+'/src/paper.mjs')).status,200);
    assert.equal((await fetch(host+'/api/orders')).status,404);
    assert.equal((await fetch(host+'/local-data/anything.json')).status,404);
    assert.equal((await fetch(host+'/src/alpaca-readonly.mjs')).status,404);
    assert.equal((await fetch(host+'/api/submit',{method:'POST'})).status,405);
    const foreignHostStatus=await new Promise((resolve,reject)=>{
      const r=http.get({hostname:'127.0.0.1',port:server.address().port,path:'/',headers:{Host:'attacker.example'}},
        response=>{response.resume();resolve(response.statusCode)});r.on('error',reject);
    });
    assert.equal(foreignHostStatus,403);
  } finally {server.close();}
});
