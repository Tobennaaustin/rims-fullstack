import request from 'supertest';
import { Types } from 'mongoose';
import { createApp } from '@/app';
import { userService } from '@/modules/user/user.service';
import { Role } from '@/constants/roles';

const app = createApp();
const seedActor = new Types.ObjectId().toString();

async function seedUser(username: string, role: Role) {
  return userService.create(
    { username, fullName: username, password: 'Password123', role },
    seedActor,
  );
}

async function login(username: string, password = 'Password123') {
  const res = await request(app).post('/api/v1/auth/login').send({ username, password });
  return res;
}

describe('Auth API', () => {
  it('logs in a valid user and returns an access token', async () => {
    await seedUser('admin', Role.ADMINISTRATOR);
    const res = await login('admin');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.tokens.accessToken).toBe('string');
    expect(res.body.data.user.username).toBe('admin');
  });

  it('rejects invalid credentials', async () => {
    await seedUser('admin', Role.ADMINISTRATOR);
    const res = await login('admin', 'WrongPass1');
    expect(res.status).toBe(401);
  });

  it('rejects access to protected routes without a token', async () => {
    const res = await request(app).get('/api/v1/users');
    expect(res.status).toBe(401);
  });
});

describe('RBAC enforcement', () => {
  it('allows an administrator to list users', async () => {
    await seedUser('admin', Role.ADMINISTRATOR);
    const { body } = await login('admin');
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${body.data.tokens.accessToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('forbids a sales clerk from listing users', async () => {
    await seedUser('clerk', Role.SALES_CLERK);
    const { body } = await login('clerk');
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${body.data.tokens.accessToken}`);
    expect(res.status).toBe(403);
  });

  it('forbids an inventory clerk from creating a sale', async () => {
    await seedUser('stock', Role.INVENTORY_CLERK);
    const { body } = await login('stock');
    const res = await request(app)
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${body.data.tokens.accessToken}`)
      .send({ paymentMethod: 'CASH', amountPaid: 100, items: [] });
    expect(res.status).toBe(403);
  });
});
