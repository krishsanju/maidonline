const request = require('supertest');
const app = require('../app');
const db = require('../db/connection');

describe('Booking Endpoints', () => {
  let customerToken, maidToken, otherMaidToken;
  let customerId, maidId, otherMaidId;

  beforeAll(async () => {
    await db.migrate.latest();
  });

  beforeEach(async () => {
    await db('bookings').del();
    await db('maids_profile').del();
    await db('users').del();

    // Register and login a customer
    const customerRes = await request(app).post('/api/register').send({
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
    const customerUser = await db('users').where({ email: 'customer@test.com' }).first();
    customerId = customerUser.id;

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

    // Register and login another maid
    await request(app).post('/api/register').send({
        name: 'Other Maid',
        email: 'othermaid@test.com',
        password: 'password123',
        role: 'maid',
    });
    const otherMaidLoginRes = await request(app).post('/api/login').send({
        email: 'othermaid@test.com',
        password: 'password123',
    });
    otherMaidToken = otherMaidLoginRes.body.token;
    const otherMaidUser = await db('users').where({ email: 'othermaid@test.com' }).first();
    otherMaidId = otherMaidUser.id;
  });

  afterAll(async () => {
    await db.destroy();
  });

  describe('POST /api/bookings', () => {
    it('should allow a customer to create a booking request', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ maid_id: maidId });

      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.customer_id).toBe(customerId);
      expect(res.body.maid_id).toBe(maidId);
      expect(res.body.job_status).toBe('pending');

      const bookingInDb = await db('bookings').where({ id: res.body.id }).first();
      expect(bookingInDb).toBeDefined();
    });

    it('should return 403 if a maid tries to create a booking', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ maid_id: otherMaidId });

      expect(res.statusCode).toEqual(403);
      expect(res.body.message).toBe('Access forbidden. Customers only.');
    });

    it('should return 401 for unauthenticated requests', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .send({ maid_id: maidId });

      expect(res.statusCode).toEqual(401);
    });

    it('should return 400 if maid_id is missing', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({});

      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toBe('maid_id is required.');
    });

    it('should return 404 if the maid does not exist', async () => {
      const nonExistentMaidId = 9999;
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ maid_id: nonExistentMaidId });

      expect(res.statusCode).toEqual(404);
      expect(res.body.message).toBe('Maid not found.');
    });

    it('should return 404 if the target user is not a maid', async () => {
        const res = await request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${customerToken}`)
          .send({ maid_id: customerId }); // Trying to book another customer
  
        expect(res.statusCode).toEqual(404);
        expect(res.body.message).toBe('Maid not found.');
      });
  });

  describe('PUT /api/bookings/:id/respond', () => {
    let bookingId;

    beforeEach(async () => {
      const [newBooking] = await db('bookings').insert({
        customer_id: customerId,
        maid_id: maidId,
        job_status: 'pending',
      }).returning('id');
      bookingId = typeof newBooking === 'object' ? newBooking.id : newBooking;
    });

    it('should allow the assigned maid to accept a booking', async () => {
      const res = await request(app)
        .put(`/api/bookings/${bookingId}/respond`)
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ status: 'accepted' });

      expect(res.statusCode).toEqual(200);
      expect(res.body.job_status).toBe('accepted');

      const bookingInDb = await db('bookings').where({ id: bookingId }).first();
      expect(bookingInDb.job_status).toBe('accepted');
    });

    it('should allow the assigned maid to reject a booking', async () => {
      const res = await request(app)
        .put(`/api/bookings/${bookingId}/respond`)
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ status: 'rejected' });

      expect(res.statusCode).toEqual(200);
      expect(res.body.job_status).toBe('rejected');

      const bookingInDb = await db('bookings').where({ id: bookingId }).first();
      expect(bookingInDb.job_status).toBe('rejected');
    });

    it('should return 403 if a different maid tries to respond', async () => {
      const res = await request(app)
        .put(`/api/bookings/${bookingId}/respond`)
        .set('Authorization', `Bearer ${otherMaidToken}`)
        .send({ status: 'accepted' });

      expect(res.statusCode).toEqual(403);
      expect(res.body.message).toBe('You are not authorized to respond to this booking.');
    });

    it('should return 403 if a customer tries to respond', async () => {
      const res = await request(app)
        .put(`/api/bookings/${bookingId}/respond`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ status: 'accepted' });

      expect(res.statusCode).toEqual(403);
      expect(res.body.message).toBe('Access forbidden. Maids only.');
    });

    it('should return 400 for an invalid status', async () => {
      const res = await request(app)
        .put(`/api/bookings/${bookingId}/respond`)
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ status: 'completed' });

      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toBe('Invalid status provided. Must be "accepted" or "rejected".');
    });

    it('should return 404 for a non-existent booking', async () => {
      const nonExistentBookingId = 9999;
      const res = await request(app)
        .put(`/api/bookings/${nonExistentBookingId}/respond`)
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ status: 'accepted' });

      expect(res.statusCode).toEqual(404);
      expect(res.body.message).toBe('Booking not found.');
    });

    it('should prevent responding to a booking that is not pending', async () => {
      // First, accept the booking
      await request(app)
        .put(`/api/bookings/${bookingId}/respond`)
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ status: 'accepted' });

      // Try to reject it afterwards
      const res = await request(app)
        .put(`/api/bookings/${bookingId}/respond`)
        .set('Authorization', `Bearer ${maidToken}`)
        .send({ status: 'rejected' });

      expect(res.statusCode).toEqual(400);
      expect(res.body.message).toBe('Booking has already been accepted.');
    });
  });
});