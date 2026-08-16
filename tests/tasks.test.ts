import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/db';

const testUser = {
  name: 'Tasks Test User',
  email: 'tasks-test@example.com',
  password: 'Password123',
};

let accessToken: string;
let createdTaskId: string;

beforeAll(async () => {
  const res = await request(app).post('/api/auth/register').send(testUser);
  accessToken = res.body.data.accessToken;
});

afterAll(async () => {
  const user = await prisma.user.findUnique({ where: { email: testUser.email } });
  if (user) {
    await prisma.task.deleteMany({ where: { ownerId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }
  await prisma.$disconnect();
});

describe('Tasks endpoints', () => {
  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });

  it('creates a new task', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Write integration tests', priority: 'HIGH' });

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Write integration tests');
    createdTaskId = res.body.data.id;
  });

  it('lists tasks with pagination metadata', async () => {
    const res = await request(app)
      .get('/api/tasks?page=1&limit=5')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.tasks)).toBe(true);
    expect(res.body.pagination).toMatchObject({ currentPage: 1, limit: 5 });
  });

  it('filters tasks by priority', async () => {
    const res = await request(app)
      .get('/api/tasks?priority=HIGH')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.tasks.every((t: { priority: string }) => t.priority === 'HIGH')).toBe(true);
  });

  it('updates a task', async () => {
    const res = await request(app)
      .patch(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('COMPLETED');
  });

  it('returns 404 for a task that does not belong to the user', async () => {
    const res = await request(app)
      .get('/api/tasks/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(404);
  });

  it('deletes a task', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(204);
  });
});
