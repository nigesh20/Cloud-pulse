const express = require('express');
const {
  getInstances,
  getInstancesSummary,
  getInstanceById,
  createInstance,
  updateInstance,
  deleteInstance,
} = require('../controllers/instanceController');
const { validateInstancePayload } = require('../middleware/validateRequest');

const router = express.Router();

router.get('/summary', getInstancesSummary);
router.get('/', getInstances);
router.get('/:id', getInstanceById);
router.post('/', validateInstancePayload('create'), createInstance);
router.patch('/:id', validateInstancePayload('update'), updateInstance);
router.delete('/:id', deleteInstance);

module.exports = router;
