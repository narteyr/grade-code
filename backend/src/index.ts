import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import assignmentsRouter from './routes/assignments';
import coursesRouter from './routes/courses';
import studentsRouter from './routes/students';
import submissionsRouter from './routes/submissions';
import gradingRouter from './routes/grading';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Grade Code API is running' });
});

// API routes
app.get('/api', (req: Request, res: Response) => {
  res.json({ message: 'Grade Code API v1.0' });
});

app.use('/api/assignments', assignmentsRouter);
app.use('/api/courses', coursesRouter);
app.use('/api/students', studentsRouter);
app.use('/api/submissions', submissionsRouter);
app.use('/api/grading', gradingRouter);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Health check: http://localhost:${PORT}/health`);
});

export default app;
