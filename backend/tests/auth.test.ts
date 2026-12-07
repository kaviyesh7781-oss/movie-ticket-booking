import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { createUser, login, TEST_PASSWORD, unique } from './helpers/fixtures';

describe('auth API', () => {
  it('registers a new account and never returns the password hash', async () => {
    const email = `${unique('register')}@test.nextrow.dev`;

    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Riya Sharma', email, phone: '9876543210', password: TEST_PASSWORD })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.user).toMatchObject({ email, name: 'Riya Sharma', role: 'USER' });
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
    expect(JSON.stringify(response.body)).not.toContain(TEST_PASSWORD);
  });

  it('rejects duplicate emails', async () => {
    const { email } = await createUser();

    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Another User', email, phone: '9876543211', password: TEST_PASSWORD })
      .expect(409);

    expect(response.body).toMatchObject({ success: false, errorCode: 'EMAIL_ALREADY_REGISTERED' });
  });

  it('validates weak passwords and bad phone numbers', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'A',
        email: 'not-an-email',
        phone: '12345',
        password: 'weak',
      })
      .expect(422);

    expect(response.body.success).toBe(false);
    expect(response.body.errorCode).toBe('VALIDATION_ERROR');
    const paths = response.body.details.map((issue: { path: string }) => issue.path);
    expect(paths).toEqual(expect.arrayContaining(['name', 'email', 'phone', 'password']));
  });

  it('logs in, reads the profile and rejects wrong credentials', async () => {
    const { email, user } = await createUser();
    const token = await login(email);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(me.body.data).toMatchObject({ id: user.id, email, bookingCount: 0 });
    expect(me.body.data.passwordHash).toBeUndefined();

    await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'WrongPassword1' })
      .expect(401);

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'missing@test.nextrow.dev', password: TEST_PASSWORD })
      .expect(401);
  });

  it('requires a valid bearer token', async () => {
    const missing = await request(app).get('/api/auth/me').expect(401);
    expect(missing.body.errorCode).toBe('UNAUTHORIZED');

    const malformed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token')
      .expect(401);
    expect(malformed.body.errorCode).toBe('AUTH_TOKEN_INVALID');
  });

  it('revokes the token after logout and after a password change', async () => {
    const { email } = await createUser();
    const token = await login(email);

    await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const revoked = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
    expect(revoked.body.errorCode).toBe('AUTH_TOKEN_REVOKED');

    const freshToken = await login(email);
    await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${freshToken}`)
      .send({ currentPassword: TEST_PASSWORD, newPassword: 'BrandNew@123' })
      .expect(200);

    await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${freshToken}`)
      .expect(401);

    await login(email, 'BrandNew@123');
  });

  it('updates the profile with validation', async () => {
    const { email } = await createUser();
    const token = await login(email);

    const updated = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Name', phone: '9123456789' })
      .expect(200);
    expect(updated.body.data).toMatchObject({ name: 'Updated Name', phone: '9123456789' });

    await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ phone: '123' })
      .expect(422);
  });
});
