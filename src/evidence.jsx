import React,{useEffect,useState} from 'react';
import {readEvidence,removeLocalEvidence,stageEvidence,validateEvidenceSelection} from './evidence-store.js';
import './evidence.css';

const sizeLabel=bytes=>bytes<1024*1024?`${Math.max(1,Math.round(bytes/1024))} KB`:`${(bytes/1024/1024).toLocaleString('es-MX',{maximumFractionDigits:1})} MB`;
function EvidenceCard({item,criteria,onRemove,disabled,reference=false}){
  const [source,setSource]=useState(''),[error,setError]=useState('');
  useEffect(()=>{
    let disposed=false,objectUrl;
    setError('');setSource('');
    if(item.localId){readEvidence(item.localId).then(file=>{if(disposed)return;if(!file?.blob){setError('Archivo no disponible en este dispositivo.');return;}objectUrl=URL.createObjectURL(file.blob);setSource(objectUrl);}).catch(e=>{if(!disposed)setError(e.message);});}
    else if(reference&&/^\/evidence-reference\/[a-zA-Z0-9._-]+$/.test(item.url||''))setSource(item.url);
    else if(!reference&&item.id)setSource('/api/evidence/'+encodeURIComponent(item.id));
    return()=>{disposed=true;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[item.id,item.localId,item.url,reference]);
  const isVideo=item.mimeType?.startsWith('video/');
  const criterion=criteria.find(c=>c.id===item.criterionId)?.label;
  return <article className="evidence-card">
    <div className="evidence-media">{error?<div className="evidence-unavailable">{error}</div>:source?isVideo?<video controls playsInline preload="metadata" src={source} aria-label={`Evidencia: ${item.name}`} onError={()=>setError('No se pudo reproducir este archivo. Puede descargarlo para revisarlo.')} />:<a href={source} target="_blank" rel="noreferrer"><img src={source} alt={`Evidencia: ${item.name}`} onError={()=>setError('No se pudo cargar la imagen. Revise la conexión o vuelva a sincronizar.')} /></a>:<span>Preparando vista previa…</span>}</div>
    <div className="evidence-card-content"><span className={'badge '+(item.localId?'amber':'green')}>{reference?'Referencia documental':item.localId?'En este dispositivo':'Guardado en servidor'}</span><h4>{item.name}</h4><p>{reference?item.caption:criterion||'Evidencia general de la evaluación'}</p>{!reference&&<small>{isVideo?'Video':'Imagen'} · {sizeLabel(item.size||0)}</small>}{reference&&<small>Imagen de referencia; no corresponde al registro evaluado.</small>}<div className="evidence-card-actions">{source&&<a href={source} download={item.name} target="_blank" rel="noreferrer">Abrir archivo</a>}{reference&&/^https:\/\//.test(item.sourceUrl||'')&&<a href={item.sourceUrl} target="_blank" rel="noreferrer">Fuente: {item.sourceName||'institucional'}</a>}{onRemove&&<button type="button" className="link" disabled={disabled} onClick={()=>onRemove(item)}>Quitar</button>}</div></div>
  </article>;
}
export function EvidenceGallery({attachments=[],pending=[],criteria=[],onRemove,disabled=false,reference=false,emptyText='Sin imágenes o videos adjuntos.'}){
  const all=[...attachments,...pending];
  return all.length?<div className="evidence-gallery">{all.map(item=><EvidenceCard key={item.id||item.localId} item={item} criteria={criteria} onRemove={onRemove} disabled={disabled} reference={reference}/>)}</div>:<p className="evidence-empty">{emptyText}</p>;
}
export function EvidenceManager({draft,setDraft,criteria,unavailable,onBusy,onNotice}){
  const [criterionId,setCriterionId]=useState(''),[working,setWorking]=useState(false),[message,setMessage]=useState('');
  const attachments=draft.attachments||[],pending=draft.pendingAttachments||[];
  async function add(event){
    const files=Array.from(event.target.files||[]);event.target.value='';if(!files.length)return;
    setMessage('');
    try{validateEvidenceSelection(files,[...attachments,...pending]);}catch(e){setMessage(e.message);return;}
    setWorking(true);onBusy(true);const added=[];
    try{
      for(const file of files)added.push(await stageEvidence(file,draft.id,criterionId));
      setDraft(previous=>previous.id===draft.id?{...previous,pendingAttachments:[...(previous.pendingAttachments||[]),...added]}:previous);
      setMessage(`${added.length===1?'Archivo conservado':'Archivos conservados'} en el dispositivo. ${unavailable?'Se enviarán al recuperar la conexión y sincronizar.':'Se enviarán al guardar la evaluación.'}`);
    }catch(e){await Promise.allSettled(added.map(item=>removeLocalEvidence(item.localId)));setMessage(e.message);onNotice(e.message);}
    finally{setWorking(false);onBusy(false);}
  }
  async function remove(item){
    if(item.localId){try{await removeLocalEvidence(item.localId);}catch(e){setMessage(e.message);return;}}
    setDraft(previous=>({...previous,attachments:(previous.attachments||[]).filter(a=>a.id!==item.id),pendingAttachments:(previous.pendingAttachments||[]).filter(a=>a.localId!==item.localId)}));
    setMessage('Archivo retirado de este borrador. Guarde la evaluación para confirmar los cambios.');
  }
  return <section className="panel evidence-panel" aria-labelledby="evidence-heading"><span className="eyebrow">RESPALDO DE LO OBSERVADO</span><div className="section-head"><div><h2 id="evidence-heading">Imágenes y video de la evaluación</h2><p>Adjunte la evidencia y relacione cada archivo con el criterio que respalda.</p></div><span className="badge">{attachments.length+pending.length} / 6 archivos</span></div><div className="evidence-upload"><label className="field">Criterio que respalda el archivo<select value={criterionId} disabled={working} onChange={e=>setCriterionId(e.target.value)}><option value="">Evidencia general de la evaluación</option>{criteria.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label><label className="field evidence-file">Seleccionar imágenes o video<input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,.jpg,.jpeg,.png,.webp,.mp4,.webm" disabled={working||attachments.length+pending.length>=6} onChange={add}/><small>Imágenes JPG, PNG o WebP: hasta 5 MB. Video MP4 o WebM: hasta 20 MB. Máximo 40 MB por evaluación.</small></label></div>{working&&<p className="evidence-notice" role="status">Conservando archivos en el dispositivo…</p>}{message&&<p className="evidence-notice" role="status">{message}</p>}<EvidenceGallery attachments={attachments} pending={pending} criteria={criteria} onRemove={remove} disabled={working} emptyText="Aún no se han adjuntado archivos. Las observaciones escritas se conservan por separado."/><p className="caption">{unavailable?'Sin envío: los archivos quedan en este dispositivo hasta sincronizar.':'Los archivos se envían junto con la evaluación al guardar.'} Conserve los originales hasta recibir la confirmación del servidor.</p></section>;
}
