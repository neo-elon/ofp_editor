// Synthetic ATS examples, no operational flight data.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const code=source.slice(source.indexOf('function parseATS('),source.indexOf('function norm('))+
 source.slice(source.indexOf('function isSubmittedATSMarker('),source.indexOf('function openPDF('));
const context=vm.createContext({abort:s=>{throw Error(s)}});
vm.runInContext(code,context);
const {findATS,hasSubmittedATSMarker}=context;
const cfp={flight:'KAL100',origin:'AAAA',dest:'BBBB'};
const fpl=['(FPL-KAL100-IS','-B789/H-S/L','-AAAA0600','-N0480F350 DCT FIXAA','-BBBB0300 CCCC','-PBN/A1','-E/0400 P/TBN','A/BLUE WHITE)'];
const footer='* COPY OF ATS FPL, SUBMITTED AT 0200Z 21DEC *';
const standalone=['2026 Dec 21 02:00',...fpl,'Page 5'];
const embedded=['NAV LOG','PILOT IN COMMAND',...fpl,'WIND SUMMARY'];
assert.equal(findATS({3:embedded,4:standalone},cfp,undefined),4);
assert.equal(findATS({3:[footer,...fpl],4:[...fpl,footer]},cfp,undefined),4);
assert.equal(findATS({3:standalone,4:[...fpl,footer]},cfp,undefined),4);
assert.equal(findATS({3:embedded,4:['Please comply with the COPY OF ATS FPL SUBMITTED.']},cfp,undefined),-1);
assert.equal(hasSubmittedATSMarker(['Please comply with the COPY OF ATS FPL SUBMITTED.']),false);
assert.equal(findATS({3:[...fpl,footer],8:[...fpl,footer]},cfp,8),3);
assert.throws(()=>findATS({3:[...fpl,footer],4:[...fpl,footer]},cfp,undefined),/후보가 여러 개/);
assert.equal(findATS({3:[...fpl.map(x=>x.replace('KAL100','KAL101')),footer]},cfp,undefined),-1);
console.log('ATS selection regression passed');
