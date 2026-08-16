import { prisma } from '../../config/db';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination';
import { CreateTaskInput, UpdateTaskInput } from './tasks.schema';

interface ListTasksQuery {
  page?: string;
  limit?: string;
  status?: string;
  priority?: string;
  search?: string;
  sortBy?: 'createdAt' | 'dueDate' | 'priority' | 'title';
  sortOrder?: 'asc' | 'desc';
}

// Loosely typed on purpose: these objects are handed directly to Prisma's
// findMany/count, whose exact generated types (Prisma.TaskWhereInput, etc.)
// depend on `prisma generate` having run against schema.prisma. Keeping the
// shape explicit here avoids a hard compile-time coupling to generated types
// while remaining structurally correct for Prisma's query engine at runtime.
type TaskWhere = {
  ownerId: string;
  status?: string;
  priority?: string;
  OR?: Array<{ title?: { contains: string; mode: 'insensitive' }; description?: { contains: string; mode: 'insensitive' } }>;
};

type TaskOrderBy = Record<string, 'asc' | 'desc'>;

export async function listTasks(ownerId: string, query: ListTasksQuery) {
  const { page, limit, skip } = parsePagination(query as Record<string, unknown>);

  const where: TaskWhere = {
    ownerId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.search
      ? {
          OR: [
            { title: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const orderBy: TaskOrderBy = {
    [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
  };

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({ where, orderBy, skip, take: limit }),
    prisma.task.count({ where }),
  ]);

  return {
    tasks,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function getTaskById(ownerId: string, taskId: string) {
  const task = await prisma.task.findFirst({ where: { id: taskId, ownerId } });

  if (!task) {
    throw ApiError.notFound('Task not found');
  }

  return task;
}

export async function createTask(ownerId: string, input: CreateTaskInput) {
  return prisma.task.create({
    data: { ...input, ownerId },
  });
}

export async function updateTask(ownerId: string, taskId: string, input: UpdateTaskInput) {
  await getTaskById(ownerId, taskId); // ensures task exists and belongs to owner

  return prisma.task.update({
    where: { id: taskId },
    data: input,
  });
}

export async function deleteTask(ownerId: string, taskId: string) {
  await getTaskById(ownerId, taskId);

  await prisma.task.delete({ where: { id: taskId } });
}
