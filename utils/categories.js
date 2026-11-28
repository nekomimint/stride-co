const CATEGORIES = [
  { id: 1, name: 'Urbanos', key: 'urban' },
  { id: 2, name: 'Running', key: 'running' },
  { id: 3, name: 'Training', key: 'training' }
];

function findByName(name) {
  const wanted = String(name || '').trim().toLowerCase();
  return CATEGORIES.find((c) => c.name.toLowerCase() === wanted) || null;
}

function nameById(id) {
  const found = CATEGORIES.find((c) => c.id === Number(id));
  return found ? found.name : null;
}

function keyById(id) {
  const found = CATEGORIES.find((c) => c.id === Number(id));
  return found ? found.key : null;
}

module.exports = { CATEGORIES, findByName, nameById, keyById };