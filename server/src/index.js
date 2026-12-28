import { app } from './app.js';
import { pool } from './db.js';

const server = app.listen(process.env.PORT ?? 3000);

process.on('SIGTERM', () => server.close(() => pool.end()));
