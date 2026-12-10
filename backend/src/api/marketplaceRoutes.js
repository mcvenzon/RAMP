import express from 'express';
import { createMarketplaceListing, placeBid } from '../services/inventoryService.js';
import { supabase } from '../services/supabaseService.js';
import { requireBuyer, requireManager } from '../middleware/requireManager.js';

const router = express.Router();
const isUuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const isPositiveNumber = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0;

// POST /listings
router.post('/listings', requireManager, async (req, res) => {
  const { material_id: materialId, quantity, asking_price: askingPrice } = req.body ?? {};
  const facilityId = req.manager.role === 'MANAGER' ? req.manager.facilityId : req.body?.seller_facility_id;
  if (!isUuid(materialId)) return res.status(400).json({ error: 'Choose a valid material.' });
  if (!isUuid(facilityId)) return res.status(400).json({ error: 'Choose a valid seller facility.' });
  if (!isPositiveNumber(quantity) || !isPositiveNumber(askingPrice)) return res.status(400).json({ error: 'Quantity and asking price must be positive numbers.' });

  try {
    const result = await createMarketplaceListing({
      seller_facility_id: facilityId,
      material_id: materialId,
      quantity,
      asking_price: askingPrice,
    });
    return res.status(201).json({ listing: result });
  } catch (error) {
    console.error('Error creating listing:', error);
    return res.status(500).json({ error: 'The listing could not be created.' });
  }
});

// GET /listings
router.get('/listings', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('marketplace_listings')
      .select('id, quantity, asking_price, status, materials(name, unit), facilities!marketplace_listings_seller_facility_id_fkey(name)')
      .eq('status', 'ACTIVE')
      .order('created_at', { ascending: false });
    if (error) throw error;

    return res.status(200).json(data.map((listing) => ({
      id: listing.id,
      material_name: listing.materials.name,
      quantity: listing.quantity,
      unit: listing.materials.unit,
      asking_price: listing.asking_price,
      seller_facility: listing.facilities.name,
      status: listing.status,
    })));
  } catch (error) {
    console.error('Error fetching listings:', error);
    return res.status(500).json({ error: 'Marketplace listings could not be loaded.' });
  }
});

// POST /listings/{id}/bids
router.post('/listings/:id/bids', requireBuyer, async (req, res) => {
  const listingId = req.params.id;
  const { bid_amount: bidAmount } = req.body ?? {};
  if (!isUuid(listingId)) return res.status(400).json({ error: 'Choose a valid listing.' });
  if (!isPositiveNumber(bidAmount)) return res.status(400).json({ error: 'Bid amount must be a positive number.' });

  try {
    const { data: listing, error: lookupError } = await supabase
      .from('marketplace_listings')
      .select('id, status')
      .eq('id', listingId)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });
    if (listing.status !== 'ACTIVE') return res.status(409).json({ error: 'Bids are only accepted for active listings.' });

    const result = await placeBid({ listing_id: listingId, buyer_id: req.manager.id, bid_amount: bidAmount });
    return res.status(201).json({ bid: result });
  } catch (error) {
    console.error('Error placing bid:', error);
    return res.status(500).json({ error: 'The bid could not be submitted.' });
  }
});

export default router;
