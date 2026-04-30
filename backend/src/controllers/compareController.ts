import { Response } from 'express';
import pool from '../db/config.js';
import { AuthRequest } from '../types/index.js';

type ComparisonRow = {
  id: number;
  college_ids: number[];
  created_at: string;
};

export const saveComparison = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { collegeIds } = req.body;

    if (!collegeIds || !Array.isArray(collegeIds) || collegeIds.length < 2 || collegeIds.length > 3) {
      return res.status(400).json({ message: 'Please select 2-3 colleges' });
    }

    // Verify all colleges exist
    for (const collegeId of collegeIds) {
      const result = await pool.query('SELECT id FROM colleges WHERE id = $1', [collegeId]);
      if (result.rows.length === 0) {
        return res.status(404).json({ message: `College ${collegeId} not found` });
      }
    }

    // Save comparison
    await pool.query('INSERT INTO comparisons (user_id, college_ids) VALUES ($1, $2)', [
      req.user.id,
      collegeIds,
    ]);

    res.json({ message: 'Comparison saved successfully' });
  } catch (error) {
    console.error('Save comparison error:', error);
    res.status(500).json({ message: 'Failed to save comparison' });
  }
};

export const getComparisons = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const result = await pool.query('SELECT id, college_ids, created_at FROM comparisons WHERE user_id = $1 ORDER BY created_at DESC', [
      req.user.id,
    ]);

    const comparisons = await Promise.all(
      result.rows.map(async (row: ComparisonRow) => {
        const colleges = await Promise.all(
          row.college_ids.map(async (collegeId: number) => {
            const collegeResult = await pool.query('SELECT * FROM colleges WHERE id = $1', [collegeId]);
            if (collegeResult.rows.length === 0) return null;
            
            const college = collegeResult.rows[0];
            const coursesResult = await pool.query(
              'SELECT course_name FROM college_courses WHERE college_id = $1',
              [collegeId]
            );
            
            return {
              ...college,
              courses: coursesResult.rows.map((r: any) => r.course_name),
            };
          })
        );

        return {
          id: row.id,
          colleges: colleges.filter(Boolean),
          createdAt: row.created_at,
        };
      })
    );

    res.json(comparisons);
  } catch (error) {
    console.error('Get comparisons error:', error);
    res.status(500).json({ message: 'Failed to fetch comparisons' });
  }
};

export const deleteComparison = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { id } = req.params;

    const result = await pool.query('DELETE FROM comparisons WHERE id = $1 AND user_id = $2 RETURNING id', [
      id,
      req.user.id,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Comparison not found' });
    }

    res.json({ message: 'Comparison deleted successfully' });
  } catch (error) {
    console.error('Delete comparison error:', error);
    res.status(500).json({ message: 'Failed to delete comparison' });
  }
};

export const compareColleges = async (req: AuthRequest, res: Response) => {
  try {
    const { ids } = req.query;

    if (!ids) {
      return res.status(400).json({ message: 'College IDs are required' });
    }

    const collegeIds = (ids as string).split(',').map((id) => parseInt(id));

    const colleges = await Promise.all(
      collegeIds.map(async (collegeId) => {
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
        };
      })
    );

    const validColleges = colleges.filter(Boolean);

    if (validColleges.length === 0) {
      return res.status(404).json({ message: 'No valid colleges found' });
    }

    res.json(validColleges);
  } catch (error) {
    console.error('Compare colleges error:', error);
    res.status(500).json({ message: 'Failed to compare colleges' });
  }
};
