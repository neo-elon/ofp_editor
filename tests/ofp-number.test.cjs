// Synthetic plan numbers, no operational data.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const context=vm.createContext({abort:s=>{throw Error(s)}});
vm.runInContext(source.slice(source.indexOf('function dispatchBlocks('),source.indexOf('function openPDF(')),context);
const {dispatchBlocks,selectDispatch,compareOFPNumber,ofpNumberWarning}=context;
const cfp={flight:'KAL100',plan:'0123'};
const release=(plan,flight='KAL0100')=>['DISPATCH RELEASE INFORMATION : FLIGHT '+flight,'I HEREBY RELEASE THE FLIGHT '+flight+'/25DEC','AS PLAN # '+plan+' UNDER THE FOLLOWING CONDITION.','1. PAX/CARGO RESERVATION'];
function check(texts){
 const blocks=dispatchBlocks(texts,cfp,1,10);let selection=null;
 try{selection=selectDispatch(texts,cfp,1,10,blocks)}catch{}
 return compareOFPNumber(cfp,blocks,selection);
}
assert.equal(check({3:release('0123')}).state,'match');
assert.equal(check({3:release('123')}).state,'match');
const mismatch=check({3:release('0124')});
assert.equal(mismatch.state,'mismatch');
assert.match(ofpNumberWarning(mismatch,1),/CFP 0123.*Dispatch 0124/);
assert.match(ofpNumberWarning(mismatch,1,true),/OFP PLAN MISMATCH: CFP 0123 \(p\.2\) \/ Dispatch 0124 \(p\.4\)/);
assert.equal(check({3:release('0123'),4:release('0124')}).state,'conflict');
assert.equal(check({3:release('0124'),4:release('0125')}).state,'mismatch');
assert.equal(check({3:release('0123'),4:release('0123')}).state,'unknown');
assert.equal(check({3:release('')}).state,'unknown');
assert.equal(check({3:release('0123A')}).state,'unknown');
assert.equal(check({3:release('01 23')}).state,'unknown');
assert.equal(check({3:release('0123','KAL200')}).state,'unknown');
assert.equal(check({3:release('0123'),4:release('0124','KAL200')}).state,'match');
assert.equal(check({}).state,'unknown');
assert.equal(check({3:['DISPATCH RELEASE INFORMATION','AS PLAN # 0123']}).state,'unknown');
assert.equal(check({3:['DISPATCH RELEASE INFORMATION : FLIGHT KAL100','AS PLAN','#','0123 UNDER THE FOLLOWING CONDITION.']}).state,'match');
assert.equal(check({3:[...release('0123'),'DISPATCH NOTES AS PLAN # 0124']}).state,'match');
assert.equal(check({3:release('0123'),4:release('')}).state,'unknown');
console.log('OFP number regression passed');
