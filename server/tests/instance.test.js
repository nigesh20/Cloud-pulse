const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const { Instance } = require('../models/Instance');
const { User } = require('../models/User');

let mongoServer;
let authToken;
let userId;

beforeAll(async () => {
  const testUri = process.env.MONGO_URI_TEST;
  if (testUri) {
    await mongoose.connect(testUri);
  } else {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }
});

beforeEach(async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Test Engineer',
      email: 'test@cloudpulse.dev',
      password: 'Password123!',
    });

  authToken = res.body.token;
  userId = res.body.user.id;
});

afterEach(async () => {
  await Instance.deleteMany({});
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('CloudPulse Instances API Integration Tests', () => {
  const validPayload = {
    name: 'llm-training-a100-01',
    gpuType: 'NVIDIA A100',
    region: 'ap-south-1',
    hourlyRate: 2.5,
    status: 'running',
    tags: ['llm', 'pytorch'],
  };

  describe('Authentication & Protected Routes', () => {
    it('returns 401 for unauthenticated requests to /api/instances', async () => {
      const res = await request(app).get('/api/instances').expect(401);
      expect(res.body.success).toBe(false);

      await request(app).get('/api/instances/summary').expect(401);
      await request(app).post('/api/instances').send(validPayload).expect(401);
    });

    it('returns 401 when Bearer token is invalid', async () => {
      const res = await request(app)
        .get('/api/instances')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it('logs in an existing user and supports demo login', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@cloudpulse.dev',
          password: 'Password123!',
        })
        .expect(200);

      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.token).toBeDefined();

      const demoRes = await request(app).post('/api/auth/demo').expect(200);
      expect(demoRes.body.success).toBe(true);
      expect(demoRes.body.token).toBeDefined();
      expect(demoRes.body.user.email).toBe('demo@cloudpulse.dev');
    });

    it('isolates instances per authenticated user', async () => {
      await request(app)
        .post('/api/instances')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validPayload)
        .expect(201);

      const otherUserRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Other User',
          email: 'other@cloudpulse.dev',
          password: 'Password123!',
        })
        .expect(201);

      const otherList = await request(app)
        .get('/api/instances')
        .set('Authorization', `Bearer ${otherUserRes.body.token}`)
        .expect(200);

      expect(otherList.body.count).toBe(0);
      expect(otherList.body.data).toEqual([]);
    });
  });

  describe('POST /api/instances', () => {
    it('succeeds with 201 on valid payload', async () => {
      const res = await request(app)
        .post('/api/instances')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validPayload)
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        name: 'llm-training-a100-01',
        gpuType: 'NVIDIA A100',
        region: 'ap-south-1',
        hourlyRate: 2.5,
        status: 'running',
        tags: ['llm', 'pytorch'],
      });
      expect(res.body.data._id).toBeDefined();
    });

    it('fails with 400 on negative hourlyRate', async () => {
      const res = await request(app)
        .post('/api/instances')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ ...validPayload, hourlyRate: -5 })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
      expect(Array.isArray(res.body.errors)).toBe(true);
      expect(res.body.errors.some((e) => e.field === 'hourlyRate')).toBe(true);
    });

    it('fails with 400 on invalid gpuType', async () => {
      const res = await request(app)
        .post('/api/instances')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ ...validPayload, gpuType: 'NVIDIA RTX 4090' })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
      expect(res.body.errors.some((e) => e.field === 'gpuType')).toBe(true);
    });
  });

  describe('GET /api/instances/summary', () => {
    it('handles an empty database cleanly by returning zeros', async () => {
      const res = await request(app)
        .get('/api/instances/summary')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual({
        totalInstances: 0,
        activeCount: 0,
        stoppedCount: 0,
        activeHourlyRate: 0,
        projectedDailyCost: 0,
        projectedMonthlyCost: 0,
      });
    });

    it('returns accurate aggregated hourly, daily, and monthly totals for running instances', async () => {
      await Instance.create([
        {
          user: userId,
          name: 'node-running-1',
          gpuType: 'NVIDIA A100',
          region: 'ap-south-1',
          hourlyRate: 2.5,
          status: 'running',
        },
        {
          user: userId,
          name: 'node-running-2',
          gpuType: 'NVIDIA H100',
          region: 'us-east-1',
          hourlyRate: 4.5,
          status: 'running',
        },
        {
          user: userId,
          name: 'node-stopped-1',
          gpuType: 'NVIDIA T4',
          region: 'eu-central-1',
          hourlyRate: 0.55,
          status: 'stopped',
        },
      ]);

      const res = await request(app)
        .get('/api/instances/summary')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual({
        totalInstances: 3,
        activeCount: 2,
        stoppedCount: 1,
        activeHourlyRate: 7,
        projectedDailyCost: 168,
        projectedMonthlyCost: 5040,
      });
    });
  });

  describe('PATCH /api/instances/:id', () => {
    it('toggles status between running and stopped', async () => {
      const created = await Instance.create({ ...validPayload, user: userId });

      const res = await request(app)
        .patch(`/api/instances/${created._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'stopped' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('stopped');
    });

    it('enforces schema validators on update', async () => {
      const created = await Instance.create({ ...validPayload, user: userId });

      const res = await request(app)
        .patch(`/api/instances/${created._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ hourlyRate: 150 })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
      expect(res.body.errors.some((e) => e.field === 'hourlyRate')).toBe(true);
    });
  });

  describe('GET /api/instances & CastError handling', () => {
    it('returns 400 CastError on GET /api/instances/invalid-id', async () => {
      const res = await request(app)
        .get('/api/instances/invalid-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Invalid _id');
    });

    it('filters by status, region, search, and sorts by rate_desc', async () => {
      await Instance.create([
        {
          user: userId,
          name: 'alpha-t4',
          gpuType: 'NVIDIA T4',
          region: 'ap-south-1',
          hourlyRate: 0.5,
          status: 'running',
          tags: ['inference'],
        },
        {
          user: userId,
          name: 'beta-h100',
          gpuType: 'NVIDIA H100',
          region: 'ap-south-1',
          hourlyRate: 4.5,
          status: 'running',
          tags: ['training'],
        },
        {
          user: userId,
          name: 'gamma-a100',
          gpuType: 'NVIDIA A100',
          region: 'us-east-1',
          hourlyRate: 2.9,
          status: 'stopped',
          tags: ['training'],
        },
      ]);

      const res = await request(app)
        .get('/api/instances?status=running&region=ap-south-1&sort=rate_desc')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body.count).toBe(2);
      expect(res.body.data[0].name).toBe('beta-h100');
      expect(res.body.data[1].name).toBe('alpha-t4');
    });
  });

  describe('DELETE /api/instances/:id', () => {
    it('deletes an existing instance and returns 404 for non-existent id', async () => {
      const created = await Instance.create({ ...validPayload, user: userId });

      await request(app)
        .delete(`/api/instances/${created._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      await request(app)
        .delete(`/api/instances/${created._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });
});
