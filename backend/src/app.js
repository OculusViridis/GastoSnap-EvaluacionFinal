const express = require('express');
const cors = require('cors');
const multer = require('multer');
const authRoutes = require('./routes/auth.routes');
const gastosRoutes = require('./routes/gastos.routes');
const { uploadsDir } = require('./middleware/upload');

const app = express();
app.disable('etag');

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/gastos', gastosRoutes);

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(422).json({
        error: 'La imagen excede el tamaño máximo permitido de 5 MB.',
      });
    }
    return res.status(400).json({ error: err.message });
  }

  const status = err.statusCode || 500;
  const message = status >= 500 ? 'Error interno del servidor.' : err.message;
  if (status >= 500) {
    console.error(err);
  }
  return res.status(status).json({ error: message });
});

module.exports = app;
