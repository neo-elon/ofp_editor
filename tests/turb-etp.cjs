const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const context=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('function turbETPKey('),source.indexOf('function briefingTimes(')),context);
const {turbWaypointTimes,turbRangeLabels}=context;
// Synthetic route/EDTO values; no real operational data.
const texts={0:[
 'FIXAA E160 00.0 090 / 40 500 01.00 0100/',
 '43E80 E180 00.0 090 / 40 500 03.00 0300/',
 '38N40 W140 00.0 090 / 40 500 07.00 0700/',
 'BBBB W120 00.0 090 / 40 500 09.00 0900/',
 'EDTO EQUAL TIME POINT DATA',
 'TIME TO',
 'DIST W/C CFR FOB EXC POINT / ALT',
 'ETP1 CCCC/DDDD 0100/0200 M012/P013 100000 200000 100000 02.00/01.20',
 'ETP 03 DDDD/EEEE 0100/0200 P012/M013 100000 200000 100000 06.30/01.10'
]};
const times=turbWaypointTimes(texts,0,1,'BBBB','AAAA');
const check=(line,expected,missing=0,t=times)=>{const actual=turbRangeLabels(line,t);assert.deepEqual([...actual.labels],expected);assert.equal(actual.missing,missing);};
check('LGT TO MOD TURB : XXX - FL400 EXPECTED FR AAAA TO ETP 1',['AAAA(00:00) ~ ETP 1(02:00)']);
check('LGT TO MOD TURB : XXX - FL400 EXPECTED FR 43E80 TO ETP 3',['43E80(03:00) ~ ETP 3(06:30)']);
check('LGT TO MOD TURB : XXX - FL400 EXPECTED FR 38N40 TO BBBB',['38N40(07:00) ~ BBBB(09:00)']);
check('TURB EXPECTED FROM ETP01 TO ETP03',['ETP01(02:00) ~ ETP03(06:30)']);
check('TURB EXPECTED FROM FIXAA TO BBBB',['FIXAA(01:00) ~ BBBB(09:00)']);
check('TURB EXPECTED FROM E180 TO TO W140',['E180(03:00) ~ W140(07:00)']);
check('TURB EXPECTED FR AAAA TO ETP 2',[],1);
check('TURB EXPECTED FR ETP 3 TO 43E80',[],1);
check('TURB EXPECTED FR AAAA(00:00) TO ETP 1(02:00)',[]);
const conflicting={0:[...texts[0],'ETP1 CCCC/DDDD 0100/0200 M012/P013 100000 200000 100000 02.10/01.20']};
check('FR AAAA TO ETP 1',[],1,turbWaypointTimes(conflicting,0,1,'BBBB','AAAA'));
const outside={0:texts[0].filter(x=>x!=='EDTO EQUAL TIME POINT DATA')};
check('FR AAAA TO ETP 1',[],1,turbWaypointTimes(outside,0,1,'BBBB','AAAA'));
const overflow={0:[...texts[0].filter(x=>!x.startsWith('ETP1')),'ETP1 CCCC/DDDD 0100/0200 M012/P013 100000 200000 100000 10.00/01.20']};
check('FR AAAA TO ETP 1',[],1,turbWaypointTimes(overflow,0,1,'BBBB','AAAA'));
// TURB/CB can continue onto a new page before the next numbered section.
const release={1:['- TURB/CB PLZ USE CAUTION','* LGT TO MOD TURB EXPECTED FR AAAA TO ETP 1','* LGT TO MOD TURB EXPECTED FR 43E80 TO ETP 3'],2:['* LGT TO MOD TURB EXPECTED FR 38N40 TO BBBB','6. ROUTE FUEL CONSUMPTION STATISTICS','TURB EXPECTED FR AAAA TO ETP 2']};
const read={getPage:async n=>({view:[0,0,595,842],rows:release[n-1].map((text,j)=>({text,y:740-j*18,items:[{transform:[0,0,0,0,30],width:260}]}))})};
context.cachedRows=async p=>p.rows;
context.textWidth=(_font,text,size)=>text.length*size*.5;
context.document={};
(async()=>{
 const result=await context.turbLayout(read,release,1,3,times,{}, {whitespace:async()=>()=>true});
 assert.equal(result.missing,0);
 assert.deepEqual(Array.from(result.placements,p=>p.page),[1,1,2]);
 assert.deepEqual(Array.from(result.placements,p=>p.text),['AAAA(00:00) ~ ETP 1(02:00)','43E80(03:00) ~ ETP 3(06:30)','38N40(07:00) ~ BBBB(09:00)']);
 console.log('TURB FR/FROM, ETP elapsed-time and continuation-page regression passed');
})().catch(e=>{console.error(e);process.exitCode=1});
