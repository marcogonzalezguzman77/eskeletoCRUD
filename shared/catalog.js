// All entries are demonstration labels. They are not an institutional directory.
export const taskForces = ['Fuerza de Tarea Conjunta Balam', 'Fuerza de Tarea Conjunta Mixteca'];
export const forces = ['Ejército', 'Guardia Nacional', 'Fuerza Aérea'];
export const branches = ['Infantería', 'Caballería', 'Artillería', 'Blindados', 'Transmisiones', 'Sanidad', 'Intendencia', 'Aviación', 'Seguridad pública'];
export const components = ['Fuerza de tarea', 'Batallón', 'Compañía', 'Sección', 'Pelotón', 'Individuo'];
export const trainingLevels = ['1', '2', '3', '4', '5'];
export const exercises = ['Preparación de una práctica de adiestramiento', 'Revisión administrativa de una práctica'];
export const activities = ['Verificar equipo y documentación antes de la práctica', 'Retroalimentar y registrar acciones de mejora'];
export const demoUnits = taskForces.flatMap((taskForce, ti) => forces.map((force, fi) => ({
  id: `unidad-demo-${ti + 1}-${fi + 1}`,
  name: ['Batallón de Infantería', 'Unidad de Guardia Nacional', 'Unidad de Fuerza Aérea'][fi] + ` ${ti + 1}`,
  taskForce, force, branch: ['Infantería', 'Seguridad pública', 'Aviación'][fi],
  company: `Compañía ${ti + 1}`, section: `Sección ${fi + 1}`,
  platoon: 'Pelotón 1', people: [1, 2].map(n => `Persona ${String(ti * 6 + fi * 2 + n).padStart(2, '0')}`)
})));
