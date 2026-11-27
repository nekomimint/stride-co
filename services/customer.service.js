const { Customer } = require('../models/documents');

// actor = { userId, canAny }
// true si tiene permiso 'any' o si el cliente le pertenece
// (evita que un cliente vea o actualice la información de otro)
function canAccess(actor, customer) {
  if (actor.canAny) return true;
  return customer.userId != null && String(customer.userId) === String(actor.userId);
}

async function create(data) {
  return Customer.create(data);
}

async function list() {
  return Customer.find();
}

// devuelve { customer } | { notFound: true } | { forbidden: true }
async function getForActor(id, actor) {
  const customer = await Customer.findById(id);
  if (!customer) return { notFound: true };
  if (!canAccess(actor, customer)) return { forbidden: true };
  return { customer };
}

async function update(id, body, actor) {
  const found = await getForActor(id, actor);
  if (!found.customer) return found;

  const changes = { ...body };
  // si no tiene permiso 'any', se quita userId para que no pueda
  // reasignar el cliente a otro usuario
  if (!actor.canAny) delete changes.userId;

  found.customer.set(changes);
  await found.customer.save(); // save() corre las validaciones del schema
  return { customer: found.customer };
}

// devuelve el cliente eliminado o null si no existía
async function remove(id) {
  return Customer.findByIdAndDelete(id);
}

module.exports = { create, list, getForActor, update, remove };
