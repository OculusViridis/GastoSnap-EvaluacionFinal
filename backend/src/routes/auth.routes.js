const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(usuario) {
  return jwt.sign(
    {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post('/registro', async (req, res, next) => {
  try {
    const { nombre, correo, password } = req.body || {};

    if (!nombre || !correo || !password) {
      return res.status(400).json({
        error: 'Los campos nombre, correo y password son obligatorios.',
      });
    }

    const nombreTrimmed = String(nombre).trim();
    const correoNormalized = String(correo).trim().toLowerCase();
    const passwordStr = String(password);

    if (nombreTrimmed.length < 2) {
      return res.status(422).json({
        error: 'El nombre debe tener al menos 2 caracteres.',
      });
    }

    if (!EMAIL_REGEX.test(correoNormalized)) {
      return res.status(422).json({
        error: 'El correo electrónico no tiene un formato válido.',
      });
    }

    if (passwordStr.length < 6) {
      return res.status(422).json({
        error: 'La contraseña debe tener al menos 6 caracteres.',
      });
    }

    const existing = await pool.query(
      'SELECT id FROM usuarios WHERE correo = $1',
      [correoNormalized]
    );
    if (existing.rows.length > 0) {
      return res.status(422).json({
        error: 'El correo electrónico ya está registrado.',
      });
    }

    const passwordHash = await bcrypt.hash(passwordStr, 10);
    const result = await pool.query(
      `INSERT INTO usuarios (nombre, correo, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nombre, correo, creado_en`,
      [nombreTrimmed, correoNormalized, passwordHash]
    );

    const usuario = result.rows[0];
    const token = signToken(usuario);

    return res.status(201).json({
      message: 'Usuario registrado exitosamente.',
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { correo, password } = req.body || {};

    if (!correo || !password) {
      return res.status(400).json({
        error: 'Los campos correo y password son obligatorios.',
      });
    }

    const correoNormalized = String(correo).trim().toLowerCase();
    const result = await pool.query(
      'SELECT id, nombre, correo, password_hash FROM usuarios WHERE correo = $1',
      [correoNormalized]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'Credenciales inválidas.',
      });
    }

    const usuario = result.rows[0];
    const validPassword = await bcrypt.compare(String(password), usuario.password_hash);
    if (!validPassword) {
      return res.status(401).json({
        error: 'Credenciales inválidas.',
      });
    }

    const token = signToken(usuario);

    return res.status(200).json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
