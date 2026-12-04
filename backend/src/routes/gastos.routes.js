const fs = require('fs');
const path = require('path');
const express = require('express');
const pool = require('../config/db');
const authenticateToken = require('../middleware/auth');
const { upload, uploadsDir } = require('../middleware/upload');

const router = express.Router();

const VALID_CATEGORIAS = new Set([
  'Alimentación',
  'Transporte',
  'Servicios',
  'Entretenimiento',
  'Otros',
]);

function removeUploadedFile(file) {
  if (file && file.path) {
    fs.unlink(file.path, () => {});
  }
}

function buildPublicReciboUrl(req, storedFilename) {
  if (!storedFilename) return null;
  if (storedFilename.startsWith('http://') || storedFilename.startsWith('https://')) {
    return storedFilename;
  }
  const cleanName = path.basename(storedFilename);
  return `${req.protocol}://${req.get('host')}/uploads/${cleanName}`;
}

function isFutureDate(dateStr) {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return true;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return parsed > today;
}

router.use(authenticateToken);

router.post('/', upload.single('recibo'), async (req, res, next) => {
  try {
    const { descripcion, monto, categoria, fecha, nota } = req.body || {};

    if (!descripcion || monto === undefined || monto === null || monto === '' || !categoria || !fecha) {
      removeUploadedFile(req.file);
      return res.status(400).json({
        error: 'Los campos descripcion, monto, categoria y fecha son obligatorios.',
      });
    }

    const descTrimmed = String(descripcion).trim();
    if (descTrimmed.length < 3 || descTrimmed.length > 50) {
      removeUploadedFile(req.file);
      return res.status(422).json({
        error: 'La descripción debe tener entre 3 y 50 caracteres.',
      });
    }

    const montoNum = Number(monto);
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      removeUploadedFile(req.file);
      return res.status(422).json({
        error: 'El monto debe ser un número mayor que 0.',
      });
    }

    if (!/^\d+(\.\d{1,2})?$/.test(String(monto).trim())) {
      removeUploadedFile(req.file);
      return res.status(422).json({
        error: 'El monto debe tener máximo 2 decimales.',
      });
    }

    if (!VALID_CATEGORIAS.has(categoria)) {
      removeUploadedFile(req.file);
      return res.status(422).json({
        error: 'La categoría seleccionada no es válida.',
      });
    }

    const fechaStr = String(fecha).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaStr) || isFutureDate(fechaStr)) {
      removeUploadedFile(req.file);
      return res.status(422).json({
        error: 'La fecha es inválida o no puede ser una fecha futura.',
      });
    }

    const notaTrimmed = nota !== undefined && nota !== null ? String(nota).trim() : '';
    if (categoria === 'Otros' && notaTrimmed.length === 0) {
      removeUploadedFile(req.file);
      return res.status(422).json({
        error: 'La nota es obligatoria cuando la categoría es "Otros".',
      });
    }
    if (notaTrimmed.length > 150) {
      removeUploadedFile(req.file);
      return res.status(422).json({
        error: 'La nota no puede exceder los 150 caracteres.',
      });
    }

    if (montoNum >= 100 && !req.file) {
      return res.status(422).json({
        error: 'La imagen del recibo es obligatoria para gastos iguales o mayores a Q100.00.',
      });
    }

    const storedPath = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await pool.query(
      `INSERT INTO gastos (usuario_id, descripcion, monto, categoria, fecha, nota, recibo_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, usuario_id, descripcion, monto, categoria, TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha, nota, recibo_url, creado_en`,
      [
        req.user.id,
        descTrimmed,
        montoNum.toFixed(2),
        categoria,
        fechaStr,
        notaTrimmed || null,
        storedPath,
      ]
    );

    const gasto = result.rows[0];
    return res.status(201).json({
      ...gasto,
      monto: Number(gasto.monto),
      recibo_url: buildPublicReciboUrl(req, gasto.recibo_url),
    });
  } catch (err) {
    removeUploadedFile(req.file);
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, usuario_id, descripcion, monto, categoria,
              TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha,
              nota, recibo_url, creado_en
       FROM gastos
       WHERE usuario_id = $1
       ORDER BY fecha DESC, id DESC`,
      [req.user.id]
    );

    const gastos = result.rows.map((gasto) => ({
      ...gasto,
      monto: Number(gasto.monto),
      recibo_url: buildPublicReciboUrl(req, gasto.recibo_url),
    }));

    return res.status(200).json(gastos);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const gastoId = Number(req.params.id);
    if (!Number.isInteger(gastoId) || gastoId <= 0) {
      return res.status(400).json({
        error: 'El ID del gasto debe ser un número entero válido.',
      });
    }

    const result = await pool.query(
      `DELETE FROM gastos
       WHERE id = $1 AND usuario_id = $2
       RETURNING id, recibo_url`,
      [gastoId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Gasto no encontrado.',
      });
    }

    const deleted = result.rows[0];
    if (deleted.recibo_url) {
      const filePath = path.join(uploadsDir, path.basename(deleted.recibo_url));
      fs.unlink(filePath, () => {});
    }

    return res.status(200).json({
      message: 'Gasto eliminado correctamente.',
      id: deleted.id,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
