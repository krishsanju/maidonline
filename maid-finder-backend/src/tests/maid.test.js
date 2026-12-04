const request = require('supertest');
const app = require('../app');
const db = require('../db/connection');

describe('Maid Endpoints', () => {
  let maidToken;
  let customerToken;
  let maidId;

  beforeAll(async () => {
    await db.migrate.latest();
  });

  beforeEach(async () => {
    await db('bookings').del();
    await db('maids_profile').del();
    await db('users').del();

    // Register and login a maid
    await request(app).post('/api/register').send({
      name: 'Test Maid',
      email: 'maid@test.com',
      password: 'password123',
      role: 'maid',
    });
    const maidLoginRes = await request(app).post('/api/login').send({
      email: 'maid@test.com',
      password: 'password123',
    });
    maidToken = maidLoginRes.body.token;
    const maidUser = await db('users').where({ email: 'maid@test.com' }).first();
    maidId = maidUser.id;

    // Register and login a customer
    await request(app).post('/api/register').send({
      name: 'Test Customer',
      email: 'customer@test.com',
      password: 'password123',
      role: 'customer',
    });
    const customerLoginRes = await request(app).post('/api/login').send({
      email: 'customer@test.com',
      password: 'password123',
    });
    customerToken = customerLoginRes.body.token;
  });

  afterAll(async () => {
    await db.destroy();
  });

  describe('PUT /api/maid/profile', () => {
    it('should update maid profile successfully', async () => {
      const res = await request(app)
        .put('/api/maid/profile')
        .set('Authorization', `Bearer ${maidToken}`)
        .send({
          name: 'Updated Maid Name',
          bio: 'Experienced and reliable.',
        });

      expect(res.statusCode).toEqual(200);
      expect(res.body.message).toBe('Profile updated successfully.');
      expect(res.body.profile.name).toBe('Updated Maid Name');
      expect(res.body.profile.bio).toBe('Experienced and reliable.');

      const user = await db('users').where({ id: maidId }).first();
      const profile = await db('maids_profile').where({ user_id: maidId }).first();
      expect(user.name).toBe('Updated Maid Name');
      expect(profile.bio).toBe('Experienced and reliable.');
    });

    it('should return 401 for unauthenticated access', async () => {
      const res = await request(app)
        .put('/api/maid/profile')
        .send({ name: 'New Name' });
      expect(res.statusCode).toEqual(401);
    });

    it('should return 403 for access with a non-maid token', async () => {
      const res = await request(app)
        .put('/api/maid/profile')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'New Name' });
      expect(res.statusCode).toEqual(403);
      expect(res.body.message).toBe('Access forbidden. Maids only.');
    });

    it('should return 400 if no fields are provided', async () => {
        const res = await request(app)
          .put('/api/maid/profile')
          .set('Authorization', `Bearer ${maidToken}`)
          .send({});
        expect(res.statusCode).toEqual(400);
        expect(res.body.message).toBe('At least one field (name, bio) must be provided.');
    });
  });

  describe('PUT /api/maid/availability', () => {
    it('should update availability status successfully', async () => {
      const res = await request(app)
        .put('/api/maid/availability')
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ availability_status: 'available' });

      expect(res.statusCode).toEqual(200);
      expect(res.body.message).toBe('Availability updated successfully.');
      expect(res.body.availability_status).toBe('available');

      const profile = await db('maids_profile').where({ user_id: maidId }).first();
      expect(profile.availability_status).toBe('available');
    });

    it('should return 400 for invalid availability status', async () => {
      const res = await request(app)
        .put('/api/maid/availability')
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ availability_status: 'on_vacation' });

      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toContain('Invalid availability status');
    });

    it('should return 401 for unauthenticated access', async () => {
        const res = await request(app)
          .put('/api/maid/availability')
          .send({ availability_status: 'available' });
        expect(res.statusCode).toEqual(401);
    });
  
    it('should return 403 for access with a non-maid token', async () => {
        const res = await request(app)
          .put('/api/maid/availability')
          .set('Authorization', `Bearer ${customerToken}`)
          .send({ availability_status: 'available' });
        expect(res.statusCode).toEqual(403);
    });
  });

  describe('PUT /api/maid/location', () => {
    it('should update location successfully', async () => {
      const newLocation = '12.345,67.890';
      const res = await request(app)
        .put('/api/maid/location')
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ location: newLocation });

      expect(res.statusCode).toEqual(200);
      expect(res.body.message).toBe('Location updated successfully.');
      expect(res.body.location).toBe(newLocation);

      const profile = await db('maids_profile').where({ user_id: maidId }).first();
      expect(profile.location).toBe(newLocation);
    });

    it('should return 400 for invalid location format', async () => {
      const res = await request(app)
        .put('/api/maid/location')
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ location: 'invalid-location' });

      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toBe('Invalid location format. Expected "latitude,longitude".');
    });

    it('should return 400 if location is missing', async () => {
        const res = await request(app)
          .put('/api/maid/location')
          .set('Authorization', `Bearer ${maidToken}`)
          .send({});
  
        expect(res.statusCode).toEqual(400);
        expect(res.body.message).toBe('Location is required.');
    });

    it('should return 401 for unauthenticated access', async () => {
        const res = await request(app)
          .put('/api/maid/location')
          .send({ location: '12.345,67.890' });
        expect(res.statusCode).toEqual(401);
    });
  
    it('should return 403 for access with a non-maid token', async () => {
        const res = await request(app)
          .put('/api/maid/location')
          .set('Authorization', `Bearer ${customerToken}`)
          .send({ location: '12.345,67.890' });
        expect(res.statusCode).toEqual(403);
    });
  });
});