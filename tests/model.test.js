import test from 'node:test';
import assert from 'node:assert/strict';
import {templates,seed,calculate,validateTemplate,validateEvaluation,cleanTemplate,cleanEvaluation,ValidationError} from '../shared/model.js';
const t=templates[0],example=()=>structuredClone(seed()[0]);

test('el cálculo ponderado conserva los resultados de referencia',()=>{
 const e=seed().slice(0,3);assert.deepEqual(e.map(e=>calculate(t,e.answers).score),[65,85.75,96.5]);
 for(const x of e){const r=calculate(t,x.answers);assert.equal(r.coverage,100);assert.equal(r.complete,true);}
});
test('un solo criterio favorable produce resultado parcial, no conclusión',()=>{
 const r=calculate(t,{i1:{status:'observed',value:4,note:'Observación ficticia verificada.'}});
 assert.equal(r.score,100);assert.equal(r.coverage,25);assert.equal(r.complete,false);assert.match(r.status,/Parcial/);
});
test('no aplica requiere justificación y cambia el denominador sin convertirlo en cero',()=>{
 const e=example();e.answers.i1={status:'na',note:'No incluido en el objetivo de esta prueba.'};const r=calculate(t,e.answers);
 assert.equal(r.score,70);assert.equal(r.applicableWeight,75);assert.equal(r.coverage,100);
 e.answers.i1.note=' ';assert.throws(()=>calculate(t,e.answers),ValidationError);
});
test('sin criterios aplicables no se genera una calificación ni certificación',()=>{
 const answers=Object.fromEntries(t.criteria.map(c=>[c.id,{status:'na',note:'No corresponde a esta prueba.'}]));
 const r=calculate(t,answers);assert.equal(r.score,null);assert.equal(r.coverage,0);assert.equal(r.complete,false);assert.equal(r.status,'Sin criterios aplicables');
});
test('un incumplimiento crítico no se compensa por el promedio',()=>{
 const answers=Object.fromEntries(t.criteria.map(c=>[c.id,{status:'observed',value:c.critical?0:c.max,note:'Evidencia sintética.'}]));
 const r=calculate(t,answers);assert.equal(r.score,80);assert.equal(r.coverage,100);assert.equal(r.critical.length,1);assert.equal(r.status,'Requiere revisión crítica');
});
test('se rechazan puntuaciones coercibles, fraccionarias y fuera de rango',()=>{
 for(const value of [null,'4',true,{},NaN,Infinity,-1,4.1,5]){const e=example();e.answers.i1.value=value;assert.throws(()=>validateEvaluation(e,t),ValidationError);}
 for(const value of [-1,101,Infinity]){const e=example();e.answers.i3.value=value;assert.throws(()=>validateEvaluation(e,t),ValidationError);}
 const e=example();e.answers.i1.note='';assert.throws(()=>calculate(t,e.answers),/evidencia/);
});
test('el esquema comprueba IDs, escala, pesos y descriptores',()=>{
 for(const change of [x=>x.criteria[0]=null,x=>x.criteria[1].id=x.criteria[0].id,x=>x.criteria[0].weight=24,x=>x.criteria[0].max=5,x=>x.name=' ',x=>x.criteria[0].critical='false']){
  const x=structuredClone(t);change(x);assert.throws(()=>validateTemplate(x),ValidationError);
 }
 const x={id:'decimal-v1',name:'Pesos decimales',version:1,criteria:[33.3,33.3,33.4].map((weight,i)=>({id:'c'+i,label:'Criterio '+i,weight,type:'rubric',max:4}))};
 assert.equal(calculate(x,Object.fromEntries(x.criteria.map(c=>[c.id,{status:'observed',note:'Evidencia.',value:4}]))).coverage,100);
});
test('porcentajes pueden conservar conteos y rechazan denominador cero o incoherencia',()=>{
 const e=example();Object.assign(e.answers.i3,{numerator:18,denominator:20,value:90});validateEvaluation(e,t);
 e.answers.i3.denominator=0;assert.throws(()=>validateEvaluation(e,t),ValidationError);
 Object.assign(e.answers.i3,{denominator:20,value:85});assert.throws(()=>validateEvaluation(e,t),ValidationError);
});
test('las fechas deben existir en el calendario y los campos extras se descartan',()=>{
 const e=example();e.date='2026-02-31';assert.throws(()=>validateEvaluation(e,t),ValidationError);e.date='2026-02-28';e._id='injected';e.result={score:100};e.revision=999;e.synthetic=false;
 const clean=cleanEvaluation(e,t);assert.equal(clean._id,undefined);assert.equal(clean.result,undefined);assert.equal(clean.revision,undefined);assert.equal(clean.synthetic,undefined);
 const schema=cleanTemplate({...t,status:'Oficial',secret:'no'});assert.equal(schema.secret,undefined);assert.equal(schema.status,undefined);
});
test('no se aceptan respuestas nulas ni ajenas al esquema',()=>{
 const e=example();e.answers.extra={status:'pending',note:''};assert.throws(()=>calculate(t,e.answers),ValidationError);delete e.answers.extra;e.answers.i1=null;assert.throws(()=>calculate(t,e.answers),ValidationError);
 delete e.answers;assert.throws(()=>validateEvaluation(e,t),ValidationError);
});
test('un ID que coincide con Object.prototype sigue siendo un criterio normal',()=>{
 const x={id:'constructor-test',name:'Caso de robustez',version:1,criteria:[{id:'constructor',label:'Criterio',weight:100,type:'rubric',max:4}]};
 assert.equal(calculate(x,{}).coverage,0);assert.equal(calculate(x,{constructor:{status:'observed',value:4,note:'Evidencia.'}}).score,100);
});
