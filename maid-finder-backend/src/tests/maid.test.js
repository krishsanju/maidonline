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

  describe('GET /api/maids/search', () => {
    let maidId1, maidId2, maidId3, maidId4;

    beforeEach(async () => {
      await db('bookings').del();
      await db('maids_profile').del();
      await db('users').del();

      // Create maids
      const [maidUser1] = await db('users').insert({ name: 'Maid Near', email: 'maid1@test.com', password_hash: '..', role: 'maid' }).returning('id');
      maidId1 = typeof maidUser1 === 'object' ? maidUser1.id : maidUser1;
      await db('maids_profile').insert({ user_id: maidId1 });

      const [maidUser2] = await db('users').insert({ name: 'Maid Far', email: 'maid2@test.com', password_hash: '..', role: 'maid' }).returning('id');
      maidId2 = typeof maidUser2 === 'object' ? maidUser2.id : maidUser2;
      await db('maids_profile').insert({ user_id: maidId2 });

      const [maidUser3] = await db('users').insert({ name: 'Maid Unavailable', email: 'maid3@test.com', password_hash: '..', role: 'maid' }).returning('id');
      maidId3 = typeof maidUser3 === 'object' ? maidUser3.id : maidUser3;
      await db('maids_profile').insert({ user_id: maidId3 });

      const [maidUser4] = await db('users').insert({ name: 'Maid No Location', email: 'maid4@test.com', password_hash: '..', role: 'maid' }).returning('id');
      maidId4 = typeof maidUser4 === 'object' ? maidUser4.id : maidUser4;
      await db('maids_profile').insert({ user_id: maidId4 });

      // Set up profiles
      // Maid 1: Available, near (user at -74.0, maid at -74.05)
      await db('maids_profile').where({ user_id: maidId1 }).update({ availability_status: 'available', location: '40.7128,-74.05' });
      // Maid 2: Available, far (user at -74.0, maid at -74.1)
      await db('maids_profile').where({ user_id: maidId2 }).update({ availability_status: 'available', location: '40.7128,-74.1' });
      // Maid 3: Unavailable
      await db('maids_profile').where({ user_id: maidId3 }).update({ availability_status: 'unavailable', location: '40.7128,-74.0' });
      // Maid 4: Available, but no location
      await db('maids_profile').where({ user_id: maidId4 }).update({ availability_status: 'available', location: null });
    });

    it('should return available maids sorted by proximity', async () => {
      const userLat = 40.7128;
      const userLon = -74.0;

      const res = await request(app).get(`/api/maids/search?lat=${userLat}&lon=${userLon}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body).toBeInstanceOf(Array);
      expect(res.body.length).toBe(2);

      const returnedIds = res.body.map(m => m.id);
      expect(returnedIds).toContain(maidId1);
      expect(returnedIds).toContain(maidId2);
      expect(returnedIds).not.toContain(maidId3);
      expect(returnedIds).not.toContain(maidId4);

      expect(res.body[0].id).toBe(maidId1);
      expect(res.body[1].id).toBe(maidId2);
      expect(res.body[0].distance).toBeLessThan(res.body[1].distance);
      expect(res.body[0].name).toBe('Maid Near');
    });

    it('should return an empty array if no maids are available', async () => {
      await db('maids_profile').update({ availability_status: 'unavailable' });

      const res = await request(app).get('/api/maids/search?lat=40.7128&lon=-74.0');

      expect(res.statusCode).toEqual(200);
      expect(res.body).toEqual([]);
    });

    it('should return 400 if lat or lon are missing', async () => {
      let res = await request(app).get('/api/maids/search?lat=40.7128');
      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toBe('Latitude (lat) and Longitude (lon) are required.');

      res = await request(app).get('/api/maids/search?lon=-74.0');
      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toBe('Latitude (lat) and Longitude (lon) are required.');
    });

    it('should return 400 if lat or lon are invalid', async () => {
      const res = await request(app).get('/api/maids/search?lat=invalid&lon=-74.0');
      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toBe('Invalid latitude or longitude format.');
    });
  });
});