import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.js';
import employeeRoutes from './routes/employees.js';
import roomRoutes from './routes/rooms.js';
import checkInRoutes from './routes/check-in.js';
import checkOutRoutes from './routes/check-out.js';
import adminRoutes from './routes/admin.js';
import { getDb } from './database/index.js';
import { errorHandler } from './middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app: express.Application = express();

getDb();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/check-in', checkInRoutes);
app.use('/api/check-out', checkOutRoutes);
app.use('/api/admin', adminRoutes);

app.use(
  '/api/health',
  (req: Request, res: Response): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    });
  },
);

app.use(errorHandler);

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  });
});

export default app;
