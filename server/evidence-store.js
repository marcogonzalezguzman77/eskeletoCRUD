import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {GridFSBucket} from 'mongodb';
import {createHash} from 'node:crypto';
import {EVIDENCE_LIMITS,EVIDENCE_TYPES,evidenceLimit,validEvidenceId} from '../shared/evidence.js';

const failure=(status,message)=>Object.assign(new Error(message),{status});
const recordId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(id);
export function cleanUpload(query,type,bytes){
 if(!validEvidenceId(query.uploadId)||!recordId(query.evaluationId))throw failure(400,'Identificador de evidencia o evaluación inválido.');
 if(typeof query.name!=='string'||!query.name.trim()||query.name.length>180||/[\x00-\x1f\x7f]/.test(query.name))throw failure(400,'El nombre de archivo no es válido.');
 if(query.criterionId!==undefined&&(typeof query.criterionId!=='string'||!/^([a-z0-9-]{1,40})?$/.test(query.criterionId)))throw failure(400,'Criterio de evidencia inválido.');
 if(!EVIDENCE_TYPES.includes(type))throw failure(415,'Use imágenes JPG, PNG o WebP; o videos MP4 o WebM.');
 if(!Buffer.isBuffer(bytes)||!bytes.length)throw failure(400,'El archivo está vacío.');
 if(bytes.length>evidenceLimit(type))throw failure(413,'La imagen puede ocupar hasta 5 MB y el video hasta 20 MB.');
 const matches={
  'image/jpeg':()=>bytes.length>=4&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff,
  'image/png':()=>bytes.length>=24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.toString('ascii',12,16)==='IHDR',
  'image/webp':()=>bytes.length>=16&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP',
  'video/mp4':()=>bytes.length>=24&&bytes.toString('ascii',4,8)==='ftyp'&&bytes.readUInt32BE(0)>=16&&bytes.readUInt32BE(0)<=bytes.length&&['isom','iso2','iso3','iso4','iso5','iso6','mp41','mp42','avc1','M4V ','dash','MSNV'].includes(bytes.toString('ascii',8,12)),
  'video/webm':()=>bytes.length>=12&&bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]))&&bytes.subarray(4,Math.min(bytes.length,512)).includes(Buffer.from('webm'))
 };
 if(!matches[type]())throw failure(415,'El contenido del archivo no corresponde al formato indicado.');
 const extension={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','video/mp4':'.mp4','video/webm':'.webm'}[type];
 let name=query.name.split(/[\\/]/).pop().replace(/[<>:"|?*]/g,'_').trim();
 name=name.replace(/\.[^.]*$/,'').slice(0,145)||'evidencia';
 return{id:query.uploadId,evaluationId:query.evaluationId,criterionId:query.criterionId||'',name:name+extension,mimeType:type,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
export function publicEvidence(m){return{id:m.id,evaluationId:m.evaluationId,criterionId:m.criterionId,name:m.name,mimeType:m.mimeType,size:m.size,createdAt:m.createdAt,url:'/api/evidence/'+m.id};}
export function byteRange(value,size){
 if(!value)return null;
 const match=/^bytes=(\d*)-(\d*)$/.exec(value);
 if(!match||(!match[1]&&!match[2]))throw failure(416,'Intervalo de video inválido.');
 let start,end;
 if(!match[1]){const count=Number(match[2]);if(!Number.isSafeInteger(count)||count<=0)throw failure(416,'Intervalo de video inválido.');start=Math.max(0,size-count);end=size-1;}
 else{start=Number(match[1]);end=match[2]?Number(match[2]):size-1;}
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)throw failure(416,'Intervalo de video inválido.');
 return{start,end:Math.min(end,size-1)};
}

export async function createEvidenceStore({db,directory,limits=EVIDENCE_LIMITS}){
 const bucket=db?new GridFSBucket(db,{bucketName:'evidence'}):null;
 const collection=db?.collection('evidence.files');
 const local=new Map();
 if(collection)await collection.createIndex({'metadata.sessionId':1,'metadata.evaluationId':1});
 else{await fs.mkdir(directory,{recursive:true});for(const name of await fs.readdir(directory)){if(!name.endsWith('.json'))continue;const id=name.slice(0,-5);if(!validEvidenceId(id))continue;const meta=JSON.parse(await fs.readFile(path.join(directory,name),'utf8'));if(meta.id===id)local.set(id,meta);}}
 const get=async id=>{if(!validEvidenceId(id))return null;return collection?(await collection.findOne({_id:id}))?.metadata??null:local.get(id)??null;};
 const list=async query=>collection?(await collection.find(Object.fromEntries(Object.entries(query).map(([k,v])=>['metadata.'+k,v]))).toArray()).map(f=>f.metadata):[...local.values()].filter(m=>Object.entries(query).every(([k,v])=>m[k]===v));
 const remove=async id=>{if(!validEvidenceId(id))return;if(bucket)await bucket.delete(id);else{await fs.rm(path.join(directory,id+'.bin'),{force:true});await fs.rm(path.join(directory,id+'.json'),{force:true});local.delete(id);}};
 let writeChain=Promise.resolve(),lastSweep=0;
 const serialized=fn=>{const work=writeChain.catch(()=>{}).then(fn);writeChain=work;return work;};
 async function sweep(){const now=Date.now();if(now-lastSweep<300000)return;const expired=collection?(await collection.find({'metadata.expiresAt':{$lte:new Date(now)}}).toArray()).map(f=>f.metadata):[...local.values()].filter(m=>new Date(m.expiresAt).getTime()<=now);for(const m of expired)await remove(m.id);lastSweep=now;}
 async function put(meta,bytes,session){return serialized(async()=>{
  await sweep();const existing=await get(meta.id);
  if(existing){if(existing.sessionId!==session._id||['evaluationId','criterionId','name','mimeType','sha256'].some(k=>existing[k]!==meta[k]))throw failure(409,'El identificador del archivo ya se utilizó con otro contenido.');return publicEvidence(existing);}
  const all=await list({}),owned=all.filter(m=>m.sessionId===session._id),evaluation=owned.filter(m=>m.evaluationId===meta.evaluationId);
  const sum=items=>items.reduce((n,m)=>n+m.size,0);
  // Allow replacement uploads before the evaluation commit; final references remain capped at six.
  if(evaluation.length>=limits.files*2||sum(evaluation)+meta.size>limits.evaluationBytes*2)throw failure(413,'Hay demasiados archivos pendientes. Guarde la evaluación retirando los que ya no necesita antes de adjuntar otros.');
  if(owned.length>=limits.sessionFiles||sum(owned)+meta.size>limits.sessionBytes)throw failure(413,'Se alcanzó el espacio de archivos de esta sesión (30 archivos o 60 MB).');
  if(all.length>=limits.totalFiles||sum(all)+meta.size>limits.totalBytes)throw failure(413,'El espacio para evidencias está completo. Conserve el archivo en su dispositivo.');
  const stored={...meta,sessionId:session._id,createdAt:new Date().toISOString(),expiresAt:new Date(session.expiresAt)};
  if(bucket){const stream=bucket.openUploadStreamWithId(meta.id,meta.name,{metadata:stored});try{await pipeline(Readable.from(bytes),stream);}catch(e){await bucket.delete(meta.id).catch(()=>{});throw e;}}
  else{const bin=path.join(directory,meta.id+'.bin'),json=path.join(directory,meta.id+'.json');try{await fs.writeFile(bin,bytes,{flag:'wx'});await fs.writeFile(json,JSON.stringify(stored),{flag:'wx'});local.set(meta.id,stored);}catch(e){await fs.rm(bin,{force:true});await fs.rm(json,{force:true});throw e;}}
  return publicEvidence(stored);
 });}
 async function resolve(items,sessionId,evaluationId,criteria){
  const result=[];for(const item of items){const m=await get(item.id);if(!m||m.sessionId!==sessionId||m.evaluationId!==evaluationId||new Date(m.expiresAt)<new Date())throw failure(400,'Un archivo no está disponible para esta evaluación. Adjunte nuevamente la evidencia.');if(m.criterionId&&!criteria.some(c=>c.id===m.criterionId))throw failure(400,'El criterio del archivo no pertenece al esquema de evaluación.');result.push(publicEvidence(m));}if(result.reduce((n,m)=>n+m.size,0)>limits.evaluationBytes)throw failure(413,'La evaluación admite hasta 40 MB de evidencias en total.');return result;
 }
 const stream=(id,range)=>bucket?bucket.openDownloadStream(id,range?{start:range.start,end:range.end+1}:{}):createReadStream(path.join(directory,id+'.bin'),range?{start:range.start,end:range.end}:{});
 return{get,put,resolve,stream,remove,close:()=>writeChain.catch(()=>{}),sweep:()=>serialized(sweep)};
}
