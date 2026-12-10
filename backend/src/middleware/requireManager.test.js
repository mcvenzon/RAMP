import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';

const supabase = {
  auth: { getUser: jest.fn() },
  from: jest.fn(),
};

jest.unstable_mockModule('../services/supabaseService.js', () => ({ supabase }));
const { requireManager } = await import('./requireManager.js');

const app = express();
app.get('/manager', requireManager, (req, res) => res.json({ access: req.manager }));

const profileQuery = (result) => {
  const query = {
    select: jest.fn(() => query),
    eq: jest.fn(() => query),
    maybeSingle: jest.fn(async () => result),
  };
  return query;
};

describe('requireManager authorization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    supabase.auth.getUser.mockResolvedValue({
      data: { user: { id: '11111111-1111-4111-8111-111111111111' } },
      error: null,
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('rejects requests without a bearer token', async () => {
    const response = await request(app).get('/manager');

    expect(response.status).toBe(401);
    expect(supabase.auth.getUser).not.toHaveBeenCalled();
  });

  it('rejects authenticated users whose role is not allowed', async () => {
    supabase.from.mockReturnValue(profileQuery({
      data: { role: 'BUYER', facility_id: null },
      error: null,
    }));

    const response = await request(app).get('/manager').set('Authorization', 'Bearer access-token');

    expect(response.status).toBe(403);
  });

  it('rejects a manager without a facility assignment', async () => {
    supabase.from.mockReturnValue(profileQuery({
      data: { role: 'MANAGER', facility_id: null },
      error: null,
    }));

    const response = await request(app).get('/manager').set('Authorization', 'Bearer access-token');

    expect(response.status).toBe(403);
  });

  it('passes the verified manager identity and facility to the route', async () => {
    supabase.from.mockReturnValue(profileQuery({
      data: { role: 'MANAGER', facility_id: '22222222-2222-4222-8222-222222222222' },
      error: null,
    }));

    const response = await request(app).get('/manager').set('Authorization', 'Bearer access-token');

    expect(response.status).toBe(200);
    expect(response.body.access).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      role: 'MANAGER',
      facilityId: '22222222-2222-4222-8222-222222222222',
    });
  });
});
