import {calculate} from './model.js';

const fields = ['taskForce', 'force', 'branch', 'unit', 'component', 'company', 'section', 'platoon', 'person', 'evaluator', 'trainingLevel', 'exercise', 'activity', 'date'];
const round = n => Math.round(n * 100) / 100;
const mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
const label = value => value?.trim() || 'Dato no registrado';
function groupKey(e, groupBy) {
  const unitPath = [e.taskForce, e.force, e.unit].filter(v=>v?.trim()).join(' · ');
  const context = values => [unitPath, ...values.map(label)].join(' · ');
  if (groupBy === 'component') {
    const type = e.component || e.echelon;
    const names = {'Batallón': [], 'Compañía': [e.company], 'Sección': [e.company,e.section], 'Pelotón': [e.company,e.section,e.platoon], 'Individuo': [e.company,e.section,e.platoon,e.person]};
    if(type==='Fuerza de tarea')return label(e.taskForce);
    return context([type,...(names[type]||[e.company,e.section,e.platoon])]);
  }
  if (groupBy === 'unit') return unitPath;
  if (groupBy === 'company') return context([e.company]);
  if (groupBy === 'section') return context([e.company,e.section]);
  if (groupBy === 'platoon') return context([e.company,e.section,e.platoon]);
  if (groupBy === 'person') return context([e.person]);
  return label(e[groupBy]);
}

/** Descriptive comparisons, never a certification or causal claim. */
export function compareEvaluations(evaluations, templates, {templateId, groupBy = 'unit', filters = {}} = {}) {
  if (!Array.isArray(evaluations) || !Array.isArray(templates)) throw Error('Se requieren listas de evaluaciones y esquemas.');
  if (!fields.includes(groupBy)) throw Error('Agrupación no admitida.');
  const t = templates.find(t => t.id === templateId);
  if (!t) throw Error('Seleccione un esquema existente para comparar.');
  const excluded = {partial: 0, incompatible: 0, invalid: 0, missingGroup: 0, conditions: 0};
  const candidates = [];
  let selected = 0;
  for (const e of evaluations) {
    if (!fields.every(k => !filters[k] || e[k] === filters[k])) continue;
    // Choosing an instrument is an explicit filter, not a silent mixed average.
    if (e.templateId !== templateId) continue;
    selected++;
    if ((e.templateVersion ?? t.version) !== t.version) { excluded.incompatible++; continue; }
    let result;
    try { result = calculate(t, e.answers); } catch { excluded.invalid++; continue; }
    if (!result.complete || result.score === null) { excluded.partial++; continue; }
    // Different applicable criteria have different denominators and are not comparable here.
    if (result.details.some(d => d.na)) { excluded.incompatible++; continue; }
    if (!e.date || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || !Number.isFinite(Date.parse(e.date+'T00:00:00Z')) || new Date(e.date+'T00:00:00Z').toISOString().slice(0,10)!==e.date) { excluded.invalid++; continue; }
    const key = groupKey(e, groupBy);
    if ((groupBy !== 'component' && groupBy !== 'person' && !e[groupBy]?.trim()) || (groupBy === 'person' && !e.person?.trim())) { excluded.missingGroup++; continue; }
    candidates.push({evaluation: e, result, key});
  }
  // A common form alone is insufficient: compare the same level, exercise,
  // activity and observed target type. Select the largest homogeneous set;
  // explicit filters let the reader choose another set.
  const conditionOf = e => ({trainingLevel:e.trainingLevel || e.phase || '', exercise:e.exercise || '', activity:e.activity || '', component:e.component || e.echelon || ''});
  const conditionKey = e => JSON.stringify(conditionOf(e));
  const cohorts = new Map();
  for (const row of candidates) {const key=conditionKey(row.evaluation);if(!cohorts.has(key))cohorts.set(key,[]);cohorts.get(key).push(row);}
  const records = [...cohorts.values()].sort((a,b)=>b.length-a.length)[0] || [];
  excluded.conditions = candidates.length - records.length;
  const cohort = records.length ? conditionOf(records[0].evaluation) : null;
  const grouped = new Map(), dates = new Map();
  for (const row of records) {
    if (!grouped.has(row.key)) grouped.set(row.key, []);
    grouped.get(row.key).push(row);
    if (!dates.has(row.evaluation.date)) dates.set(row.evaluation.date, []);
    dates.get(row.evaluation.date).push(row);
  }
  const groups = [...grouped].map(([key, rows]) => ({key, count: rows.length,
    mean: round(mean(rows.map(r => r.result.score))), min: round(Math.min(...rows.map(r => r.result.score))), max: round(Math.max(...rows.map(r => r.result.score))),
    criticalCount: rows.filter(r => r.result.critical.length).length,
    distinctPeople: new Set(rows.map(r => r.evaluation.person).filter(Boolean)).size
  })).sort((a, b) => a.key.localeCompare(b.key, 'es'));
  const trend = [...dates].sort(([a], [b]) => a.localeCompare(b)).map(([date, rows]) => ({date, count: rows.length,
    mean: round(mean(rows.map(r => r.result.score))), criticalCount: rows.filter(r => r.result.critical.length).length}));
  const criteria = t.criteria.map(c => ({id: c.id, label: c.label, type: c.type, weight: c.weight,
    mean: records.length ? round(mean(records.map(r => r.result.details.find(d => d.id === c.id).score))) : null,
    count: records.length}));
  const first = trend[0], last = trend.at(-1);
  const change = first && last && first.date !== last.date ? round(last.mean - first.mean) : null;
  const weakest = [...criteria].filter(c => c.mean !== null).sort((a, b) => a.mean - b.mean)[0];
  const criticalCount = records.filter(r => r.result.critical.length).length;
  const insights = [];
  if (records.length) insights.push(`Se revisaron ${records.length} evaluaciones completas del mismo esquema y versión, con todos sus criterios observados.`);
  if (change !== null) insights.push(`El promedio pasó de ${first.mean.toFixed(1)} a ${last.mean.toFixed(1)} entre ${first.date} y ${last.date}: ${change >= 0 ? '+' : ''}${change.toFixed(1)} puntos. Son datos descriptivos; no prueban por sí solos la causa del cambio.`);
  if (weakest) insights.push(`El criterio con menor promedio es «${weakest.label}» (${weakest.mean.toFixed(1)}/100). Propuesta: revisar sus observaciones, acordar una práctica de refuerzo y volver a observarlo con el mismo criterio.`);
  if (criticalCount) insights.push(`${criticalCount} evaluaciones contienen una observación crítica. Deben revisarse individualmente aunque su promedio sea alto.`);
  return {templateId: t.id, templateVersion: t.version, templateName: t.name, groupBy, selected, count: records.length,
    groups, excluded, trend, criteria, change, criticalCount, cohort,
    recordIds: records.map(r => r.evaluation.id), insights,
    simulation: {label: 'Ejemplo de análisis asistido por IA — simulado', method: 'Reglas locales deterministas; no se consulta un modelo de inteligencia artificial ni se envían datos a terceros.', humanReviewRequired: true},
    notice: 'Promedios descriptivos de evaluaciones, no de una muestra independiente de personas. Se usa el grupo más numeroso con el mismo esquema, versión, nivel, ejercicio, actividad y tipo de componente; los filtros permiten seleccionar otro grupo. Se excluyen parciales y criterios no aplicables. Agrupar individuos por su compañía no equivale a certificar el desempeño colectivo. Las diferencias entre fechas pueden incluir cambios de composición. No constituye certificación.'};
}
