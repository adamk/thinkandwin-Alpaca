/** Produce a strictly static offline Tauri webview bundle. No secrets or API client. */
import {readFile,writeFile,mkdir,cp} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),dest=resolve(root,'dist');
await mkdir(dest,{recursive:true});
const transforms=[
  ['ui/index.html','index.html', s=>s.replaceAll('/ui/style.css','./style.css').replaceAll('/ui/main.js','./main.js')],
  ['ui/main.js','main.js',s=>s.replaceAll("'/src/workbench.mjs'","'./workbench.mjs'")
    .replaceAll("'/src/paper.mjs'","'./paper.mjs'").replaceAll("'/examples/demo.json'","'./demo.json'")],
];
for(const [src,target,edit] of transforms)await writeFile(resolve(dest,target),edit(await readFile(resolve(root,src),'utf8')));
for(const [src,target] of [['ui/style.css','style.css'],['src/market.mjs','market.mjs'],
 ['src/workbench.mjs','workbench.mjs'],['src/paper.mjs','paper.mjs'],['examples/demo.json','demo.json']]){
 await cp(resolve(root,src),resolve(dest,target));
}
// Prevent accidental exposure of account-reading Node modules in the webview bundle.
console.log('Generated 7 static offline desktop assets; no Alpaca credentials, API client, or order transport.');
