// Synthetic regression cases; no operational data.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const s=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const context=vm.createContext({});
vm.runInContext(s.slice(s.indexOf('function registrationKey('),s.indexOf('function parseCFP('))+s.slice(s.indexOf('function isSubmittedATSMarker('),s.indexOf('function hasSubmittedATSMarker(')),context);
const {compareRegistration}=context;
const cfp=['A/C REG.MK ENGINE SELCAL ROUTE','789 HL1000 GENX TEST'];
const ats=['(FPL-KAL100-IS','-B789/H-S/L','-AAAA0600','-N0480F350 DCT FIXAA','-BBBB0300','-PBN/A1','DOF/261223 REG/HL2000','-E/0400','A/BLUE WHITE)'];
const check=(c,a)=>compareRegistration(c,a,'BBBB');
assert.equal(check(cfp,ats).state,'mismatch');
assert.equal(check(cfp,ats.map(x=>x.replace('HL2000','HL1000'))).state,'match');
assert.equal(check(cfp,ats.map(x=>x.replace('HL2000','HL - 1000'))).state,'match');
assert.equal(check(cfp,ats.map(x=>x.replace('REG/HL2000','REG/HL1000 REG/HL2000'))).state,'unknown');
assert.equal(check(cfp,ats.map(x=>x.replace('REG/HL2000','REG/HL1000 REG/'))).state,'unknown');
assert.equal(check(cfp,ats.filter(x=>!x.includes('REG/'))).state,'unknown');
assert.equal(check(['DISPATCH NOTE HL2000'],ats).state,'unknown');
assert.equal(check(cfp,[...ats,'REG/HL1000']).state,'mismatch');
console.log('Registration comparison regression passed');
