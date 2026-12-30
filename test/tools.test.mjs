import test from 'node:test';import assert from 'node:assert/strict';import {registerDocumentTools} from '../lib/document-tools.js';import {rememberFiles} from '../lib/shared/attachments.js';
test('document tool registers independently and native upload bytes are verified',async()=>{let tool;const agent={session:{header:{cwd:process.cwd()}}};rememberFiles(agent,[{source:{kind:'user'},content:[{type:'file',attachment:{name:'lesson.pdf'}}]}]);let reads=0;registerDocumentTools({effect:f=>f(),get:()=>({fileHostPath:()=>'/fixture.pdf',async *readFileStream(){reads++;yield new Uint8Array([1]);}}),tools:{register:d=>{tool=d;return ()=>{};}}},{call:async(op,args)=>{assert.equal(op,'document');assert.equal(args.path,'/fixture.pdf');return {pages:[{page:1,text:'actual bytes'}],truncated:false};}});assert.equal(tool.name,'read_document');const result=JSON.parse(await tool.execute({attachment:'lesson.pdf'},{agent,signal:new AbortController().signal}));assert.equal(reads,1);assert.match(result.content[0].text,/actual bytes/);});

import {resolve} from 'node:path';
test('uses the current session directory and refuses local path resolution on remote hosts',async()=>{
 let tool,remote=false,seen=[];const session={header:{cwd:resolve('old')}};
 const wd={get:s=>{assert.equal(s,session);return resolve('new');},host:()=>remote?{id:'remote'}:undefined};
 registerDocumentTools({effect:f=>f(),get:name=>name==='workingDirectory'?wd:undefined,tools:{register:d=>{tool=d;return ()=>{};}}},{call:async(op,args)=>{seen.push(args.path);return {pages:[]};}});
 const args={path:'fixture'},exec={agent:{session},signal:new AbortController().signal};
 await tool.execute(args,exec);remote=true;
 await assert.rejects(tool.execute(args,exec),/Remote workspace/);assert.deepEqual(seen,[resolve('new','fixture')]);
});
