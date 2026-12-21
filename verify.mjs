import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {evaluate} from './gate.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const dir=resolve(process.argv[2]??'evidence');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const cli=join(here,'node_modules','@knolo','cli','bin','knolo.mjs');
const image=join(dir,'transfer-policy.v5');
const fixtures=await read(join(here,'cases.json'));
const rows=await read(join(dir,'decisions.json'));
assert.deepEqual(rows.map(x=>x.id),fixtures.map(x=>x.id));
assert.deepEqual(rows.map(x=>x.outcome.decision),['ALLOW','PAUSE','PAUSE']);
function call(op,file){
 const args=['receipt',op,file,'--pack',image];
 const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:30000});
 if(r.status!==0) throw new Error(`knolo ${args.join(' ')} (exit ${r.status}): ${r.error??(r.stderr||r.stdout)}`);
 return JSON.parse(r.stdout);
}
for(const [i,row] of rows.entries()){
 const id=row.id;
 const search=await read(join(dir,id+'.search.json'));
 assert.equal(search.question,search.mcpRequest.query);
 assert.equal(search.mcpRequest.query,row.policyEvidence.searchTerms);
 assert.equal(search.mcpResponse.hits[0].receiptId,row.policyEvidence.receiptId);
 assert.equal(search.mcpResponse.hits[0].objectId,row.policyEvidence.objectId);
 assert.equal(search.mcpResponse.hits[0].stateRoot,row.policyEvidence.stateRoot);
 assert.deepEqual(row.input,fixtures[i]);
 assert.deepEqual(row.outcome,evaluate(row.input));
 const receipt=join(dir,id+'.receipt.json');
 const v=call('verify',receipt),c=call('cite',receipt);
 assert.deepEqual(v,await read(join(dir,id+'.verify.json')));
 assert.deepEqual(c,await read(join(dir,id+'.cite.json')));
 assert.equal(v.ok,true);assert.equal(v.integrity,'record-and-replay');assert.equal(v.receiptId,row.policyEvidence.receiptId);
 assert.equal(c.version,'knolo-verified-answer-v1');assert.equal(c.pack.stateRoot,v.stateRoot);
 console.log(id,'search → receipt → verify → cite PASS; transfer =',row.outcome.decision);
}
