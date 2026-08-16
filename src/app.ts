import cors from 'cors';
import express, { Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import authRoutes from './modules/auth/auth.routes';
import tasksRoutes from './modules/tasks/tasks.routes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan(process.env.NODE_ENV === 'test' ? 'dev' : 'combined'));

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: 'API is up and running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', tasksRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
