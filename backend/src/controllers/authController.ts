import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import pool from '../db/config.js';
import { AuthRequest } from '../types/index.js';

type UserRow = {
  id: number;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
};

const getJwtExpiresIn = (): SignOptions['expiresIn'] =>
  (process.env.JWT_EXPIRE || '7d') as SignOptions['expiresIn'];

export const register = async (req: AuthRequest, res: Response) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Check if user exists
    const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const result = await pool.query(
      'INSERT INTO users (email, password, first_name, last_name) VALUES ($1, $2, $3, $4) RETURNING id, email',
      [email, hashedPassword, firstName || '', lastName || '']
    );

    const user = result.rows[0];

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: getJwtExpiresIn() }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Failed to register user' });
  }
};

export const login = async (req: AuthRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find user
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: getJwtExpiresIn() }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Failed to login' });
  }
};

export const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const result = await pool.query('SELECT id, email, first_name, last_name FROM users WHERE id = $1', [
      req.user.id,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = result.rows[0];

    res.json({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
};

export const saveCollege = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { collegeId } = req.body;

    if (!collegeId) {
      return res.status(400).json({ message: 'College ID is required' });
    }

    // Check if college exists
    const collegeResult = await pool.query('SELECT id FROM colleges WHERE id = $1', [collegeId]);

    if (collegeResult.rows.length === 0) {
      return res.status(404).json({ message: 'College not found' });
    }

    // Check if already saved
    const existingResult = await pool.query(
      'SELECT id FROM saved_colleges WHERE user_id = $1 AND college_id = $2',
      [req.user.id, collegeId]
    );

    if (existingResult.rows.length > 0) {
      return res.status(400).json({ message: 'College already saved' });
    }

    // Save college
    await pool.query('INSERT INTO saved_colleges (user_id, college_id) VALUES ($1, $2)', [
      req.user.id,
      collegeId,
    ]);

    res.json({ message: 'College saved successfully' });
  } catch (error) {
    console.error('Save college error:', error);
    res.status(500).json({ message: 'Failed to save college' });
  }
};

export const unsaveCollege = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { collegeId } = req.body;

    if (!collegeId) {
      return res.status(400).json({ message: 'College ID is required' });
    }

    // Delete saved college
    await pool.query('DELETE FROM saved_colleges WHERE user_id = $1 AND college_id = $2', [
      req.user.id,
      collegeId,
    ]);

    res.json({ message: 'College unsaved successfully' });
  } catch (error) {
    console.error('Unsave college error:', error);
    res.status(500).json({ message: 'Failed to unsave college' });
  }
};

export const getSavedColleges = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const result = await pool.query(
      `SELECT c.* FROM colleges c
       INNER JOIN saved_colleges sc ON c.id = sc.college_id
       WHERE sc.user_id = $1
       ORDER BY sc.created_at DESC`,
      [req.user.id]
    );

    const colleges = await Promise.all(
      result.rows.map(async (college: { id: number }) => {
        const coursesResult = await pool.query(
          'SELECT course_name FROM college_courses WHERE college_id = $1',
          [college.id]
        );
        return {
          ...college,
          courses: coursesResult.rows.map((r: any) => r.course_name),
        };
      })
    );

    res.json(colleges);
  } catch (error) {
    console.error('Get saved colleges error:', error);
    res.status(500).json({ message: 'Failed to fetch saved colleges' });
  }
};
