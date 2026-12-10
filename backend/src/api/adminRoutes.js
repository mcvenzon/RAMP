import express from 'express';
import { supabase } from '../services/supabaseService.js';
import { requireSuperAdmin } from '../middleware/requireManager.js';

const router = express.Router();
const isUuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

router.get('/facilities', requireSuperAdmin, async (_req, res) => {
  try {
    const { data, error } = await supabase.from('facilities').select('id, name, address, contact_phone, created_at').order('name');
    if (error) throw error;
    return res.json(data);
  } catch (error) {
    console.error('Error fetching facilities:', error);
    return res.status(500).json({ error: 'Facilities could not be loaded. Please try again.' });
  }
});

router.get('/managers', requireSuperAdmin, async (_req, res) => {
  try {
    const { data, error } = await supabase.from('profiles').select('id, email, full_name, facility_id').eq('role', 'MANAGER').order('full_name');
    if (error) throw error;
    return res.json(data);
  } catch (error) {
    console.error('Error fetching managers:', error);
    return res.status(500).json({ error: 'Manager accounts could not be loaded. Please try again.' });
  }
});

router.post('/facilities', requireSuperAdmin, async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
  const contactPhone = typeof req.body?.contact_phone === 'string' ? req.body.contact_phone.trim() : '';
  if (name.length < 2 || name.length > 120) return res.status(400).json({ error: 'Enter a facility name between 2 and 120 characters.' });
  if (address.length > 250 || contactPhone.length > 40) return res.status(400).json({ error: 'Address must be 250 characters or less and phone must be 40 characters or less.' });

  try {
    const { data, error } = await supabase.from('facilities').insert({ name, address: address || null, contact_phone: contactPhone || null }).select('id, name, address, contact_phone, created_at').single();
    if (error) throw error;
    return res.status(201).json(data);
  } catch (error) {
    console.error('Error creating facility:', error);
    return res.status(500).json({ error: 'The facility could not be created. Please try again.' });
  }
});

router.post('/managers', requireSuperAdmin, async (req, res) => {
  const fullName = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const facilityId = req.body?.facility_id;
  if (fullName.length < 2 || fullName.length > 120) return res.status(400).json({ error: 'Enter a name between 2 and 120 characters.' });
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (!isUuid(facilityId)) return res.status(400).json({ error: 'Choose a valid facility.' });

  let invitedUserId;
  try {
    const { data: facility, error: facilityError } = await supabase.from('facilities').select('id, name').eq('id', facilityId).maybeSingle();
    if (facilityError) throw facilityError;
    if (!facility) return res.status(404).json({ error: 'That facility could not be found.' });

    const { data: invited, error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      ...(process.env.FRONTEND_URL ? { redirectTo: process.env.FRONTEND_URL } : {}),
    });
    if (inviteError) {
      const duplicate = /already|registered|exists/i.test(inviteError.message);
      return res.status(duplicate ? 409 : 502).json({ error: duplicate ? 'An account already exists for this email.' : 'The invitation could not be sent. Check Supabase Auth email settings and try again.' });
    }
    invitedUserId = invited.user?.id;
    if (!invitedUserId) throw new Error('Supabase did not return the invited user.');

    const { error: profileError } = await supabase.from('profiles').insert({
      id: invitedUserId,
      email,
      full_name: fullName,
      role: 'MANAGER',
      facility_id: facility.id,
    });
    if (profileError) throw profileError;

    const { error: metadataError } = await supabase.auth.admin.updateUserById(invitedUserId, {
      app_metadata: { role: 'MANAGER', facility_id: facility.id, facility_name: facility.name },
    });
    if (metadataError) throw metadataError;

    return res.status(201).json({ manager: { id: invitedUserId, email, full_name: fullName, role: 'MANAGER', facility_id: facility.id }, invitation_sent: true });
  } catch (error) {
    console.error('Manager account creation failed:', error);
    if (invitedUserId) {
      const { error: profileCleanupError } = await supabase.from('profiles').delete().eq('id', invitedUserId);
      const { error: authCleanupError } = await supabase.auth.admin.deleteUser(invitedUserId);
      if (profileCleanupError || authCleanupError) console.error('Manager invite cleanup failed:', profileCleanupError || authCleanupError);
    }
    return res.status(500).json({ error: 'The manager account could not be completed. Please try again or contact support.' });
  }
});

router.post('/managers/assign', requireSuperAdmin, async (req, res) => {
  const managerId = req.body?.manager_id;
  const facilityId = req.body?.facility_id;
  if (!isUuid(managerId)) return res.status(400).json({ error: 'Choose a valid manager account.' });
  if (!isUuid(facilityId)) return res.status(400).json({ error: 'Choose a valid facility.' });

  try {
    const [{ data: manager, error: managerError }, { data: facility, error: facilityError }] = await Promise.all([
      supabase.from('profiles').select('id, email, full_name, role, facility_id').eq('id', managerId).maybeSingle(),
      supabase.from('facilities').select('id, name').eq('id', facilityId).maybeSingle(),
    ]);
    if (managerError) throw managerError;
    if (facilityError) throw facilityError;
    if (!manager || manager.role !== 'MANAGER') return res.status(404).json({ error: 'That manager account could not be found.' });
    if (!facility) return res.status(404).json({ error: 'That facility could not be found.' });

    const { data: authResult, error: authError } = await supabase.auth.admin.getUserById(manager.id);
    if (authError || !authResult.user) throw authError || new Error('Manager auth account was not found.');
    const previousMetadata = authResult.user.app_metadata ?? {};
    const nextMetadata = { ...previousMetadata, role: 'MANAGER', facility_id: facility.id, facility_name: facility.name };
    const { error: metadataError } = await supabase.auth.admin.updateUserById(manager.id, { app_metadata: nextMetadata });
    if (metadataError) throw metadataError;

    const { data: updatedProfile, error: profileError } = await supabase.from('profiles').update({ facility_id: facility.id }).eq('id', manager.id).select('id').maybeSingle();
    if (profileError || !updatedProfile) {
      const { error: rollbackError } = await supabase.auth.admin.updateUserById(manager.id, { app_metadata: previousMetadata });
      if (rollbackError) console.error('Could not restore manager metadata after assignment failed:', rollbackError);
      throw profileError || new Error('Manager profile could not be updated.');
    }

    return res.json({ manager: { id: manager.id, email: manager.email, full_name: manager.full_name, facility_id: facility.id, facility_name: facility.name } });
  } catch (error) {
    console.error('Error assigning manager to facility:', error);
    return res.status(500).json({ error: 'The manager could not be assigned. Please try again.' });
  }
});

export default router;
