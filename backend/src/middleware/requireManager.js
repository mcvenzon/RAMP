import { supabase } from '../services/supabaseService.js';

function requireRoles(...roles) {
  return async (req, res, next) => {
    const authorization = req.get('authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
    if (!token) return res.status(401).json({ error: 'Sign in to continue.' });

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Your session is invalid or expired. Sign in again.' });

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, facility_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      if (!roles.includes(profile?.role)) return res.status(403).json({ error: 'You are not allowed to make this change.' });
      if (['MANAGER', 'COLLECTOR'].includes(profile.role) && !profile.facility_id) return res.status(403).json({ error: 'Assign your account to a facility before continuing.' });

      req.manager = { id: user.id, facilityId: profile.facility_id, role: profile.role };
      return next();
    } catch (error) {
      console.error('Role authorization failed:', error);
      return res.status(500).json({ error: 'Could not verify access.' });
    }
  };
}

export const requireManager = requireRoles('MANAGER', 'SUPER_ADMIN');
export const requireSuperAdmin = requireRoles('SUPER_ADMIN');
export const requireIntakeAccess = requireRoles('MANAGER', 'SUPER_ADMIN', 'COLLECTOR');
export const requireBuyer = requireRoles('BUYER');
