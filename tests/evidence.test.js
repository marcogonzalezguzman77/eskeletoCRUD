import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {IncomingMessage,ServerResponse} from 'node:http';
import {PassThrough} from 'node:stream';
import {randomUUID} from 'node:crypto';
import {createDemoApp} from '../server/index.js';
import {cleanUpload,byteRange,createEvidenceStore} from '../server/evidence-store.js';
import {seed} from '../shared/model.js';
import {EVIDENCE_LIMITS} from '../shared/evidence.js';

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
const video=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom'),Buffer.alloc(4),Buffer.from('isommp42'),Buffer.alloc(256)]);
function inject(app,{route,method='GET',headers={},body}){return new Promise((resolve,reject)=>{
 const socket=new PassThrough();socket.remoteAddress='127.0.0.1';const req=new IncomingMessage(socket);req.method=method;req.url='/api/'+route;req.headers=Object.fromEntries(Object.entries(headers).map(([k,v])=>[k.toLowerCase(),String(v)]));
 const bytes=body===undefined?null:Buffer.from(body);if(bytes)req.headers['content-length']=String(bytes.length);
 const res=new ServerResponse(req),chunks=[];let done=false;const timer=setTimeout(()=>reject(Error('API timeout')),10000);
 res.write=chunk=>{if(chunk)chunks.push(Buffer.from(chunk));return true;};
 res.end=chunk=>{if(done)return res;done=true;clearTimeout(timer);if(chunk)chunks.push(Buffer.from(chunk));const data=Buffer.concat(chunks),headers=new Headers(Object.entries(res.getHeaders()).map(([k,v])=>[k,String(v)]));let json;try{json=JSON.parse(data);}catch{}resolve({status:res.statusCode,bytes:data,data:json,headers});res.emit('finish');socket.destroy();return res;};
 req.on('error',reject);app(req,res);if(bytes)req.push(bytes);req.push(null);
});}

test('evidencia: sesión, aislamiento, integridad, reintentos, rangos y persistencia',async t=>{
 const temp=path.resolve(os.tmpdir()),dir=await fs.mkdtemp(path.join(temp,'sidea-evidence-test-'));
 const options={fileStore:true,mongoUri:'',production:false,secret:'evidence-test-secret-at-least-32-characters',dataFile:path.join(dir,'state.json'),rateLimit:1000};
 let demo=await createDemoApp(options);const cookies={};
 async function request(route,{actor='a',method='GET',body,headers={}}={}){const r=await inject(demo.app,{route,method,body,headers:{...(cookies[actor]?{Cookie:cookies[actor]}:{}),...(method!=='GET'?{'X-Demo-Request':'1'}:{}),...headers}});if(r.headers.get('set-cookie'))cookies[actor]=r.headers.get('set-cookie').split(';')[0];return r;}
 t.after(async()=>{await demo.close();if(!path.resolve(dir).startsWith(temp+path.sep)||!path.basename(dir).startsWith('sidea-evidence-test-'))throw Error('Unsafe temp');await fs.rm(dir,{recursive:true,force:true});});
 const id=randomUUID(),evaluation={...seed()[0],id:randomUUID()},query=`evidence?uploadId=${id}&evaluationId=${evaluation.id}&criterionId=i1&name=${encodeURIComponent('../instrucción.png')}`;
 assert.equal((await request(query,{method:'POST',body:png,headers:{'Content-Type':'image/png'}})).status,401);
 await request('state');await request('state',{actor:'b'});
 const upload=await request(query,{method:'POST',body:png,headers:{'Content-Type':'image/png'}});assert.equal(upload.status,201);
 const attachment=upload.data.attachment;assert.equal(attachment.id,id);assert.equal(attachment.name,'instrucción.png');assert.equal(attachment.sessionId,undefined);assert.equal(attachment.sha256,undefined);
 const retry=await request(query,{method:'POST',body:png,headers:{'Content-Type':'image/png'}});assert.equal(retry.status,201);assert.deepEqual(retry.data,upload.data);
 const changed=await request(query,{method:'POST',body:Buffer.concat([png,Buffer.from('changed')]),headers:{'Content-Type':'image/png'}});assert.equal(changed.status,409);
 assert.equal((await request('evidence/'+id,{actor:'b'})).status,404);
 const get=await request('evidence/'+id);assert.equal(get.status,200);assert.deepEqual(get.bytes,png);assert.equal(get.headers.get('x-content-type-options'),'nosniff');assert.equal(get.headers.get('cache-control'),'no-store');assert.equal(get.headers.get('content-type'),'image/png');assert.equal(get.headers.get('cross-origin-resource-policy'),'same-origin');
 const payload={evaluation:{...evaluation,attachments:[{id,name:'FORGED',url:'https://invalid.example',size:999}]},baseRevision:0,operationId:randomUUID()};
 async function save(p,actor='a'){return request('evaluations',{actor,method:'POST',body:JSON.stringify(p),headers:{'Content-Type':'application/json'}});}
 const foreign=await save(payload,'b');assert.equal(foreign.status,400);
 const wrongRecord=await save({...payload,evaluation:{...payload.evaluation,id:randomUUID()}});assert.equal(wrongRecord.status,400);
 const saved=await save(payload);assert.equal(saved.status,200);let record=saved.data.evaluations.find(e=>e.id===evaluation.id);assert.deepEqual(record.attachments,[attachment]);
 assert.equal((await save(payload)).data.duplicate,true);
 assert.equal((await request('evidence/'+id,{method:'DELETE'})).status,409);
 const preserved=await save({evaluation,baseRevision:1,operationId:randomUUID()});assert.equal(preserved.status,200);assert.deepEqual(preserved.data.evaluations.find(e=>e.id===evaluation.id).attachments,[attachment]);
 await demo.close();demo=await createDemoApp(options);assert.deepEqual((await request('evidence/'+id)).bytes,png);assert.deepEqual((await request('state')).data.evaluations.find(e=>e.id===evaluation.id).attachments,[attachment]);
 const videoId=randomUUID(),videoQuery=`evidence?uploadId=${videoId}&evaluationId=${evaluation.id}&name=registro.mp4`;
 assert.equal((await request(videoQuery,{method:'POST',body:video,headers:{'Content-Type':'video/mp4'}})).status,201);
 const ranged=await request('evidence/'+videoId,{headers:{Range:'bytes=10-19'}});assert.equal(ranged.status,206);assert.equal(ranged.headers.get('content-range'),`bytes 10-19/${video.length}`);assert.deepEqual(ranged.bytes,video.subarray(10,20));
 const suffix=await request('evidence/'+videoId,{headers:{Range:'bytes=-10'}});assert.deepEqual(suffix.bytes,video.subarray(-10));
 const invalidRange=await request('evidence/'+videoId,{headers:{Range:'bytes=9999-'}});assert.equal(invalidRange.status,416);assert.equal(invalidRange.headers.get('content-range'),`bytes */${video.length}`);
 assert.equal((await request(query,{method:'POST',body:'<script>bad</script>',headers:{'Content-Type':'image/png'}})).status,415);
 assert.equal((await request(query,{method:'POST',body:'<svg/>',headers:{'Content-Type':'image/svg+xml'}})).status,415);
 assert.equal((await request(query,{method:'POST',body:Buffer.alloc(EVIDENCE_LIMITS.imageBytes+1),headers:{'Content-Type':'image/png'}})).status,413);
 assert.equal((await request(query,{method:'POST',body:png,headers:{'Content-Type':'image/png','Sec-Fetch-Site':'cross-site'}})).status,403);
 assert.equal((await request(query,{method:'POST',body:png,headers:{'Content-Type':'image/png','X-Demo-Request':''}})).status,403);
 const removed=await save({evaluation:{...evaluation,attachments:[]},baseRevision:2,operationId:randomUUID()});assert.equal(removed.status,200);assert.equal((await request('evidence/'+id)).status,404);
 assert.equal((await request('evidence/'+videoId,{method:'DELETE'})).status,200);assert.equal((await request('evidence/'+videoId)).status,404);
});

test('validación de contenido, intervalos y cuota de evidencias',async t=>{
 const query={uploadId:randomUUID(),evaluationId:randomUUID(),name:'registro.png'};
 assert.equal(cleanUpload(query,'image/png',png).size,png.length);assert.throws(()=>cleanUpload({...query,uploadId:'../../evil'},'image/png',png),/Identificador/);
 assert.throws(()=>cleanUpload(query,'video/mp4',png),/contenido/);assert.throws(()=>byteRange('bytes=1-2,4-5',100),/inválido/);assert.throws(()=>byteRange('bytes=-0',100),/inválido/);assert.deepEqual(byteRange('bytes=0-999',100),{start:0,end:99});
 const temp=path.resolve(os.tmpdir()),dir=await fs.mkdtemp(path.join(temp,'sidea-evidence-test-'));
 const store=await createEvidenceStore({directory:dir,limits:{...EVIDENCE_LIMITS,sessionFiles:1}});const session={_id:randomUUID(),expiresAt:new Date(Date.now()+86400000)};
 t.after(async()=>{await store.close();if(!path.resolve(dir).startsWith(temp+path.sep)||!path.basename(dir).startsWith('sidea-evidence-test-'))throw Error('Unsafe temp');await fs.rm(dir,{recursive:true,force:true});});
 await store.put(cleanUpload(query,'image/png',png),png,session);await assert.rejects(()=>store.put(cleanUpload({...query,uploadId:randomUUID()},'image/png',png),png,session),/30 archivos/);
 const capacity=await createEvidenceStore({directory:dir,limits:{...EVIDENCE_LIMITS,totalBytes:png.length}});
 await assert.rejects(()=>capacity.put(cleanUpload({...query,uploadId:randomUUID()},'image/png',png),png,{...session,_id:randomUUID()}),e=>e.status===413&&/espacio para evidencias/.test(e.message));await capacity.close();
});
