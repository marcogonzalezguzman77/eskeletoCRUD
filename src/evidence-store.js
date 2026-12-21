export const EVIDENCE_LIMITS={count:6,image:5*1024*1024,video:20*1024*1024,total:40*1024*1024};
export const EVIDENCE_TYPES=['image/jpeg','image/png','image/webp','video/mp4','video/webm'];
const DB_NAME='sidea-evidence-v1',STORE='files';

function openStore(){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(Error('Este navegador no permite conservar archivos en el dispositivo. Utilice un navegador compatible.'));return;}
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(Error('No se pudo abrir el almacenamiento de evidencias del dispositivo.'));
    request.onblocked=()=>reject(Error('Cierre las otras pestañas del aplicativo y vuelva a intentar.'));
  });
}
async function transact(mode,operation){
  const db=await openStore();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,mode);let value;
    const request=operation(tx.objectStore(STORE));
    request.onsuccess=()=>{value=request.result;};
    tx.oncomplete=()=>{db.close();resolve(value);};
    tx.onerror=tx.onabort=()=>{db.close();reject(Error('No se pudo conservar la evidencia. Revise el espacio disponible del dispositivo.'));};
  });
}
export const readEvidence=id=>transact('readonly',store=>store.get(id));
export const removeLocalEvidence=id=>transact('readwrite',store=>store.delete(id));
export function validateEvidenceSelection(files,existing=[]){
  if(existing.length+files.length>EVIDENCE_LIMITS.count)throw Error('Puede adjuntar hasta 6 imágenes o videos por evaluación.');
  for(const file of files){
    if(!EVIDENCE_TYPES.includes(file.type))throw Error(`${file.name}: utilice JPG, PNG, WebP, MP4 o WebM.`);
    const limit=file.type.startsWith('image/')?EVIDENCE_LIMITS.image:EVIDENCE_LIMITS.video;
    if(!file.size||file.size>limit)throw Error(`${file.name}: el límite es ${file.type.startsWith('image/')?'5':'20'} MB por archivo.`);
  }
  if([...existing,...files].reduce((total,item)=>total+Number(item.size||0),0)>EVIDENCE_LIMITS.total)throw Error('Las evidencias de una evaluación no deben exceder 40 MB en total.');
}
export async function stageEvidence(file,evaluationId,criterionId=''){
  const metadata={localId:crypto.randomUUID(),evaluationId,criterionId,name:file.name,mimeType:file.type,size:file.size,createdAt:new Date().toISOString()};
  await transact('readwrite',store=>store.put({id:metadata.localId,blob:file,metadata}));
  return metadata;
}
export async function uploadOperationEvidence(operation,onUpdate=()=>{},onProgress=()=>{}){
  let current=structuredClone(operation);
  current.evidenceLocalIds=[...new Set([...(current.evidenceLocalIds||[]),...(current.evaluation.pendingAttachments||[]).map(a=>a.localId)])];
  const pending=[...(current.evaluation.pendingAttachments||[])];
  for(let i=0;i<pending.length;i++){
    const item=pending[i],stored=await readEvidence(item.localId);
    if(!stored?.blob)throw Error(`No se encuentra «${item.name}» en este dispositivo. Conserve la operación pendiente y vuelva a adjuntar el archivo desde el dispositivo de origen.`);
    onProgress(`Enviando evidencia ${i+1} de ${pending.length}: ${item.name}`);
    const params=new URLSearchParams({evaluationId:current.evaluation.id,criterionId:item.criterionId||'',name:item.name,uploadId:item.localId});
    let response;
    try{response=await fetch('/api/evidence?'+params,{method:'POST',credentials:'same-origin',headers:{'Content-Type':item.mimeType,'X-Demo-Request':'1'},body:stored.blob});}
    catch{throw Error('Se interrumpió el envío de la evidencia. Los archivos permanecen en este dispositivo para reintentar.');}
    let result;try{result=await response.json();}catch{throw Error('No se recibió confirmación del archivo. Vuelva a sincronizar; se conserva el original.');}
    if(!response.ok)throw Error(result.error||'No se pudo enviar la evidencia.');
    if(!result.attachment?.id)throw Error('El servidor no devolvió un identificador de evidencia válido.');
    current={...current,evaluation:{...current.evaluation,attachments:[...(current.evaluation.attachments||[]).filter(a=>a.id!==result.attachment.id),result.attachment],pendingAttachments:(current.evaluation.pendingAttachments||[]).filter(a=>a.localId!==item.localId)}};
    await onUpdate(current);
  }
  return current;
}
export async function releaseOperationEvidence(operation){
  await Promise.allSettled((operation.evidenceLocalIds||[]).map(removeLocalEvidence));
}
export const evidencePayload=operation=>{
  const {pendingAttachments,...evaluation}=operation.evaluation;
  if(pendingAttachments?.length)throw Error('Hay evidencias pendientes de envío.');
  return {evaluation,baseRevision:operation.baseRevision,operationId:operation.operationId};
};
