import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPack, migrateV4ToV5, mountKnowledgeImageV5, createKnowledgeImageV5, verifyKnowledgeImageV5 } from '@knolo/core';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { evaluate } from './gate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? 'rerun');
if (out === here) throw new Error('Choose a new output directory, not the project root.');
await mkdir(out);
const work = await mkdtemp(join(tmpdir(),'knolo-transfer-'));
await mkdir(join(work,'audit'));
const transactions = JSON.parse(await readFile(join(here,'cases.json'),'utf8'));
const document = await readFile(join(here,'policy.md'),'utf8');
const migrated = (await migrateV4ToV5(await buildPack([{id:'transfer-policy-v2',text:document}]))).image;
const principal = 'synthetic-demo';
const accessPolicy={version:1,default:'deny',rules:[
 {effect:'allow',action:'query',kind:'chunk',principal},
 {effect:'allow',action:'read',kind:'chunk',principal},
]};
const image = createKnowledgeImageV5({objects:mountKnowledgeImageV5(migrated).objects,policy:accessPolicy,actor:'transfer-demo'}).bytes;
const {stateRoot} = verifyKnowledgeImageV5(image);
const imagePath = join(out,'transfer-policy.v5');
const policyPath = join(out,'access-policy.json');
const config = join(work,'mcp.json');
const save=(name, data)=>writeFile(join(out,name),JSON.stringify(data,null,2)+'\n');
await writeFile(imagePath,image);
await save('access-policy.json',accessPolicy);
await writeFile(config,JSON.stringify({agentId:principal,auditDir:join(work,'audit'),mounts:[{id:'transfer-policy',path:imagePath,sha256:createHash('sha256').update(image).digest('hex'),stateRoot,policyPath,agents:[principal],principal}]}));
const cli = join(here,'node_modules','@knolo','cli','bin','knolo.mjs');
const server = join(here,'node_modules','@knolo','mcp','bin','knolo-mcp.mjs');
const cmd = args => {
 const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:30000});
 if(result.status!==0) throw new Error(`knolo ${args.join(' ')} (exit ${result.status}): ${result.error ?? (result.stderr || result.stdout)}`);
 return result.stdout;
};
// Ask the same question BEFORE computing each decision; no result-specific tokens.
const question='When should a transfer pause after a passed OTP?';
const searchTerms=question;
const rows=[];
for(const input of transactions){
 const id=input.id;
 const client=new Client({name:`transfer-review-${id}`,version:'0.2.0'});
 const transport=new StdioClientTransport({command:process.execPath,args:[server,'--config',config],stderr:'inherit'});
 try{
   await client.connect(transport,{timeout:15000});
   const mcpRequest={query:searchTerms,imageIds:['transfer-policy'],limit:1};
   const reply=await client.callTool({name:'knolo_search',arguments:mcpRequest},undefined,{timeout:15000});
   if(reply.isError) throw new Error('knolo_search '+JSON.stringify(mcpRequest)+': '+JSON.stringify(reply.content));
   const payload=reply.structuredContent??JSON.parse(reply.content[0].text);
   assert.equal(payload.hits.length,1);
   assert.ok(payload.hits[0].excerpt.includes('A passed OTP alone does not authorize a transfer'));
   const receiptId=payload.receipts[0].receiptId;
   assert.equal(payload.hits[0].receiptId,receiptId);
   await save(id+'.search.json',{question,mcpRequest,mcpResponse:payload});
   const bundle=join(out,id+'.receipt.json');
   cmd(['receipt','export',receiptId,'--config',config,'--out',bundle]);
   const verify=cmd(['receipt','verify',bundle,'--pack',imagePath]);
   const cite=cmd(['receipt','cite',bundle,'--pack',imagePath]);
   await writeFile(join(out,id+'.verify.json'),verify);
   await writeFile(join(out,id+'.cite.json'),cite);
   const v=JSON.parse(verify), c=JSON.parse(cite);
   assert.equal(v.ok,true);assert.equal(v.receiptId,receiptId);assert.equal(v.integrity,'record-and-replay');
   assert.equal(c.version,'knolo-verified-answer-v1');assert.equal(c.pack.stateRoot,v.stateRoot);
   const outcome=evaluate(input);
   rows.push({id,input,outcome,policyEvidence:{question,searchTerms,receiptId,objectId:payload.hits[0].objectId,stateRoot:v.stateRoot}});
   console.log(id,'OTP=PASS',outcome.decision,outcome.reason,outcome.fields.join(','),'verify ok; cite ok');
 }finally{await client.close();}
}
assert.deepEqual(rows.map(x=>x.outcome.decision),['ALLOW','PAUSE','PAUSE']);
await save('decisions.json',rows);
