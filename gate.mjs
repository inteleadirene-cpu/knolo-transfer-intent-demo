const pause = (reason, fields=[]) => ({decision:'PAUSE',reason,fields});
const fields = ['payee','amountMinor','currency'];
const valid = x => x && typeof x.payee==='string' && x.payee.trim().length>0 && Number.isSafeInteger(x.amountMinor) && x.amountMinor>0 && /^[A-Z]{3}$/.test(x.currency ?? '');
export function evaluate(input) {
 if(input?.otpPassed!==true) return pause('OTP_NOT_CONFIRMED');
 if(!valid(input)) return pause('TRANSFER_INVALID');
 const confirmation=input.independentConfirmation;
 if(confirmation===null || confirmation===undefined) return pause('INTENT_MISSING');
 if(!valid(confirmation)) return pause('INTENT_INVALID');
 const diff=fields.filter(key=>input[key]!==confirmation[key]);
 return diff.length ? pause('INTENT_MISMATCH',diff) : {decision:'ALLOW',reason:'INTENT_MATCH',fields:[]};
}
