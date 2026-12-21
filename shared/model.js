import {createComparisonSeed} from './scenarios.js';
import {EVIDENCE_LIMITS,validEvidenceId} from './evidence.js';
export const anchors = ['No demuestra el criterio','Lo realiza con apoyo frecuente','Lo realiza con apoyo ocasional','Lo realiza de forma autónoma','Lo realiza y sustenta con evidencia completa'];
const item=(id,label,weight,type='rubric',critical=false)=>({id,label,weight,type,max:type==='percent'?100:4,critical});
export const templates=[
 {id:'inf-prep-v1',name:'Infantería · gestión del adiestramiento',branch:'Infantería',version:1,status:'Disponible',purpose:'Observar la preparación educativa y la calidad del registro.',criteria:[item('i1','Objetivos de aprendizaje comprendidos',25),item('i2','Participación y trabajo en equipo',20),item('i3','Registros completos / registros revisados (%)',25,'percent'),item('i4','Medidas de seguridad documentadas',20,'rubric',true),item('i5','Retroalimentación y acuerdos de mejora',10)]},
 {id:'trans-v1',name:'Transmisiones · documentación y calidad',branch:'Transmisiones',version:1,status:'Disponible',purpose:'Validar captura y trazabilidad sin incorporar procedimientos operativos.',criteria:[item('t1','Claridad de instrucciones para el ejercicio',20),item('t2','Registros completos / registros revisados (%)',30,'percent'),item('t3','Control y resguardo de documentos',20,'rubric',true),item('t4','Coordinación del equipo de aprendizaje',15),item('t5','Acciones de mejora documentadas',15)]},
 {id:'san-v1',name:'Sanidad · registro y entrega administrativa',branch:'Sanidad',version:1,status:'Disponible',purpose:'Evaluar documentación de un ejercicio; no evalúa decisiones clínicas.',criteria:[item('s1','Integridad de formatos (%)',30,'percent'),item('s2','Claridad de la entrega entre equipos',25),item('s3','Protección de información personal',25,'rubric',true),item('s4','Retroalimentación del ejercicio',20)]},
 {id:'int-v1',name:'Intendencia · trazabilidad de registros',branch:'Intendencia',version:1,status:'Disponible',purpose:'Revisar documentos de un inventario durante una práctica.',criteria:[item('l1','Registros conciliados / revisados (%)',35,'percent'),item('l2','Trazabilidad de entradas y salidas',25),item('l3','Resguardo de documentación',20,'rubric',true),item('l4','Correcciones con responsable y fecha',20)]}
];
templates.push({id:'prep-comun-v1',name:'Preparación de una práctica — esquema común',branch:'General',version:1,status:'Disponible',purpose:'Comparar una observación cualitativa y una medición cuantitativa; no acredita capacidad operativa.',criteria:[item('c1','Explica el propósito y su responsabilidad en la práctica',50),item('c2','Registros completos / registros revisados (%)',50,'percent')]});
export function validateTemplate(t){
 if(!plain(t)||typeof t.id!=='string'||!/^[a-z0-9-]{3,60}$/.test(t.id)||!text(t.name,150)||!Number.isInteger(t.version)||t.version<1||t.version>100000||!Array.isArray(t.criteria)||t.criteria.length<1||t.criteria.length>40)fail('Esquema inválido: revise ID, nombre, versión y criterios.');
 for(const k of ['branch','purpose'])if(t[k]!==undefined&&!text(t[k],k==='branch'?100:500))fail('Descripción de esquema inválida.');
 let w=0;const ids=new Set();for(const c of t.criteria){if(!plain(c)||typeof c.id!=='string'||!/^[a-z0-9-]{1,40}$/.test(c.id)||!text(c.label,240)||!['rubric','percent'].includes(c.type)||!Number.isFinite(c.weight)||c.weight<=0||c.weight>100||c.max!==(c.type==='percent'?100:4)||(c.critical!==undefined&&typeof c.critical!=='boolean'))fail('Criterio o escala inválida.');if(ids.has(c.id))fail('Los identificadores de criterios deben ser únicos.');ids.add(c.id);w+=c.weight;}
 if(Math.abs(w-100)>0.000001)fail('La suma de ponderaciones debe ser 100.');return t;
}
export class ValidationError extends Error {constructor(message){super(message);this.name='ValidationError';this.status=400;}}
const fail=message=>{throw new ValidationError(message);};
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const text=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
function validAnswer(a,c){
 if(!plain(a)||!['pending','observed','na'].includes(a.status)||typeof a.note!=='string'||a.note.length>1500)fail('Respuesta inválida.');
 if(a.status==='na'&&!a.note.trim())fail('No aplica requiere justificación.');
 if(a.status==='observed'){
  if(typeof a.value!=='number'||!Number.isFinite(a.value)||a.value<0||a.value>c.max||(c.type==='rubric'&&!Number.isInteger(a.value)))fail('Calificación fuera de rango.');
  if(!a.note.trim())fail('Cada calificación requiere observación o referencia de evidencia.');
  if(a.numerator!==undefined||a.denominator!==undefined){if(c.type!=='percent'||!Number.isFinite(a.numerator)||!Number.isFinite(a.denominator)||a.numerator<0||a.denominator<=0||a.numerator>a.denominator||Math.abs(a.value-100*a.numerator/a.denominator)>0.05)fail('Numerador, denominador o porcentaje inválido.');}
 }
}
export function calculate(t,answers={}){
 validateTemplate(t);if(!plain(answers))fail('Respuestas inválidas.');
 for(const id of Object.keys(answers))if(!t.criteria.some(c=>c.id===id))fail('Respuesta de un criterio desconocido.');
 let applicable=0,covered=0,points=0;const critical=[];const details=[];
 for(const c of t.criteria){const a=Object.hasOwn(answers,c.id)?answers[c.id]:{status:'pending',note:''};validAnswer(a,c);
 if(a.status==='na'){details.push({...c,na:true,score:null});continue;}
 applicable+=c.weight;
 if(a.status==='observed'){const v=a.value;covered+=c.weight;const n=100*v/c.max;points+=c.weight*n;if(c.critical&&((c.type==='rubric'&&v<2)||(c.type==='percent'&&v<50)))critical.push(c.label);details.push({...c,score:n,na:false});}else details.push({...c,score:null,na:false});}
 const complete=applicable>0&&Math.abs(covered-applicable)<0.000001;const score=covered?points/covered:null,coverage=applicable?(complete?100:100*covered/applicable):0;
 return{score,coverage,complete,critical,details,coveredWeight:covered,applicableWeight:applicable,status:!applicable?'Sin criterios aplicables':critical.length?'Requiere revisión crítica':!complete?'Parcial · no concluyente':score>=80?'Sobresaliente':score>=60?'Suficiente':'Requiere mejora'};
}
export function validateEvaluation(e,t){
 if(e?.attachments!==undefined){if(!Array.isArray(e.attachments)||e.attachments.length>EVIDENCE_LIMITS.files)fail('La evaluación admite hasta 6 archivos de evidencia.');const ids=new Set();for(const a of e.attachments){if(!plain(a)||!validEvidenceId(a.id)||ids.has(a.id))fail('Referencia de archivo de evidencia inválida.');ids.add(a.id);}}
 if(e&&e.templateVersion!==undefined&&e.templateVersion!==t.version)fail('La versión de la evaluación no corresponde al esquema seleccionado.');
 for(const k of ['taskForce','force','branch','component','trainingLevel','activity'])if(e?.[k]!==undefined&&(typeof e[k]!=='string'||e[k].length>160))fail('Datos de identificación de la evaluación inválidos.');
 if(e?.trainingLevel&&!['1','2','3','4','5'].includes(e.trainingLevel))fail('Seleccione un nivel de adiestramiento del 1 al 5.');
 if(e?.force&&!['Ejército','Guardia Nacional','Fuerza Aérea'].includes(e.force))fail('Seleccione Ejército, Guardia Nacional o Fuerza Aérea.');
 if(!plain(e)||typeof e.id!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(e.id)||e.templateId!==t.id)fail('Evaluación inválida.');
 for(const k of ['evaluator','unit','phase','echelon','date'])if(!text(e[k],160))fail('Complete evaluador, unidad, fase, escalón y fecha.');
 if(!date(e.date)||(e.due&&!date(e.due)))fail('Fecha inválida. Use una fecha de calendario válida.');
 for(const k of ['company','section','platoon','person','exercise','action','owner','due'])if(e[k]!==undefined&&(typeof e[k]!=='string'||e[k].length>500))fail('Campo demasiado largo.');
 if(!plain(e.answers))fail('Respuestas inválidas.');calculate(t,e.answers);return e;
}
export function cleanTemplate(t){validateTemplate(t);return{id:t.id,name:t.name.trim(),branch:t.branch?.trim()||'General',purpose:t.purpose?.trim()||'Esquema de evaluación',version:t.version,criteria:t.criteria.map(c=>({id:c.id,label:c.label.trim(),weight:c.weight,type:c.type,max:c.max,critical:!!c.critical}))};}
export function cleanEvaluation(e,t){validateEvaluation(e,t);const result={id:e.id,templateId:e.templateId,templateVersion:t.version};for(const k of ['taskForce','force','branch','component','trainingLevel','activity','evaluator','unit','phase','echelon','date','company','section','platoon','person','exercise','action','owner','due'])result[k]=(e[k]||'').trim();result.answers={};for(const c of t.criteria){const a=e.answers[c.id];if(!a)continue;result.answers[c.id]={status:a.status,note:a.note.trim()};if(a.status==='observed'){result.answers[c.id].value=a.value;if(a.numerator!==undefined){result.answers[c.id].numerator=a.numerator;result.answers[c.id].denominator=a.denominator;}}}if(e.attachments!==undefined)result.attachments=e.attachments.map(a=>({id:a.id}));return result;}
function legacySeed(){return templates.slice(0,4).flatMap((t,ti)=>[0,1,2].map((j)=>({id:`demo-${ti}-${j}-20261202`,templateId:t.id,evaluator:`Evaluador ${String(ti+1).padStart(2,'0')}`,unit:`Unidad ${String.fromCharCode(65+ti)}`,company:'Compañía 1',section:`Sección ${j+1}`,platoon:'Pelotón 1',person:'Sin identificación personal',exercise:'Ejercicio de evaluación',phase:'3/a. fase',echelon:'Sección',date:`2026-11-${20+j*3}`,answers:Object.fromEntries(t.criteria.map((c,i)=>[c.id,{status:'observed',value:c.type==='percent'?70+j*8+ti:Math.min(4,2+j+(i%2)),note:`Evidencia ${ti+1}.${j+1}.${i+1}.`}])),action:'Revisar integridad de registros y repetir la observación.',owner:'Coordinación de evaluación',due:'2026-12-15',revision:1,createdAt:'2026-12-02T12:00:00.000Z',updatedAt:'2026-12-02T12:00:00.000Z',synthetic:true})));}

export function comparisonSeed(){return createComparisonSeed(templates.find(t=>t.id==='prep-comun-v1'));}
export function seed(){return [...legacySeed(),...comparisonSeed()];}
