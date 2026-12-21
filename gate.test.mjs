import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {evaluate} from './gate.mjs';
const [ok,missing,amount]=JSON.parse(await readFile(new URL('./cases.json',import.meta.url)));
for (const [name,input,result] of [
 ['matching confirmation',ok,['ALLOW','INTENT_MATCH',[]]],
 ['missing confirmation',missing,['PAUSE','INTENT_MISSING',[]]],
 ['changed amount',amount,['PAUSE','INTENT_MISMATCH',['amountMinor']]],
 ['changed payee',{...ok,payee:'SIM-PAYEE-B'},['PAUSE','INTENT_MISMATCH',['payee']]],
 ['changed currency',{...ok,currency:'USD'},['PAUSE','INTENT_MISMATCH',['currency']]],
 ['malformed confirmation',{...ok,independentConfirmation:{...ok.independentConfirmation,amountMinor:'1250000'}},['PAUSE','INTENT_INVALID',[]]],
 ['missing OTP',{...ok,otpPassed:false},['PAUSE','OTP_NOT_CONFIRMED',[]]],
]) test(name,()=>{const x=evaluate(input);assert.deepEqual([x.decision,x.reason,x.fields],result);});
