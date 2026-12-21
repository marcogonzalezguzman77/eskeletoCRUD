import { calculate } from '../shared/model.js';
import {demoUnits,exercises,activities} from '../shared/catalog.js';

export function newDraft(templateId='prep-comun-v1',now=new Date()) {
  const date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  const unit=demoUnits[0];
  return {id:crypto.randomUUID(),templateId,evaluator:'Evaluador',taskForce:unit.taskForce,force:unit.force,branch:unit.branch,unit:unit.name,component:'Individuo',trainingLevel:'3',company:unit.company,section:unit.section,platoon:unit.platoon,person:unit.people[0],exercise:exercises[0],activity:activities[0],phase:'3/a. fase',echelon:'Elemento',date,answers:{},attachments:[],pendingAttachments:[],action:'',owner:'',due:'',revision:0};
}
export function upgradeDraft(saved){
  const defaults=newDraft(saved?.templateId);
  if(!saved||typeof saved!=='object')return defaults;
  // Existing records must not acquire a task force or service that was never
  // recorded. The identification step requires an explicit selection instead.
  return {...defaults,...saved,taskForce:saved.taskForce??'',force:saved.force??'',branch:saved.branch??'',activity:saved.activity??'',trainingLevel:saved.trainingLevel||String(saved.phase||'3').match(/[1-5]/)?.[0]||'3',component:saved.component||(saved.echelon==='Elemento'?'Individuo':saved.echelon)||defaults.component};
}
export function summary(template,evaluations) {
  const rows=evaluations.filter(e=>e.templateId===template.id).map(e=>({evaluation:e,result:calculate(template,e.answers)})).sort((a,b)=>String(b.evaluation.date).localeCompare(String(a.evaluation.date))||String(b.evaluation.updatedAt||'').localeCompare(String(a.evaluation.updatedAt||'')));
  const full=rows.filter(x=>x.result.complete&&x.result.score!=null);
  const values=full.map(x=>x.result.score).sort((a,b)=>a-b);
  const mean=values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
  return {rows,full,n:values.length,mean,min:values[0]??null,max:values.at(-1)??null,median:values.length?(values[Math.floor((values.length-1)/2)]+values[Math.ceil((values.length-1)/2)])/2:null,coverage:rows.length?rows.reduce((n,x)=>n+x.result.coverage,0)/rows.length:0,critical:rows.filter(x=>x.result.critical.length).length};
}
export function toCSV(rows) {
  const cell=value=>{let text=String(value??'');if(/^\s*[=+@-]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';};
  return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n');
}
export function download(name,value,type='application/json') {
  const url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export const number=value=>value==null?'—':new Intl.NumberFormat('es-MX',{maximumFractionDigits:1,minimumFractionDigits:1}).format(value);
