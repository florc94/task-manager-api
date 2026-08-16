import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import * as tasksService from './tasks.service';

function getOwnerId(req: Request): string {
  if (!req.user) throw ApiError.unauthorized();
  return req.user.sub;
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await tasksService.listTasks(getOwnerId(req), req.query);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await tasksService.getTaskById(getOwnerId(req), req.params.id);
    res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await tasksService.createTask(getOwnerId(req), req.body);
    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await tasksService.updateTask(getOwnerId(req), req.params.id, req.body);
    res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await tasksService.deleteTask(getOwnerId(req), req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
