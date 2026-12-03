import {demoUnits, exercises, activities} from './catalog.js';

/** A reproducible educational case; no names, units or results are real. */
export function createComparisonSeed(template) {
  const dates = ['2026-11-12', '2026-11-19', '2026-11-26'];
  return demoUnits.flatMap((unit, ui) => unit.people.flatMap((person, pi) => dates.map((date, visit) => {
    const rubric = Math.max(1, Math.min(4, 2 + visit - (ui >= 3 ? 1 : 0)));
    const percent = Math.min(100, 80 + visit * 10 - (ui % 3) * 10 + pi * 10);
    const values = [rubric, percent];
    const observations = ['No demuestra el criterio.', 'Explica el propósito y su responsabilidad con apoyo frecuente.', 'Explica el propósito y su responsabilidad con apoyo ocasional.', 'Explica el propósito y su responsabilidad de forma autónoma.', 'Explica el propósito y su responsabilidad y presenta evidencia completa.'];
    const answers = Object.fromEntries(template.criteria.map((c, ci) => {
      const value = values[ci];
      return [c.id, c.type === 'percent'
        ? {status:'observed',value,numerator:value/10,denominator:10,note:`${value/10} de 10 registros ficticios completos (${value}%).`}
        : {status:'observed',value,note:`Dato simulado. ${observations[value]}`}];
    }));
    const id = `comparacion-${ui + 1}-${pi + 1}-${visit + 1}-20261203`;
    return {id, templateId:template.id, templateVersion:template.version,
      evaluator:`Evaluador ficticio ${ui + 1}`, taskForce:unit.taskForce, force:unit.force, branch:unit.branch,
      unit:unit.name, component:'Individuo', trainingLevel:'3', phase:'3/a. fase', echelon:'Individuo',
      company:unit.company, section:unit.section, platoon:unit.platoon, person,
      exercise:exercises[0], activity:activities[0], date, answers,
      action:visit === 0 ? 'Practicar la revisión con lista y completar los registros; repetir la observación con los mismos criterios.' : 'Verificar que se conserva la mejora y registrar observaciones para la siguiente práctica.',
      owner:`Responsable ficticio de ${unit.name}`, due:visit === 0 ? dates[1] : visit === 1 ? dates[2] : '2026-12-03',
      revision:1, createdAt:'2026-12-03T12:00:00.000Z', updatedAt:'2026-12-03T12:00:00.000Z', synthetic:true,
      scenario:'comparacion-v1', observationRound:visit + 1};
  })));
}
