require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const tasksRouter = require('./routes/tasks');

const app = express();
const port = process.env.PORT || 3001;
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5500';

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigin === '*' || origin === allowedOrigin) return callback(null, true);
    return callback(new Error('Origem não permitida pelo CORS.'));
  }
}));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'TaskFlow API' });
});
app.use('/api/tasks', tasksRouter);

app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(500).json({ error: 'Erro interno da API.' });
});

app.listen(port, () => {
  console.log(`TaskFlow API disponível na porta ${port}`);
});
