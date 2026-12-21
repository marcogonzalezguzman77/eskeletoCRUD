import express from 'express';
import {MongoClient} from 'mongodb';
import {randomUUID,randomBytes,createHmac,timingSafeEqual,createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {templates,seed,comparisonSeed,ValidationError,cleanTemplate,cleanEvaluation,calculate} from '../shared/model.js';
import {createEvidenceStore,cleanUpload,publicEvidence,byteRange} from './evidence-store.js';
import {EVIDENCE_TYPES,evidenceLimit} from '../shared/evidence.js';
import {referenceEvidenceByRecord} from '../shared/reference-evidence.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cookieName='cna_demo';
const conflict=message=>Object.assign(new Error(message),{status:409});
const error=(status,message)=>Object.assign(new Error(message),{status});

/** Isolated demonstration app; this is not institutional authentication. */
export async function createDemoApp(options={}){
 const production=options.production??(process.env.NODE_ENV==='production');
 const mongoUri=options.mongoUri??process.env.MONGODB_URI;
 const local=options.fileStore??(process.env.DEMO_FILE_STORE==='true');
 const secret=options.secret??process.env.SESSION_SECRET??(production?null:randomBytes(32).toString('hex'));
 if(!secret||typeof secret!=='string'||secret.length<32)throw Error('SESSION_SECRET debe contener al menos 32 caracteres.');
 if(production&&!mongoUri)throw Error('La demo en producción requiere MONGODB_URI; no se permite un archivo efímero como base.');
 if(!mongoUri&&!local)throw Error('Configure MONGODB_URI. Para pruebas locales explícitas use DEMO_FILE_STORE=true.');
 let client,db;
 if(mongoUri){client=new MongoClient(mongoUri,{serverSelectionTimeoutMS:10000});await client.connect();db=client.db(options.database??process.env.MONGODB_DATABASE??'adiestramiento_demo');await db.collection('sessions').createIndex({expiresAt:1},{expireAfterSeconds:0});}
 const file=options.dataFile??path.join(root,'data','demo.json');
 const evidence=await createEvidenceStore({db,directory:options.evidenceDirectory??path.join(path.dirname(file),'evidence'),limits:options.evidenceLimits});
 await evidence.sweep();
 const evidenceSweep=setInterval(()=>evidence.sweep().catch(()=>console.error('No se pudo depurar evidencia vencida.')),300000);evidenceSweep.unref();
 let sessions=Object.create(null),saveChain=Promise.resolve();
 if(!db){try{const existing=JSON.parse(await fs.readFile(file,'utf8'));if(!existing||typeof existing!=='object'||Array.isArray(existing))throw Error('Almacén local inválido.');sessions=Object.assign(Object.create(null),existing);}catch(e){if(e.code!=='ENOENT')throw e;}}
 const load=async id=>{const s=db?await db.collection('sessions').findOne({_id:id}):sessions[id];return s?structuredClone(s):null;};
 const save=async(s,expected=null)=>{
  const stored={...s,writeRevision:expected===null?0:expected+1};
  if(db){if(expected===null)await db.collection('sessions').insertOne(stored);else{const updated=await db.collection('sessions').replaceOne({_id:s._id,writeRevision:expected},stored);if(updated.matchedCount!==1)throw conflict('El expediente cambió en otra solicitud. Conserve el borrador, actualice y vuelva a revisar.');}}
  else{
   const work=saveChain.catch(()=>{}).then(async()=>{
    if(expected!==null&&(sessions[s._id]?.writeRevision??0)!==expected)throw conflict('El expediente cambió. Conserve el borrador y actualice.');
    const next={...sessions,[stored._id]:stored};
    for(const[k,v]of Object.entries(next))if(new Date(v.expiresAt)<new Date())delete next[k];
    await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file+'.tmp',JSON.stringify(next));await fs.rename(file+'.tmp',file);sessions=Object.assign(Object.create(null),next);
   });saveChain=work;await work;
  }
  return stored;
 };
 const mac=id=>createHmac('sha256',secret).update(id).digest('hex');
 const verify=token=>{const match=/^([a-f0-9-]{36})\.([a-f0-9]{64})$/.exec(token||'');if(!match)return null;return timingSafeEqual(Buffer.from(mac(match[1]),'hex'),Buffer.from(match[2],'hex'))?match[1]:null;};
 const app=express();app.disable('x-powered-by');app.set('trust proxy',production?1:false);
 app.use((req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'"});if(production)res.set('Strict-Transport-Security','max-age=31536000');next();});
 app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');next();});
 app.use((req,res,next)=>req.path==='/api/evidence'?next():express.json({limit:'128kb',strict:true})(req,res,next));
 app.get('/api/health',(req,res)=>res.json({ok:true,storage:db?'MongoDB':'Archivo local explícito',demo:true}));
 const rates=new Map();app.use('/api',(req,res,next)=>{const key=req.ip,now=Date.now();let r=rates.get(key);if(!r||r.until<now)rates.set(key,r={until:now+60000,count:0});if(++r.count>(options.rateLimit??180)){res.set('Retry-After','60');return next(error(429,'Espere un minuto antes de continuar.'));}if(rates.size>5000)for(const[k,v]of rates)if(v.until<now)rates.delete(k);next();});
 app.use('/api',async(req,res,next)=>{try{
  if(req.method!=='GET'&&(req.get('x-demo-request')!=='1'||req.get('sec-fetch-site')==='cross-site'))throw error(403,'Solicitud no autorizada.');
  const token=req.headers.cookie?.split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  let id=verify(token),s=id?await load(id):null;
  if((req.path==='/evidence'||req.path.startsWith('/evidence/'))&&(!s||new Date(s.expiresAt)<new Date()))throw error(401,'Abra el aplicativo y vuelva a entrar antes de consultar o adjuntar archivos.');
  if(!s||new Date(s.expiresAt)<new Date()){
   id=randomUUID();s={_id:id,expiresAt:new Date(Date.now()+7*86400000),templates:structuredClone(templates),evaluations:seed(),audit:[],operations:[],writeRevision:0};
   await save(s);res.cookie(cookieName,id+'.'+mac(id),{httpOnly:true,sameSite:'strict',secure:production,maxAge:7*86400000,path:'/'});
  }
  req.demo=s;next();
 }catch(e){next(e);}});
 const view=s=>({templates:s.templates,evaluations:s.evaluations.map(e=>referenceEvidenceByRecord[e.id]?{...e,referenceEvidence:referenceEvidenceByRecord[e.id]}:e),audit:s.audit,storage:db?'MongoDB':'Archivo local explícito',notice:'Registro y seguimiento del adiestramiento.'});
 app.get('/api/state',(req,res)=>res.json(view(req.demo)));
 const locks=new Map();async function exclusive(id,fn){const previous=locks.get(id)||Promise.resolve();let release;const current=new Promise(r=>release=r);locks.set(id,current);await previous;try{return await fn();}finally{release();if(locks.get(id)===current)locks.delete(id);}}
 const getCurrent=async req=>{const s=await load(req.demo._id);if(!s||new Date(s.expiresAt)<new Date())throw error(401,'La sesión venció. Exporte el borrador antes de actualizar.');return s;};
 let activeUploads=0;
 const uploadRates=new Map();
 app.post('/api/evidence',(req,res,next)=>{
  const type=req.get('content-type')?.split(';')[0].toLowerCase();
  if(!EVIDENCE_TYPES.includes(type))return next(error(415,'Use imágenes JPG, PNG o WebP; o videos MP4 o WebM.'));
  if(req.get('content-encoding')&&req.get('content-encoding')!=='identity')return next(error(415,'Envíe el archivo sin compresión adicional.'));
  const length=Number(req.get('content-length'));if(Number.isFinite(length)&&length>evidenceLimit(type))return next(error(413,'La imagen puede ocupar hasta 5 MB y el video hasta 20 MB.'));
  const now=Date.now(),key=req.demo._id;let count=uploadRates.get(key);if(!count||count.until<now)uploadRates.set(key,count={until:now+60000,n:0});
  if(++count.n>20||activeUploads>=4){res.set('Retry-After','60');return next(error(429,'Espere un momento antes de adjuntar más archivos.'));}
  if(uploadRates.size>5000)for(const[k,v]of uploadRates)if(v.until<now)uploadRates.delete(k);
  activeUploads++;let released=false;const release=()=>{if(!released){released=true;activeUploads--;}};res.once('finish',release);res.once('close',release);
  express.raw({type:()=>true,limit:evidenceLimit(type),inflate:false})(req,res,next);
 },async(req,res,next)=>{try{
  const current=await getCurrent(req),meta=cleanUpload(req.query,req.get('content-type').split(';')[0].toLowerCase(),req.body);
  const attachment=await evidence.put(meta,req.body,current);res.status(201).json({attachment});
 }catch(e){next(e);}});
 app.get('/api/evidence/:id',async(req,res,next)=>{try{
  const meta=await evidence.get(req.params.id);if(!meta||meta.sessionId!==req.demo._id||new Date(meta.expiresAt)<new Date())throw error(404,'Archivo no disponible.');
  let range;try{range=byteRange(req.get('range'),meta.size);}catch(e){res.set('Content-Range',`bytes */${meta.size}`);throw e;}
  res.set({'Content-Type':meta.mimeType,'Content-Disposition':`inline; filename*=UTF-8''${encodeURIComponent(meta.name)}`,'Accept-Ranges':'bytes','Cross-Origin-Resource-Policy':'same-origin','Content-Length':String(range?range.end-range.start+1:meta.size)});
  if(range){res.status(206);res.set('Content-Range',`bytes ${range.start}-${range.end}/${meta.size}`);}
  if(req.method==='HEAD')return res.end();
  const stream=evidence.stream(meta.id,range);stream.on('error',e=>res.headersSent?res.destroy():next(e));res.on('close',()=>stream.destroy());stream.pipe(res);
 }catch(e){next(e);}});
 app.delete('/api/evidence/:id',async(req,res,next)=>{try{await exclusive(req.demo._id,async()=>{
  const s=await getCurrent(req),meta=await evidence.get(req.params.id);if(!meta||meta.sessionId!==s._id)throw error(404,'Archivo no disponible.');
  if(s.evaluations.some(e=>e.attachments?.some(a=>a.id===meta.id)))throw conflict('El archivo forma parte de un expediente. Quite su referencia al editar la evaluación.');
  await evidence.remove(meta.id);res.json({removed:true});
 });}catch(e){next(e);}});
 app.post('/api/demo-scenarios',async(req,res,next)=>{try{await exclusive(req.demo._id,async()=>{
  const s=await getCurrent(req),template=templates.find(t=>t.id==='prep-comun-v1');
  const existing=s.templates.find(t=>t.id===template.id);
  if(existing&&JSON.stringify(cleanTemplate(existing))!==JSON.stringify(cleanTemplate(template)))throw conflict('Ese ID de esquema ya tiene otro contenido. Se conservó su versión; no se agregó el conjunto de evaluaciones.');
  const additions=comparisonSeed().filter(e=>!s.evaluations.some(old=>old.id===e.id));
  if(!additions.length&&existing)return res.json({...view(s),duplicate:true,added:0});
  if(s.evaluations.length+additions.length>100)throw new ValidationError('El caso completo excedería el límite de 100 registros. Se conservaron sus evaluaciones sin cambios.');
  if(!existing){if(s.templates.length>=20)throw new ValidationError('Se alcanzó el límite de 20 esquemas.');s.templates.push(structuredClone(template));}
  for(const e of additions){e.result=calculate(template,e.answers);s.evaluations.push(e);}
  s.audit.unshift({at:new Date().toISOString(),actor:'Coordinación de evaluación',action:`Agregó ${additions.length} registros para la comparación`,record:'comparacion-v1',revision:1});s.audit=s.audit.slice(0,200);
  const stored=await save(s,s.writeRevision??0);res.json({...view(stored),added:additions.length});
 });}catch(e){next(e);}});
 app.post('/api/evaluations',async(req,res,next)=>{try{await exclusive(req.demo._id,async()=>{
  const s=await getCurrent(req),{evaluation:e,operationId,baseRevision=0}=req.body||{};
  if(typeof operationId!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(operationId)||!Number.isSafeInteger(baseRevision)||baseRevision<0)throw new ValidationError('Operación o revisión inválida.');
  const t=s.templates.find(t=>t.id===e?.templateId);if(!t)throw new ValidationError('Esquema no disponible.');
  const clean=cleanEvaluation(e,t),digest=createHash('sha256').update(JSON.stringify({evaluation:clean,baseRevision})).digest('hex');
  const previous=s.operations.find(x=>typeof x==='object'&&x.id===operationId);
  if(previous){
   let oldFormatMatches=false;
   // Keep idempotent retries of offline requests saved before the new context fields.
   if(!['templateVersion','taskForce','force','branch','component','trainingLevel','activity'].some(k=>Object.hasOwn(e,k))){
    const legacy={id:clean.id,templateId:clean.templateId};for(const k of ['evaluator','unit','phase','echelon','date','company','section','platoon','person','exercise','action','owner','due'])legacy[k]=clean[k];legacy.answers=clean.answers;
    oldFormatMatches=previous.digest===createHash('sha256').update(JSON.stringify({evaluation:legacy,baseRevision})).digest('hex');
   }
   if(previous.digest!==digest&&!oldFormatMatches)throw conflict('El identificador de operación ya fue usado con otro contenido.');return res.json({...view(s),duplicate:true});
  }
  if(s.operations.includes(operationId))throw conflict('Operación antigua ya registrada. Actualice antes de reintentar.');
  const idx=s.evaluations.findIndex(x=>x.id===clean.id),old=s.evaluations[idx];
  if((old?.revision||0)!==baseRevision)throw conflict('Conflicto de versión. Exporte su borrador y revise el registro del servidor antes de sustituirlo.');
  if(old&&old.templateId!==clean.templateId)throw conflict('Un registro existente conserva su esquema. Cree otra evaluación para cambiar de instrumento.');
  if(idx<0&&s.evaluations.length>=100)throw new ValidationError('Límite de 100 registros por sesión.');
  if(e.attachments===undefined&&old?.attachments)clean.attachments=old.attachments;
  else if(clean.attachments!==undefined)clean.attachments=await evidence.resolve(clean.attachments,s._id,clean.id,t.criteria);
  clean.revision=(old?.revision||0)+1;clean.createdAt=old?.createdAt||new Date().toISOString();clean.updatedAt=new Date().toISOString();clean.synthetic=true;clean.result=calculate(t,clean.answers);
  if(idx>=0)s.evaluations[idx]=clean;else s.evaluations.unshift(clean);
  s.operations.push({id:operationId,digest});s.operations=s.operations.slice(-1000);
  s.audit.unshift({at:clean.updatedAt,actor:clean.evaluator,action:old?'Actualizó evaluación':'Registró evaluación',record:clean.id,revision:clean.revision});s.audit=s.audit.slice(0,200);
  const stored=await save(s,s.writeRevision??0);
  for(const previous of old?.attachments??[])if(!clean.attachments?.some(a=>a.id===previous.id))await evidence.remove(previous.id).catch(()=>console.error('No se pudo retirar un adjunto sustituido.'));
  res.json(view(stored));
 });}catch(e){next(e);}});
 app.post('/api/templates',async(req,res,next)=>{try{await exclusive(req.demo._id,async()=>{
  const s=await getCurrent(req),t=cleanTemplate(req.body);
  if(s.templates.some(x=>x.id===t.id))throw conflict('ID existente. Cree otro ID y una nueva versión; las versiones publicadas se conservan.');
  if(s.templates.length>=20)throw new ValidationError('Se alcanzó el límite de 20 esquemas.');
  s.templates.push({...t,status:'Importado · pendiente de validación institucional'});
  s.audit.unshift({at:new Date().toISOString(),actor:'Administrador de esquemas',action:'Importó versión de esquema',record:t.id,revision:t.version});s.audit=s.audit.slice(0,200);
  const stored=await save(s,s.writeRevision??0);res.json(view(stored));
 });}catch(e){next(e);}});
 app.use('/api',(req,res)=>res.status(404).json({error:'Ruta de API no disponible.'}));
 app.use(express.static(path.join(root,'dist'),{index:'index.html'}));app.get('*',(req,res)=>res.sendFile(path.join(root,'dist','index.html')));
 app.use((e,req,res,next)=>{const status=e.type==='entity.too.large'?413:e.type==='entity.parse.failed'?400:e.status||500;const safe=status>=400&&status<500;const message=e.type==='entity.parse.failed'?'JSON inválido.':e.type==='entity.too.large'?'La solicitud excede el tamaño permitido.':safe?e.message:'No se pudo completar la operación. Conserve el borrador y vuelva a intentar.';res.status(safe?status:500).json({error:message});if(!safe)console.error('Error de servicio:',e.name);});
 return{app,storage:db?'MongoDB':'Archivo local explícito',close:async()=>{clearInterval(evidenceSweep);await saveChain.catch(()=>{});await evidence.close();await client?.close();}};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const demo=await createDemoApp(),port=Number(process.env.PORT||4180);
 const server=demo.app.listen(port,process.env.HOST||'0.0.0.0',()=>console.log('CNA demo http://localhost:'+port+' · '+demo.storage));
 const stop=()=>server.close(async()=>{await demo.close();process.exit(0);});process.on('SIGTERM',stop);process.on('SIGINT',stop);
}
