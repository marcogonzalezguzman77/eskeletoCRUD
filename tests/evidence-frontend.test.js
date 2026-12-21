import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEvidenceSelection,evidencePayload,EVIDENCE_LIMITS} from '../src/evidence-store.js';
test('adjuntos del navegador: límites y payload sin referencias locales pendientes',()=>{
 const file=(name,type,size)=>({name,type,size});
 validateEvidenceSelection([file('observacion.png','image/png',1024)]);
 validateEvidenceSelection([file('practica.mp4','video/mp4',20*1024*1024)]);
 assert.throws(()=>validateEvidenceSelection([file('script.svg','image/svg+xml',10)]),/JPG/);
 assert.throws(()=>validateEvidenceSelection([file('vacio.png','image/png',0)]),/límite/);
 assert.throws(()=>validateEvidenceSelection([file('grande.jpg','image/jpeg',EVIDENCE_LIMITS.image+1)]),/5 MB/);
 assert.throws(()=>validateEvidenceSelection(Array.from({length:7},()=>file('a.png','image/png',1))),/6 imágenes/);
 assert.throws(()=>validateEvidenceSelection([file('a.mp4','video/mp4',20*1024*1024)],Array.from({length:2},()=>file('previo.mp4','video/mp4',15*1024*1024))),/40 MB/);
 assert.deepEqual(evidencePayload({operationId:'operation123',baseRevision:1,evidenceLocalIds:['a'],evaluation:{id:'eval123',attachments:[{id:'a'}],pendingAttachments:[]}}),{operationId:'operation123',baseRevision:1,evaluation:{id:'eval123',attachments:[{id:'a'}]}});
 assert.throws(()=>evidencePayload({evaluation:{pendingAttachments:[{localId:'a'}]}}),/pendientes/);
});
