import express from 'express';
import { logMaterialEntry, getMaterialBalance, getAllMaterials, createMaterial } from '../services/inventoryService.js';
import { requireIntakeAccess, requireManager } from '../middleware/requireManager.js';

const router = express.Router();
const isUuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const transactionTypes = new Set(['INCOMING', 'OUTGOING', 'ADJUSTMENT']);

// POST /log-material
router.post('/log-material', requireIntakeAccess, async (req, res) => {
  const { material_id: materialId, change_amount: amount, transaction_type: requestedType } = req.body ?? {};
  const facilityId = req.manager.role === 'SUPER_ADMIN' ? req.body?.facility_id : req.manager.facilityId;
  if (!isUuid(materialId)) return res.status(400).json({ error: 'Choose a valid material.' });
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Enter a positive material amount.' });
  if (req.manager.role !== 'COLLECTOR' && !transactionTypes.has(requestedType)) return res.status(400).json({ error: 'Choose a valid transaction type.' });
  if (!isUuid(facilityId)) return res.status(400).json({ error: 'Choose a valid facility.' });

  try {
    const result = await logMaterialEntry({
      material_id: materialId,
      facility_id: facilityId,
      user_id: req.manager.id,
      change_amount: amount,
      transaction_type: req.manager.role === 'COLLECTOR' ? 'INCOMING' : requestedType,
    });
    return res.status(201).json(result);
  } catch (error) {
    console.error('Error logging material:', error);
    return res.status(500).json({ error: 'Material movement could not be logged.' });
  }
});

// GET /balance/:material_id
router.get('/balance/:material_id', async (req, res) => {
  try {
    const balance = await getMaterialBalance(req.params.material_id);
    res.status(200).json(balance);
  } catch (error) {
    console.error('Error getting balance:', error);
    res.status(404).json({ error: error.message });
  }
});

// GET /materials
router.get('/materials', async (req, res) => {
  try {
    const materials = await getAllMaterials();
    res.status(200).json(materials);
  } catch (error) {
    console.error('Error fetching materials:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/materials', requireManager, async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const category = typeof req.body?.category === 'string' ? req.body.category : '';
  const unit = typeof req.body?.unit === 'string' ? req.body.unit.trim() : '';
  if (name.length < 2 || name.length > 120) return res.status(400).json({ error: 'Enter a material name between 2 and 120 characters.' });
  if (!['Plastics', 'Metals', 'Fiber', 'Other'].includes(category)) return res.status(400).json({ error: 'Choose a valid material category.' });
  if (!unit || unit.length > 20) return res.status(400).json({ error: 'Enter a unit between 1 and 20 characters.' });

  try {
    const material = await createMaterial({ name, category, unit });
    return res.status(201).json(material);
  } catch (error) {
    console.error('Error creating material:', error);
    return res.status(500).json({ error: 'The material type could not be created. Please try again.' });
  }
});

export default router;
