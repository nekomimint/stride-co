const orderService = require('../../services/order.service');

const actorOf = (req) => ({ userId: req.auth?.sub, canAny: req.canAny });

async function create(req, res, next) {
  try {
    const order = await orderService.create(req.body, actorOf(req));
    res.status(201).json({ message: req.__('order.orderCreated'), data: order });
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const orders = await orderService.list(actorOf(req));
    res.json({ message: req.__('order.findOrders'), data: orders });
  } catch (err) { next(err); }
}

async function find(req, res, next) {
  try {
    const result = await orderService.getForActor(req.params.id, actorOf(req));
    if (result.notFound)  return res.status(404).json({ message: req.__('order.orderNotFound') });
    if (result.forbidden) return res.status(403).json({ message: req.__('order.orderNotInUser') });

    res.json({ message: req.__('order.orderFound'), data: result.order });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const result = await orderService.update(req.params.id, req.body, actorOf(req));
    if (result.notFound)  return res.status(404).json({ message: req.__('order.orderNotFound') });
    if (result.forbidden) return res.status(403).json({ message: req.__('order.orderNotInUser') });

    res.json({ message: req.__('order.orderUpdated'), data: result.order });
  } catch (err) { next(err); }
}

async function destroy(req, res, next) {
  try {
    const result = await orderService.remove(req.params.id, actorOf(req));
    if (result.notFound)  return res.status(404).json({ message: req.__('order.orderNotFound') });
    if (result.forbidden) return res.status(403).json({ message: req.__('order.orderNotInUser') });

    res.json({ message: req.__('order.orderDeleted'), data: result.order });
  } catch (err) { next(err); }
}

module.exports = { create, list, find, update, destroy };