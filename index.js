import express from 'express';
import app from './server.js';

const handler = express();
handler.use(app);

export default handler;
