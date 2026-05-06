import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { connectDatabase, getCollections, nextSequence } from '../db/config.js';
import { AuthRequest } from '../types/index.js';

const getJwtExpiresIn = (): SignOptions['expiresIn'] =>
  (process.env.JWT_EXPIRE || '7d') as SignOptions['expiresIn'];

export const register = async (req: AuthRequest, res: Response) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    await connectDatabase();
    const { users } = getCollections();

    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const now = new Date().toISOString();
    const id = await nextSequence('users');

    await users.insertOne({
      id,
      email,
      password: hashedPassword,
      first_name: firstName || '',
      last_name: lastName || '',
      savedCollegeIds: [],
      created_at: now,
      updated_at: now,
    });

    const token = jwt.sign(
      { id, email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: getJwtExpiresIn() }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id,
        email,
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

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    await connectDatabase();
    const { users } = getCollections();

    const user = await users.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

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

    await connectDatabase();
    const { users } = getCollections();

    const user = await users.findOne({ id: req.user.id });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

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
    const collegeIdNumber = Number(collegeId);

    if (!collegeId) {
      return res.status(400).json({ message: 'College ID is required' });
    }

    await connectDatabase();
    const { colleges, users } = getCollections();

    const college = await colleges.findOne({ id: collegeIdNumber });
    if (!college) {
      return res.status(404).json({ message: 'College not found' });
    }

    const result = await users.updateOne(
      { id: req.user.id },
      { $addToSet: { savedCollegeIds: collegeIdNumber } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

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
    const collegeIdNumber = Number(collegeId);

    if (!collegeId) {
      return res.status(400).json({ message: 'College ID is required' });
    }

    await connectDatabase();
    const { users } = getCollections();

    const result = await users.updateOne(
      { id: req.user.id },
      { $pull: { savedCollegeIds: collegeIdNumber } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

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

    await connectDatabase();
    const { users, colleges } = getCollections();

    const user = await users.findOne({ id: req.user.id });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const savedIds = user.savedCollegeIds || [];

    if (savedIds.length === 0) {
      return res.json([]);
    }

    const savedColleges = await colleges.find({ id: { $in: savedIds } }).toArray();
    const collegeMap = new Map(savedColleges.map((college) => [college.id, college]));

    const orderedColleges = savedIds
      .map((id) => collegeMap.get(id))
      .filter((college): college is NonNullable<typeof college> => Boolean(college));

    res.json(orderedColleges);
  } catch (error) {
    console.error('Get saved colleges error:', error);
    res.status(500).json({ message: 'Failed to fetch saved colleges' });
  }
};
