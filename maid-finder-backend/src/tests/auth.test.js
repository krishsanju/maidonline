const request = require('supertest');
const app = require('../app');
const db = require('../db/connection');

describe('Auth Endpoints', () => {
  beforeAll(async () => {
    // Run migrations to set up the test database schema
    await db.migrate.latest();
  });

  beforeEach(async () => {
    // Clean up the database before each test
    await db('bookings').del();
    await db('maids_profile').del();
    await db('users').del();
  });

  afterAll(async () => {
    // Destroy the database connection after all tests
    await db.destroy();
  });

  describe('POST /api/register', () => {
    it('should register a new customer successfully', async () => {
      const res = await request(app)
        .post('/api/register')
        .send({
          name: 'Test Customer',
          email: 'customer@test.com',
          password: 'password123',
          role: 'customer',
        });
      
      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('message', 'User registered successfully.');

      const user = await db('users').where({ email: 'customer@test.com' }).first();
      expect(user).toBeDefined();
      expect(user.name).toBe('Test Customer');
      expect(user.role).toBe('customer');
    });

    it('should register a new maid successfully and create a profile', async () => {
      const res = await request(app)
        .post('/api/register')
        .send({
          name: 'Test Maid',
          email: 'maid@test.com',
          password: 'password123',
          role: 'maid',
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('message', 'User registered successfully.');

      const user = await db('users').where({ email: 'maid@test.com' }).first();
      expect(user).toBeDefined();
      expect(user.role).toBe('maid');

      const profile = await db('maids_profile').where({ user_id: user.id }).first();
      expect(profile).toBeDefined();
      expect(profile.availability_status).toBe('unavailable');
    });

    it('should fail to register with a duplicate email', async () => {
      await request(app)
        .post('/api/register')
        .send({
          name: 'First User',
          email: 'duplicate@test.com',
          password: 'password123',
          role: 'customer',
        });

      const res = await request(app)
        .post('/api/register')
        .send({
          name: 'Second User',
          email: 'duplicate@test.com',
          password: 'password123',
          role: 'maid',
        });

      expect(res.statusCode).toEqual(409);
      expect(res.body).toHaveProperty('message', 'Email already in use.');
    });

    it('should fail to register with an invalid role', async () => {
        const res = await request(app)
          .post('/api/register')
          .send({
            name: 'Invalid Role User',
            email: 'invalid@test.com',
            password: 'password123',
            role: 'admin',
          });
  
        expect(res.statusCode).toEqual(400);
        expect(res.body).toHaveProperty('message', 'Invalid role specified.');
    });

    it('should fail to register with missing fields', async () => {
        const res = await request(app)
          .post('/api/register')
          .send({
            name: 'Missing Fields',
            email: 'missing@test.com',
          });
  
        expect(res.statusCode).toEqual(400);
        expect(res.body).toHaveProperty('message', 'All fields are required.');
    });
  });

  describe('POST /api/login', () => {
    beforeEach(async () => {
        // Create a user to test login
        await request(app)
          .post('/api/register')
          .send({
            name: 'Login User',
            email: 'login@test.com',
            password: 'password123',
            role: 'customer',
          });
    });

    it('should log in a user successfully and return a token', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({
          email: 'login@test.com',
          password: 'password123',
        });

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('token');
    });

    it('should fail to log in with an incorrect password', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({
          email: 'login@test.com',
          password: 'wrongpassword',
        });

      expect(res.statusCode).toEqual(401);
      expect(res.body).toHaveProperty('message', 'Invalid credentials.');
    });

    it('should fail to log in with a non-existent email', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({
          email: 'nonexistent@test.com',
          password: 'password123',
        });

      expect(res.statusCode).toEqual(401);
      expect(res.body).toHaveProperty('message', 'Invalid credentials.');
    });
  });
});