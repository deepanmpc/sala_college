import { Response } from 'express';
import { connectDatabase, getCollections, nextSequence, MongoCollege } from '../db/config.js';
import { AuthRequest } from '../types/index.js';

const formatCollege = (college: MongoCollege) => ({
  ...college,
  courses: college.courses || [],
  reviews: college.reviews || [],
  placements: college.placements || [],
});

const loadCollegesByIds = async (collegeIds: number[]) => {
  const { colleges } = getCollections();
  const documents = await colleges.find({ id: { $in: collegeIds } }).toArray();
  const collegeMap = new Map(documents.map((college) => [college.id, formatCollege(college)]));

  return collegeIds.map((collegeId) => collegeMap.get(collegeId)).filter(Boolean);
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

    const parsedCollegeIds = collegeIds.map((collegeId) => Number.parseInt(String(collegeId), 10));

    await connectDatabase();
    const { colleges, comparisons } = getCollections();

    const existingColleges = await colleges.find({ id: { $in: parsedCollegeIds } }).toArray();
    if (existingColleges.length !== parsedCollegeIds.length) {
      const existingIds = new Set(existingColleges.map((college) => college.id));
      const missingCollegeId = parsedCollegeIds.find((collegeId) => !existingIds.has(collegeId));
      return res.status(404).json({ message: `College ${missingCollegeId ?? ''} not found` });
    }

    const id = await nextSequence('comparisons');
    const createdAt = new Date().toISOString();

    await comparisons.insertOne({
      id,
      user_id: req.user.id,
      college_ids: parsedCollegeIds,
      created_at: createdAt,
    });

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

    await connectDatabase();
    const { comparisons } = getCollections();

    const result = await comparisons
      .find({ user_id: req.user.id })
      .sort({ created_at: -1 })
      .toArray();

    const savedComparisons = await Promise.all(
      result.map(async (row) => ({
        id: row.id,
        colleges: await loadCollegesByIds(row.college_ids),
        createdAt: row.created_at,
      }))
    );

    res.json(savedComparisons);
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
    const comparisonId = Number.parseInt(id, 10);

    await connectDatabase();
    const { comparisons } = getCollections();

    const result = await comparisons.deleteOne({ id: comparisonId, user_id: req.user.id });

    if (result.deletedCount === 0) {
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

    const collegeIds = (ids as string)
      .split(',')
      .map((id) => Number.parseInt(id, 10))
      .filter((id) => !Number.isNaN(id));

    await connectDatabase();
    const colleges = await loadCollegesByIds(collegeIds);

    if (colleges.length === 0) {
      return res.status(404).json({ message: 'No valid colleges found' });
    }

    res.json(colleges);
  } catch (error) {
    console.error('Compare colleges error:', error);
    res.status(500).json({ message: 'Failed to compare colleges' });
  }
};
