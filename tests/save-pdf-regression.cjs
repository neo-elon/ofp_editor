// Run with Node and pdf-lib 1.17.1: node tests/save-pdf-regression.cjs
// Synthetic PDF only: no operational documents or personal data.
const assert = require('node:assert/strict');
const lib = require('pdf-lib');
const safety = require('../pdf-safety.js');
(async () => {
  const doc = await lib.PDFDocument.create();
  const p = doc.addPage([595,842]);
  const font = await doc.embedFont(lib.StandardFonts.Helvetica);
  const options = {useObjectStreams:false, updateFieldAppearances:false};
  const labels = ['TTL 001/002','DISC 8,300 LBS','ETD TEST 1200Z'];
  for (let i=0; i<labels.length; i++) {
    p.drawText(labels[i],{x:30,y:800-i*20,size:10,font,color:lib.rgb(2/255,85/255,214/255)});
    const snapshot = await safety.savePDF(doc,lib,options);
    const reopened = await lib.PDFDocument.load(snapshot);
    const page = reopened.getPage(0);
    const contents = page.node.Contents();
    const streams = contents.asArray().map(ref=>reopened.context.lookup(ref));
    const operators = streams.map(stream=>Buffer.from(lib.decodePDFRawStream(stream).decode()).toString()).join('\n');
    for(const label of labels.slice(0,i+1))assert.ok(operators.includes(Buffer.from(label).toString('hex').toUpperCase()),'Missing '+label+' after save '+(i+1));
  }
  console.log('Repeated save/draw regression passed');
})().catch(error=>{console.error(error);process.exitCode=1});
