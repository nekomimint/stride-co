const inventoryService = require('../../services/inventory.service');

async function create(req, res, next) {
  try {
    const result = await inventoryService.create(req.body);
    if (result.variantNotFound)
      return res.status(404).json({ message: req.__('variant.variantNotFound'), data: null });
    if (result.exists)
      return res.status(409).json({ message: req.__('variant.variantInInventory'), data: result.exists });
    if (result.reservedGreaterStock)
      return res.status(400).json({ message: req.__('inventory.reservedGreaterStock'), data: null });

    res.status(201).json({ message: req.__('inventory.inventoryCreated'), data: result.inventory });
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const inventories = await inventoryService.list();
    res.json({ message: req.__('inventory.findInventories'), data: inventories });
  } catch (err) { next(err); }
}

async function find(req, res, next) {
  try {
    const inventory = await inventoryService.findById(req.params.id);
    if (!inventory)
      return res.status(404).json({ message: req.__('inventory.inventoryNotFound'), data: null });

    res.json({ message: req.__('inventory.inventoryFound'), data: inventory });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const result = await inventoryService.update(req.params.id, req.body);
    if (result.notFound)
      return res.status(404).json({ message: req.__('inventory.inventoryNotFound') });
    if (result.reservedGreaterStock)
      return res.status(400).json({ message: req.__('inventory.reservedGreaterStock') });

    res.json({ message: req.__('inventory.inventoryUpdated'), data: result.inventory });
  } catch (err) { next(err); }
}

async function destroy(req, res, next) {
  try {
    const inventory = await inventoryService.remove(req.params.id);
    if (!inventory)
      return res.status(404).json({ message: req.__('inventory.inventoryNotFound') });

    res.json({ message: req.__('inventory.inventoryDeleted'), data: inventory });
  } catch (err) { next(err); }
}

module.exports = { create, list, find, update, destroy };