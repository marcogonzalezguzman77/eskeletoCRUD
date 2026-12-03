import test from 'node:test';
import assert from 'node:assert/strict';
import {summary,toCSV,newDraft,upgradeDraft} from '../src/utils.js';
import {templates,seed} from '../shared/model.js';

test('El análisis solo consolida el esquema solicitado y excluye parciales de la media',()=>{
 const records=seed();const partial={...records[0],id:'partial-001',answers:{}};
 const result=summary(templates[0],[...records,partial]);
 assert.equal(result.rows.length,4);assert.equal(result.n,3);
 assert.equal(result.coverage,75);assert.equal(result.min,65);assert.equal(result.max,96.5);
 assert.equal(result.mean,(65+85.75+96.5)/3);
});
test('El CSV neutraliza fórmulas y escapa comillas y saltos de línea',()=>{
 const result=toCSV([['=SUM(A1:A2)','  @formula','Texto "entre comillas"','a\nb']]);
 assert.equal(result,'\uFEFF"\'=SUM(A1:A2)","\'  @formula","Texto ""entre comillas""","a\nb"');
});
test('Cada nuevo borrador tiene ID propio y respuestas independientes',()=>{
 const first=newDraft(),second=newDraft();assert.notEqual(first.id,second.id);
 first.answers.example={status:'pending'};assert.deepEqual(second.answers,{});assert.equal(first.revision,0);
});

test('Editar un registro anterior no le atribuye fuerza de tarea, fuerza, arma ni actividad ausentes',()=>{
 const legacy=structuredClone(seed()[0]);
 for(const key of ['taskForce','force','branch','activity'])delete legacy[key];
 const unchanged=structuredClone(legacy),edited=upgradeDraft(legacy);
 for(const key of ['taskForce','force','branch','activity'])assert.equal(edited[key],'');
 for(const key of ['id','templateId','unit','evaluator','exercise','date','revision'])assert.equal(edited[key],legacy[key]);
 assert.deepEqual(edited.answers,legacy.answers);
 assert.deepEqual(legacy,unchanged);
});

test('Los datos de contexto declarados se conservan y los valores de demostración se asignan solo al crear',()=>{
 const fresh=newDraft();
 for(const key of ['taskForce','force','branch','activity'])assert.ok(fresh[key]);
 const saved={...fresh,taskForce:'Fuerza de Tarea Conjunta Mixteca',force:'Guardia Nacional',branch:'Transmisiones',activity:'Actividad ficticia ya registrada',revision:2};
 const edited=upgradeDraft(saved);
 for(const key of ['taskForce','force','branch','activity'])assert.equal(edited[key],saved[key]);
 assert.equal(upgradeDraft({...saved,taskForce:''}).taskForce,'');
});
test('La fecha del borrador sigue el calendario local al cruzar la medianoche UTC',()=>{
 const previous=process.env.TZ;process.env.TZ='America/Mexico_City';
 try{
  assert.equal(newDraft(undefined,new Date('2026-12-03T03:30:00Z')).date,'2026-12-02');
  assert.equal(newDraft(undefined,new Date('2026-12-03T06:30:00Z')).date,'2026-12-03');
 }finally{if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous;}
});
