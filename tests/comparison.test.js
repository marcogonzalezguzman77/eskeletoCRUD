import test from 'node:test';
import assert from 'node:assert/strict';
import {templates, comparisonSeed, calculate, cleanEvaluation, ValidationError} from '../shared/model.js';
import {compareEvaluations} from '../shared/analytics.js';
import {demoUnits} from '../shared/catalog.js';

const templateId = 'prep-comun-v1';
const t = templates.find(x => x.id === templateId);
test('el caso ficticio es reproducible y conserva campos, rúbrica y conteos', () => {
  const rows = comparisonSeed();
  assert.deepEqual(rows, comparisonSeed()); assert.equal(rows.length, 36);
  assert.equal(new Set(rows.map(e => e.id)).size, 36);
  assert.equal(new Set(rows.map(e => e.force)).size, 3);
  assert.equal(demoUnits.length, 6);
  for (const e of rows) {
    const clean = cleanEvaluation(e,t), result = calculate(t,clean.answers);
    assert.equal(clean.templateVersion,1); assert.equal(result.complete,true);
    assert.equal(clean.trainingLevel,'3'); assert.equal(clean.taskForce,e.taskForce);
    assert.equal(clean.answers.c2.value,100*clean.answers.c2.numerator/clean.answers.c2.denominator);
  }
  assert.deepEqual(rows.slice(0,3).map(e=>calculate(t,e.answers).score),[65,82.5,100]);
});
test('la comparación separa instrumentos, versiones, parciales y distintos denominadores', () => {
  const valid = comparisonSeed()[0], altered = [];
  const partial=structuredClone(valid);partial.id='partial-demo';partial.answers.c1={status:'pending',note:''};altered.push(partial);
  const na=structuredClone(valid);na.id='na-demo';na.answers.c1={status:'na',note:'No estaba incluido.'};altered.push(na);
  const version=structuredClone(valid);version.id='v2-demo';version.templateVersion=2;altered.push(version);
  const invalid=structuredClone(valid);invalid.id='invalid-demo';invalid.answers.c1.value=99;altered.push(invalid);
  const other=structuredClone(valid);other.id='other-demo';other.templateId='inf-prep-v1';altered.push(other);
  const missing=structuredClone(valid);missing.id='missing-demo';missing.unit='';altered.push(missing);
  const result=compareEvaluations([valid,...altered],templates,{templateId,groupBy:'unit'});
  assert.equal(result.count,1);assert.equal(result.selected,6);
  assert.deepEqual(result.excluded,{partial:1,incompatible:2,invalid:1,missingGroup:1,conditions:0});
  assert.equal(result.groups[0].mean,65);assert.equal(result.trend[0].count,1);
});
test('tendencias y grupos se recalculan desde observaciones, ignorando resultados enviados',()=>{
  const rows=comparisonSeed();rows[0].result={score:999};
  const result=compareEvaluations(rows,templates,{templateId,groupBy:'taskForce'});
  assert.equal(result.groups.length,2);assert.deepEqual(result.trend.map(x=>x.count),[12,12,12]);
  assert.equal(result.groups.reduce((a,x)=>a+x.count,0),36);
  assert.equal(result.simulation.humanReviewRequired,true);assert.match(result.simulation.method,/no se consulta/);
  const one=compareEvaluations(rows,templates,{templateId,groupBy:'person',filters:{person:rows[0].person}});
  assert.equal(one.count,3);assert.deepEqual(one.trend.map(x=>x.mean),[65,82.5,100]);assert.equal(one.change,35);
  assert.throws(()=>compareEvaluations(rows,templates,{templateId,groupBy:'__proto__'}));
});
test('la versión y el nivel nuevo se validan sin impedir evaluaciones antiguas',()=>{
  const e=structuredClone(comparisonSeed()[0]);e.templateVersion=2;assert.throws(()=>cleanEvaluation(e,t),ValidationError);
  e.templateVersion=1;e.trainingLevel='6';assert.throws(()=>cleanEvaluation(e,t),ValidationError);
  e.trainingLevel='3';e.force='Desconocida';assert.throws(()=>cleanEvaluation(e,t),ValidationError);
  for(const k of ['templateVersion','taskForce','force','branch','component','trainingLevel','activity'])delete e[k];
  assert.equal(cleanEvaluation(e,t).templateVersion,1);
});
test('componentes y personas conservan contexto; distintos niveles o actividades no se mezclan',()=>{
 const rows=comparisonSeed(), first=rows[0];
 const bySection=compareEvaluations(rows,templates,{templateId,groupBy:'section'});
 assert.equal(bySection.groups.length,6);
 assert.ok(bySection.groups.every(g=>g.key.includes('de ejemplo')));
 const extra=structuredClone(first);extra.id='different-level';extra.trainingLevel='4';
 const activity=structuredClone(first);activity.id='different-activity';activity.activity='Otra actividad';
 const a=compareEvaluations([...rows,extra,activity],templates,{templateId,groupBy:'unit'});
 assert.equal(a.count,36);assert.equal(a.excluded.conditions,2);assert.equal(a.cohort.trainingLevel,'3');
 const chosen=compareEvaluations([...rows,extra],templates,{templateId,groupBy:'unit',filters:{trainingLevel:'4'}});
 assert.equal(chosen.count,1);assert.equal(chosen.cohort.trainingLevel,'4');
 const sectionA={...structuredClone(first),component:'Sección',echelon:'Sección',company:'Compañía A',section:'Sección 1'};
 const sectionB={...structuredClone(sectionA),id:'section-b',company:'Compañía B'};
 const paired=compareEvaluations([sectionA,sectionB],templates,{templateId,groupBy:'component'});
 assert.equal(paired.groups.length,2);
 const otherTaskForce={...structuredClone(first),id:'another-task-force',taskForce:'Otra fuerza de tarea'};
 assert.equal(compareEvaluations([first,otherTaskForce],templates,{templateId,groupBy:'unit'}).groups.length,2);
});
