import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';

const supabase = {
  auth: {
    admin: {
      inviteUserByEmail: jest.fn(),
      updateUserById: jest.fn(),
      getUserById: jest.fn(),
      deleteUser: jest.fn(),
    },
  },
  from: jest.fn(),
};

jest.unstable_mockModule('../services/supabaseService.js', () => ({ supabase }));
jest.unstable_mockModule('../middleware/requireManager.js', () => ({
  requireSuperAdmin: (_req, _res, next) => next(),
}));

const { default: adminRoutes } = await import('./adminRoutes.js');
const app = express();
app.use(express.json());
app.use('/admin', adminRoutes);

const makeQuery = (result) => {
  const query = {
    select: jest.fn(() => query),
    insert: jest.fn(() => query),
    update: jest.fn(() => query),
    delete: jest.fn(() => query),
    eq: jest.fn(() => query),
    maybeSingle: jest.fn(async () => result),
    single: jest.fn(async () => result),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return query;
};

describe('admin manager administration routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    supabase.from.mockReset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('invites a manager and assigns the requested facility', async () => {
    const facility = { id: '11111111-1111-4111-8111-111111111111', name: 'North MRF' };
    const facilityQuery = makeQuery({ data: facility, error: null });
    const profileQuery = makeQuery({ error: null });
    supabase.from.mockReturnValueOnce(facilityQuery).mockReturnValueOnce(profileQuery);
    supabase.auth.admin.inviteUserByEmail.mockResolvedValue({
      data: { user: { id: '22222222-2222-4222-8222-222222222222' } },
      error: null,
    });
    supabase.auth.admin.updateUserById.mockResolvedValue({ error: null });

    const response = await request(app)
      .post('/admin/managers')
      .send({ full_name: 'Morgan Manager', email: 'morgan@example.com', facility_id: facility.id });

    expect(response.status).toBe(201);
    expect(supabase.auth.admin.inviteUserByEmail).toHaveBeenCalledWith(
      'morgan@example.com',
      expect.objectContaining({ data: { full_name: 'Morgan Manager' } }),
    );
    expect(profileQuery.insert).toHaveBeenCalledWith(expect.objectContaining({
      id: '22222222-2222-4222-8222-222222222222',
      role: 'MANAGER',
      facility_id: facility.id,
    }));
    expect(supabase.auth.admin.updateUserById).toHaveBeenCalledWith('22222222-2222-4222-8222-222222222222', {
      app_metadata: { role: 'MANAGER', facility_id: facility.id, facility_name: facility.name },
    });
    expect(response.body.invitation_sent).toBe(true);
  });

  it('removes the invited auth user and profile when profile creation fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const facilityQuery = makeQuery({ data: { id: '11111111-1111-4111-8111-111111111111', name: 'North MRF' }, error: null });
    const failedProfileInsert = makeQuery({ error: new Error('profile insert failed') });
    const profileCleanup = makeQuery({ error: null });
    supabase.from
      .mockReturnValueOnce(facilityQuery)
      .mockReturnValueOnce(failedProfileInsert)
      .mockReturnValueOnce(profileCleanup);
    supabase.auth.admin.inviteUserByEmail.mockResolvedValue({
      data: { user: { id: '22222222-2222-4222-8222-222222222222' } },
      error: null,
    });
    supabase.auth.admin.deleteUser.mockResolvedValue({ error: null });

    const response = await request(app)
      .post('/admin/managers')
      .send({ full_name: 'Morgan Manager', email: 'morgan@example.com', facility_id: '11111111-1111-4111-8111-111111111111' });

    expect(response.status).toBe(500);
    expect(profileCleanup.delete).toHaveBeenCalled();
    expect(profileCleanup.eq).toHaveBeenCalledWith('id', '22222222-2222-4222-8222-222222222222');
    expect(supabase.auth.admin.deleteUser).toHaveBeenCalledWith('22222222-2222-4222-8222-222222222222');
  });

  it('updates a manager profile and auth metadata when assigning a facility', async () => {
    const manager = {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'morgan@example.com',
      full_name: 'Morgan Manager',
      role: 'MANAGER',
      facility_id: null,
    };
    const managerLookup = makeQuery({ data: manager, error: null });
    const facilityLookup = makeQuery({ data: { id: '33333333-3333-4333-8333-333333333333', name: 'South MRF' }, error: null });
    const profileUpdate = makeQuery({ data: { id: manager.id }, error: null });
    supabase.from
      .mockReturnValueOnce(managerLookup)
      .mockReturnValueOnce(facilityLookup)
      .mockReturnValueOnce(profileUpdate);
    supabase.auth.admin.getUserById.mockResolvedValue({
      data: { user: { app_metadata: { provider: 'email' } } },
      error: null,
    });
    supabase.auth.admin.updateUserById.mockResolvedValue({ error: null });

    const response = await request(app)
      .post('/admin/managers/assign')
      .send({ manager_id: manager.id, facility_id: '33333333-3333-4333-8333-333333333333' });

    expect(response.status).toBe(200);
    expect(supabase.auth.admin.updateUserById).toHaveBeenCalledWith(manager.id, {
      app_metadata: {
        provider: 'email',
        role: 'MANAGER',
        facility_id: '33333333-3333-4333-8333-333333333333',
        facility_name: 'South MRF',
      },
    });
    expect(profileUpdate.update).toHaveBeenCalledWith({ facility_id: '33333333-3333-4333-8333-333333333333' });
    expect(response.body.manager.facility_id).toBe('33333333-3333-4333-8333-333333333333');
  });
});
