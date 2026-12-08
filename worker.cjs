'use strict';
const fs=require('node:fs'), p=require('node:path'), os=require('node:os'), crypto=require('node:crypto');
const root=__dirname, campaign='paired-baselines-v1', jobs=Array.from({length:8},(_,i)=>({id:'seed-'+(i+1),seed:7901+i,worker:i%2?'chicken':'surface'}));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const spec=hash(JSON.stringify({campaign,jobs,program:hash(fs.readFileSync(__filename))}));
function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
function distance(block, goal, start=8){const q=[[start,0]], seen=new Set([start]);for(let i=0;i<q.length;i++){const [a,d]=q[i];if(a===goal)return d;for(const b of [a%7>1?a-1:-1,a%7<5?a+1:-1,a>=14?a-7:-1,a<35?a+7:-1]){if(b<0||b%7===0||b%7===6||b<7||b>=42||block.has(b)||seen.has(b))continue;seen.add(b);q.push([b,d+1]);}}return Infinity;}
function metrics(seed){
 const next=rng(seed), N=512;let latest=0,vote=0,stall=0,exact=0;
 for(let i=0;i<N;i++){
  const clean=next()<.5;const obs=Array.from({length:5},()=>next()<.15?!clean:clean);
  latest+=obs[4]===clean; vote+=(obs.filter(Boolean).length>=3)===clean;
  const A=12,B=36, s=8, block=new Set();
  for(let y=1;y<=5;y++)for(let x=1;x<=5;x++){const a=y*7+x;if(![s,A,B].includes(a)&&next()<.19)block.add(a);}
  const da=distance(block,A), db=distance(block,B);
  const ca=80+Math.floor(next()*91), cb=80+Math.floor(next()*91), tax=5+Math.floor(next()*16), budget=140+Math.floor(next()*151);
  const tA=ca+2*tax*da, tB=cb+2*tax*db, best=Number.isFinite(Math.min(tA,tB))?(tA<=tB?'A':'B'):'none', mA=ca+8*tax,mB=cb+8*tax, pred=mA<=mB?'A':'B';
  stall+=best===pred; exact+=best===pred&&Math.min(tA,tB)===Math.min(mA,mB)&&(Math.min(tA,tB)<=budget)===(Math.min(mA,mB)<=budget);
 }
 return {casesPerTask:N,sonapse:{lastFrameCorrect:latest,majorityCorrect:vote},supermix:{manhattanCorrectStall:stall,manhattanExact:exact}};
}
function put(file,value){const tmp=file+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(value,null,2)+'\n',{flag:'wx'});fs.renameSync(tmp,file);}
const results=p.join(root,'results',campaign);
const fileFor=j=>p.join(results,j.id+'.json');
function valid(j,r){return r.spec===spec&&r.id===j.id&&r.seed===j.seed&&r.worker===j.worker&&r.metrics?.casesPerTask===512;}
function read(file){return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));}
function execute(worker,limit){if(!['surface','chicken'].includes(worker))throw Error('Unknown worker');fs.mkdirSync(results,{recursive:true});
 const selected=jobs.filter(j=>j.worker===worker);let ran=0,skipped=0;
 for(const j of selected){const f=fileFor(j);if(fs.existsSync(f)){if(!valid(j,read(f)))throw Error('Conflicting receipt '+j.id);skipped++;continue;} if(ran>=limit)break;
 const start=new Date().toISOString(), clock=performance.now(), data=metrics(j.seed);
 const receipt={...j,spec,started:start,finished:new Date().toISOString(),elapsedMs:Math.round(performance.now()-clock),arch:os.arch(),logicalCPUs:os.availableParallelism(),metrics:data};
 put(f,receipt);ran++;}
 console.log(JSON.stringify({worker,ran,skipped,remaining:selected.length-ran-skipped,receipts:selected.filter(j=>fs.existsSync(fileFor(j))).map(j=>read(fileFor(j)))}));}
function merge(files){const found=new Map();for(const f of files){const r=read(f);const j=jobs.find(j=>j.id===r.id);if(!j||!valid(j,r)||found.has(r.id)||JSON.stringify(r.metrics)!==JSON.stringify(metrics(j.seed)))throw Error('Invalid, duplicate or inconsistent receipt: '+f);found.set(r.id,r);}
 if(found.size!==jobs.length)throw Error('Missing '+jobs.filter(j=>!found.has(j.id)).map(j=>j.id).join(', '));
 const receipts=jobs.map(j=>found.get(j.id));const totals={casesPerTask:0,lastFrameCorrect:0,majorityCorrect:0,manhattanCorrectStall:0,manhattanExact:0};for(const {metrics:m} of receipts){totals.casesPerTask+=m.casesPerTask;for(const [k,v] of Object.entries({...m.sonapse,...m.supermix}))totals[k]+=v;}
 const out={campaign,spec,totals,receipts};put(p.join(root,'combined-report.json'),out);console.log(JSON.stringify(totals));}
const [cmd,who,n]=process.argv.slice(2);
if(cmd==='run')execute(who,n===undefined?Infinity:Number(n));else if(cmd==='merge')merge(process.argv.slice(3));else if(cmd==='plan')console.log(JSON.stringify({campaign,spec,jobs},null,2));else throw Error('Usage: node worker.cjs plan | run surface/chicken [max new shards] | merge RECEIPT_FILES');

