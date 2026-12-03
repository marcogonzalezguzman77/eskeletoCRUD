import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {IncomingMessage,ServerResponse} from 'node:http';
import {PassThrough} from 'node:stream';
import {randomUUID} from 'node:crypto';
import {createDemoApp} from '../server/index.js';
import {seed,templates} from '../shared/model.js';

// Exercises Express and its real middleware in process; no network socket is opened.
function inject(app,{route,method,headers,body}){return new Promise((resolve,reject)=>{
 const socket=new PassThrough();socket.remoteAddress='127.0.0.1';
 const req=new IncomingMessage(socket);req.method=method;req.url='/api/'+route;req.headers=Object.fromEntries(Object.entries(headers).map(([k,v])=>[k.toLowerCase(),String(v)]));
 const bytes=body===undefined?null:Buffer.from(body);if(bytes)req.headers['content-length']=String(bytes.length);
 const res=new ServerResponse(req),chunks=[];let done=false;const timeout=setTimeout(()=>reject(Error('La solicitud en proceso no finalizó.')),5000);
 res.write=chunk=>{if(chunk)chunks.push(Buffer.from(chunk));return true;};
 res.end=chunk=>{if(done)return res;done=true;clearTimeout(timeout);if(chunk)chunks.push(Buffer.from(chunk));try{resolve({status:res.statusCode,data:JSON.parse(Buffer.concat(chunks).toString('utf8')),headers:new Headers(Object.entries(res.getHeaders()).map(([k,v])=>[k,String(v)]))});}catch(e){reject(e);}socket.destroy();return res;};
 req.on('error',reject);app(req,res);if(bytes)req.push(bytes);req.push(null);
});}

test('API en proceso: sesiones, persistencia, validación, idempotencia y conflictos',async t=>{
 const tmpRoot=path.resolve(os.tmpdir()),dir=await fs.mkdtemp(path.join(tmpRoot,'cna-api-test-'));
 const options={fileStore:true,mongoUri:'',production:false,secret:'demo-test-secret-with-more-than-32-characters',dataFile:path.join(dir,'demo.json'),rateLimit:500};
 let demo=await createDemoApp(options);
 const cookies={};
 async function request(route,{actor='a',method='GET',body,raw,headers={}}={}){const response=await inject(demo.app,{route,method,headers:{...(cookies[actor]?{Cookie:cookies[actor]}:{}),...(method!=='GET'?{'Content-Type':'application/json','X-Demo-Request':'1'}:{}),...headers},...(method!=='GET'?{body:raw??JSON.stringify(body)}:{})});const set=response.headers.get('set-cookie');if(set)cookies[actor]=set.split(';')[0];return response;}
 t.after(async()=>{await demo.close();const target=path.resolve(dir);if(!target.startsWith(tmpRoot+path.sep)||!path.basename(target).startsWith('cna-api-test-'))throw Error('Ruta temporal insegura.');await fs.rm(target,{recursive:true,force:true});});
 const initial=await request('state'),other=await request('state',{actor:'b'});assert.equal(initial.status,200);assert.equal(initial.data.evaluations.length,12);assert.equal(other.status,200);assert.notEqual(cookies.a,cookies.b);assert.match(initial.headers.get('set-cookie'),/HttpOnly/);assert.match(initial.headers.get('set-cookie'),/SameSite=Strict/);assert.equal(initial.headers.get('cache-control'),'no-store');assert.equal(initial.data._id,undefined);
 const e={...seed()[0],id:randomUUID(),evaluator:'Evaluador aislado A',_id:'not-allowed',result:{score:100}},operationId=randomUUID();
 const payload={evaluation:e,baseRevision:0,operationId};
 let r=await request('evaluations',{method:'POST',body:payload});assert.equal(r.status,200);const saved=r.data.evaluations.find(x=>x.id===e.id);assert.equal(saved.revision,1);assert.equal(saved.result.score,65);assert.equal(saved._id,undefined);assert.equal(saved.synthetic,true);
 r=await request('evaluations',{method:'POST',body:payload});assert.equal(r.status,200);assert.equal(r.data.duplicate,true);assert.equal(r.data.evaluations.filter(x=>x.id===e.id).length,1);assert.equal(r.data.audit.length,1);
 r=await request('evaluations',{method:'POST',body:{...payload,evaluation:{...e,unit:'Otro contenido'}}});assert.equal(r.status,409);
 r=await request('evaluations',{method:'POST',body:{...payload,operationId:randomUUID()}});assert.equal(r.status,409);
 r=await request('state',{actor:'b'});assert.equal(r.data.evaluations.some(x=>x.id===e.id),false);assert.equal(r.data.audit.length,0);
 const update={evaluation:{...e,action:'Acuerdo de prueba'},baseRevision:1,operationId:randomUUID()};
 const parallel=await Promise.all([request('evaluations',{method:'POST',body:update}),request('evaluations',{method:'POST',body:update})]);assert.ok(parallel.every(x=>x.status===200));assert.equal(parallel.filter(x=>x.data.duplicate).length,1);
 r=await request('state');assert.equal(r.data.evaluations.find(x=>x.id===e.id).revision,2);assert.equal(r.data.audit.length,2);
 const invalid=structuredClone(e);invalid.answers.i1.value=999;r=await request('evaluations',{method:'POST',body:{evaluation:invalid,operationId:randomUUID(),baseRevision:2}});assert.equal(r.status,400);
 r=await request('evaluations',{method:'POST',body:{...payload,baseRevision:'2',operationId:randomUUID()}});assert.equal(r.status,400);
 r=await request('evaluations',{method:'POST',raw:'{bad'});assert.equal(r.status,400);assert.equal(r.data.error,'JSON inválido.');
 r=await request('evaluations',{method:'POST',body:payload,headers:{'X-Demo-Request':''}});assert.equal(r.status,403);
 r=await request('evaluations',{method:'POST',body:payload,headers:{'Sec-Fetch-Site':'cross-site'}});assert.equal(r.status,403);
 r=await request('unknown');assert.equal(r.status,404);
 const schema={...structuredClone(templates[0]),id:'new-template-v2',version:2,status:'Oficial',privateField:'discard'};
 r=await request('templates',{method:'POST',body:schema});assert.equal(r.status,200);const added=r.data.templates.find(x=>x.id===schema.id);assert.equal(added.privateField,undefined);assert.match(added.status,/pendiente/);
 r=await request('templates',{method:'POST',body:schema});assert.equal(r.status,409);
 r=await request('state',{actor:'b'});assert.equal(r.data.templates.some(x=>x.id===schema.id),false);
 r=await request('state',{actor:'tampered',headers:{Cookie:'cna_demo=aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.'+'g'.repeat(64)}});assert.equal(r.status,200);assert.equal(r.data.evaluations.length,12);
 r=await request('evaluations',{method:'POST',raw:JSON.stringify({padding:'x'.repeat(140000)})});assert.equal(r.status,413);
 await demo.close();demo=await createDemoApp(options);
 r=await request('state');assert.equal(r.data.evaluations.find(x=>x.id===e.id).revision,2);assert.equal(r.data.templates.some(x=>x.id===schema.id),true);
});

test('la nube no puede presentarse como MERN usando archivo local',async()=>{
 await assert.rejects(()=>createDemoApp({production:true,mongoUri:'',fileStore:true,secret:'x'.repeat(32)}),/MONGODB_URI/);
 await assert.rejects(()=>createDemoApp({production:true,mongoUri:'',secret:'short'}),/32/);
 await assert.rejects(()=>createDemoApp({production:false,mongoUri:'',fileStore:false}),/MONGODB_URI/);
});
