const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const context=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('function createFeatureCheckpoints('),source.indexOf('async function run(file)')),context);
const {createFeatureCheckpoints}=context;
test('no-op features and final output reuse the last verified PDF bytes',async()=>{
 let saves=0,checks=0;
 const store=createFeatureCheckpoints(async()=>Uint8Array.of(++saves));
 await store.initialize();const initial=store.bytes;
 for(let i=0;i<10;i++)await store.commit(false,async()=>{checks++;});
 assert.equal(store.bytes,initial);
 await store.commit(true,async candidate=>{checks++;assert.equal(candidate[0],2);});
 assert.equal(store.bytes[0],2);
 await store.commit(false,async()=>{checks++;});
 assert.equal(saves,2);assert.equal(checks,1);
});
test('failed verification or save leaves the last validated checkpoint available for rollback',async()=>{
 let saves=0,failSave=false;
 const store=createFeatureCheckpoints(async()=>{if(failSave)throw Error('save failed');return Uint8Array.of(++saves)});
 await store.initialize();await store.commit(true,async()=>{});
 const valid=store.bytes;
 await assert.rejects(store.commit(true,async()=>{throw Error('verify failed')}),/verify failed/);
 assert.equal(store.bytes,valid);
 failSave=true;await assert.rejects(store.commit(true,async()=>{}),/save failed/);
 assert.equal(store.bytes,valid);
 failSave=false;await store.commit(true,async candidate=>{assert.equal(candidate[0],4)});
 assert.equal(store.bytes[0],4);
});

test('real pdf-lib checkpoint bytes retain prior verified drawing after a rejected candidate',async()=>{
 const lib=require('pdf-lib'),safety=require('../pdf-safety.js');
 let doc=await lib.PDFDocument.create();doc.addPage([200,200]);
 let font=await doc.embedFont(lib.StandardFonts.Helvetica);
 const save=()=>safety.savePDF(doc,lib,{useObjectStreams:false,updateFieldAppearances:false});
 const checkpoints=createFeatureCheckpoints(save);
 await checkpoints.initialize();
 doc.getPage(0).drawText('first',{x:15,y:160,font,size:10});
 await checkpoints.commit(true,async bytes=>{assert.equal((await lib.PDFDocument.load(bytes)).getPageCount(),1)});
 const accepted=checkpoints.bytes.slice();
 doc.getPage(0).drawText('rejected',{x:15,y:140,font,size:10});
 await assert.rejects(checkpoints.commit(true,async()=>{throw Error('rejected')}),/rejected/);
 assert.deepEqual(checkpoints.bytes,accepted);
 doc=await lib.PDFDocument.load(checkpoints.bytes,{updateMetadata:false});
 font=await doc.embedFont(lib.StandardFonts.Helvetica);
 doc.getPage(0).drawText('next',{x:15,y:120,font,size:10});
 await checkpoints.commit(true,async bytes=>{assert.equal((await lib.PDFDocument.load(bytes)).getPageCount(),1)});
 assert.notDeepEqual(checkpoints.bytes,accepted);
});
