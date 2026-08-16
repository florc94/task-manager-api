import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import * as tasksController from './tasks.controller';
import { createTaskSchema, listTasksSchema, updateTaskSchema } from './tasks.schema';

const router = Router();

router.use(authenticate); // all task routes require a valid access token

/**
 * @route   GET /api/tasks?page=1&limit=10&status=PENDING&priority=HIGH&search=foo&sortBy=dueDate&sortOrder=asc
 * @desc    List the authenticated user's tasks with filtering, search, sorting and pagination
 * @access  Private
 */
router.get('/', validate(listTasksSchema), tasksController.list);

/**
 * @route   GET /api/tasks/:id
 * @desc    Get a single task by id
 * @access  Private
 */
router.get('/:id', tasksController.getOne);

/**
 * @route   POST /api/tasks
 * @desc    Create a new task
 * @access  Private
 */
router.post('/', validate(createTaskSchema), tasksController.create);

/**
 * @route   PATCH /api/tasks/:id
 * @desc    Update an existing task
 * @access  Private
 */
router.patch('/:id', validate(updateTaskSchema), tasksController.update);

/**
 * @route   DELETE /api/tasks/:id
 * @desc    Delete a task
 * @access  Private
 */
router.delete('/:id', tasksController.remove);

export default router;
