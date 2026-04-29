import { Response } from 'express';
import pool from '../db/config.js';
import { AuthRequest } from '../types/index.js';

// Simple rank-based predictor logic
const predictColleges = (exam: string, rank: number) => {
  // JEE Main / Advanced prediction
  if (exam.toUpperCase() === 'JEE') {
    if (rank <= 500) {
      return [1, 2]; // IIT Bombay, IIT Delhi
    } else if (rank <= 3000) {
      return [3]; // NIT Trichy
    } else if (rank <= 6000) {
      return [4, 6, 7]; // BITS Pilani, VIT, Manipal
    } else if (rank <= 20000) {
      return [5, 8, 9]; // Delhi University, BITS Hyderabad, Anna University
    } else {
      return [5, 8, 9, 10]; // All colleges
    }
  }

  // NEET prediction
  if (exam.toUpperCase() === 'NEET') {
    if (rank <= 1000) {
      return [1, 2]; // IIT Bombay, IIT Delhi
    } else if (rank <= 5000) {
      return [3, 4]; // NIT Trichy, BITS Pilani
    } else {
      return [5, 6, 7, 8, 9, 10]; // Other colleges
    }
  }

  // Default for other exams
  return [1, 2, 3, 4, 5];
};

export const predict = async (req: AuthRequest, res: Response) => {
  try {
    const { exam, rank } = req.body;

    if (!exam || !rank) {
      return res.status(400).json({ message: 'Exam and rank are required' });
    }

    if (isNaN(rank) || rank < 1) {
      return res.status(400).json({ message: 'Rank must be a positive number' });
    }

    // Get predicted college IDs
    const predictedIds = predictColleges(exam, parseInt(rank));

    // Fetch college details
    const colleges = await Promise.all(
      predictedIds.map(async (collegeId) => {
        const result = await pool.query('SELECT * FROM colleges WHERE id = $1', [collegeId]);
        if (result.rows.length === 0) return null;

        const college = result.rows[0];
        const coursesResult = await pool.query(
          'SELECT course_name FROM college_courses WHERE college_id = $1',
          [collegeId]
        );

        return {
          ...college,
          courses: coursesResult.rows.map((r: any) => r.course_name),
          match: rank <= college.max_rank && rank >= college.min_rank ? 'Perfect Match' : 'Possible Match',
        };
      })
    );

    const validColleges = colleges.filter(Boolean);

    res.json({
      exam,
      rank,
      colleges: validColleges,
    });
  } catch (error) {
    console.error('Predict error:', error);
    res.status(500).json({ message: 'Failed to predict colleges' });
  }
};

export const getAvailableExams = async (req: AuthRequest, res: Response) => {
  try {
    const exams = ['JEE', 'NEET', 'CAT', 'GATE', 'KVPY'];

    res.json(exams);
  } catch (error) {
    console.error('Get exams error:', error);
    res.status(500).json({ message: 'Failed to fetch exams' });
  }
};
