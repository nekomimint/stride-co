// TODO i18n: nombres de categoria 
const CATEGORIES = [
  { id: 1, name: 'Urbanos' },
  { id: 2, name: 'Running' },
  { id: 3, name: 'Training' }
];

// Busca una categoria por nombre sin distinguir mayusculas, devuelve null si no existe.
function findByName(name) {
  const wanted = String(name || '').trim().toLowerCase();
  return CATEGORIES.find((c) => c.name.toLowerCase() === wanted) || null;
}

function nameById(id) {
  const found = CATEGORIES.find((c) => c.id === Number(id));
  return found ? found.name : null;
}

module.exports = { CATEGORIES, findByName, nameById };