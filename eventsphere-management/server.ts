import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './backend/config/db.ts';
import { seedDatabaseIfEmpty } from './backend/utils/seed.ts';
import { UPLOAD_DIR } from './backend/middleware/upload.ts';
import apiRouter from './backend/routes/index.ts';

dotenv.config();

async function bootstrap() {
  const app = express();
  const PORT = 3000;

  app.set('trust proxy', 1);

  const allowedOrigins = new Set<string>(['http://localhost:3000', 'http://127.0.0.1:3000']);
  if (process.env.APP_URL) {
    allowedOrigins.add(process.env.APP_URL.replace(/\/$/, ''));
  }

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
          return cb(null, true);
        }
        return cb(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded files safely
  app.use('/uploads', express.static(UPLOAD_DIR));

  // Connect database and seed initial academic demo data if empty
  await connectDatabase();
  await seedDatabaseIfEmpty();

  // Mount backend REST API
  app.use('/api', apiRouter);

  // Global API error handler (catches multer / validation errors)
  app.use('/api', (err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err?.message || err);
    res.status(err?.status || 400).json({ error: err?.message || 'Request processing error.' });
  });

  // Frontend middleware or production static build
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build missing.');
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EventSphere Management server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
