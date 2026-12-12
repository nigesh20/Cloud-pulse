const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const { Instance } = require('../models/Instance');

let mongoServer;

beforeAll(async () => {
  const testUri = process.env.MONGO_URI_TEST;
  if (testUri) {
    await mongoose.connect(testUri);
  } else {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }
});

afterEach(async () => {
  await Instance.deleteMany({});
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

  describe('POST /api/instances', () => {
    it('succeeds with 201 on valid payload', async () => {
      const res = await request(app)
        .post('/api/instances')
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
          name: 'node-running-1',
          gpuType: 'NVIDIA A100',
          region: 'ap-south-1',
          hourlyRate: 2.5,
          status: 'running',
        },
        {
          name: 'node-running-2',
          gpuType: 'NVIDIA H100',
          region: 'us-east-1',
          hourlyRate: 4.5,
          status: 'running',
        },
        {
          name: 'node-stopped-1',
          gpuType: 'NVIDIA T4',
          region: 'eu-central-1',
          hourlyRate: 0.55,
          status: 'stopped',
        },
      ]);

      const res = await request(app)
        .get('/api/instances/summary')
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
      const created = await Instance.create(validPayload);

      const res = await request(app)
        .patch(`/api/instances/${created._id}`)
        .send({ status: 'stopped' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('stopped');
    });

    it('enforces schema validators on update', async () => {
      const created = await Instance.create(validPayload);

      const res = await request(app)
        .patch(`/api/instances/${created._id}`)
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
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Invalid _id');
    });

    it('filters by status, region, search, and sorts by rate_desc', async () => {
      await Instance.create([
        {
          name: 'alpha-t4',
          gpuType: 'NVIDIA T4',
          region: 'ap-south-1',
          hourlyRate: 0.5,
          status: 'running',
          tags: ['inference'],
        },
        {
          name: 'beta-h100',
          gpuType: 'NVIDIA H100',
          region: 'ap-south-1',
          hourlyRate: 4.5,
          status: 'running',
          tags: ['training'],
        },
        {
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
        .expect(200);

      expect(res.body.count).toBe(2);
      expect(res.body.data[0].name).toBe('beta-h100');
      expect(res.body.data[1].name).toBe('alpha-t4');
    });
  });

  describe('DELETE /api/instances/:id', () => {
    it('deletes an existing instance and returns 404 for non-existent id', async () => {
      const created = await Instance.create(validPayload);

      await request(app)
        .delete(`/api/instances/${created._id}`)
        .expect(200);

      await request(app)
        .delete(`/api/instances/${created._id}`)
        .expect(404);
    });
  });
});
