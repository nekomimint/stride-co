const customerService = require('../../services/customer.service');

const actorOf = (req) => ({ userId: req.auth?.sub, canAny: req.canAny });

// solo admin y sales (la ruta pide permiso 'any')
async function create(req, res, next) {
  try {
    const customer = await customerService.create(req.body);
    res.status(201).json({ message: req.__('customers.customerCreated'), data: customer });
  } catch (err) { next(err); }
}

// solo admin y sales
async function list(req, res, next) {
  try {
    const customers = await customerService.list();
    res.json({ message: req.__('customers.findCustomers'), data: customers });
  } catch (err) { next(err); }
}

async function find(req, res, next) {
  try {
    const result = await customerService.getForActor(req.params.id, actorOf(req));
    if (result.notFound)  return res.status(404).json({ message: req.__('customers.customerNotFound') });
    if (result.forbidden) return res.status(403).json({ message: req.__('customers.cannotAccessCustomer') });

    res.json({ message: req.__('customers.customerFound'), data: result.customer });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const result = await customerService.update(req.params.id, req.body, actorOf(req));
    if (result.notFound)  return res.status(404).json({ message: req.__('customers.customerNotFound') });
    if (result.forbidden) return res.status(403).json({ message: req.__('customers.cannotModifyCustomer') });

    res.json({ message: req.__('customers.customerUpdated'), data: result.customer });
  } catch (err) { next(err); }
}

// solo admin
async function destroy(req, res, next) {
  try {
    const customer = await customerService.remove(req.params.id);
    if (!customer) return res.status(404).json({ message: req.__('customers.customerNotFound') });

    res.json({ message: req.__('customers.customerDeleted'), data: customer });
  } catch (err) { next(err); }
}

module.exports = { create, list, find, update, destroy };