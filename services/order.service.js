const { Order, Customer } = require('../models/documents');

// actor = { userId, canAny }
// Las órdenes guardan el _id del Customer, pero el token trae el id del usuario.
// Por eso se busca el Customer de ese usuario y se compara su _id con order.customerId.
async function canAccess(actor, order) {
  if (actor.canAny) return true;

  const customer = await Customer.findOne({ userId: actor.userId });
  if (!customer) return false;

  return String(order.customerId) === String(customer._id);
}

async function create(body, actor) {
  return Order.create({ ...body, userId: actor.userId });
}

async function list(actor) {
  const filter = actor.canAny ? {} : { userId: actor.userId };
  return Order.find(filter);
}

// devuelve { order } | { notFound: true } | { forbidden: true }
async function getForActor(id, actor) {
  const order = await Order.findById(id);
  if (!order) return { notFound: true };
  if (!(await canAccess(actor, order))) return { forbidden: true };
  return { order };
}

async function update(id, body, actor) {
  const found = await getForActor(id, actor);
  if (!found.order) return found;

  const { status, total } = body;
  if (status !== undefined) found.order.status = status;
  if (total !== undefined) found.order.total = total;

  await found.order.save();
  return { order: found.order };
}

async function remove(id, actor) {
  const found = await getForActor(id, actor);
  if (!found.order) return found;

  await Order.findByIdAndDelete(id);
  return { order: found.order };
}

module.exports = { create, list, getForActor, update, remove };
