import { Response } from 'express';
import { connectDatabase, getCollections, MongoCollege } from '../db/config.js';
import { AuthRequest } from '../types/index.js';

const formatCollege = (college: MongoCollege) => ({
  ...college,
  courses: college.courses || [],
  reviews: college.reviews || [],
  placements: college.placements || [],
});

const buildCollegeQuery = (filters: {
  search?: string;
  state?: string;
  course?: string;
  minFees?: string;
  maxFees?: string;
}) => {
  const query: Record<string, unknown> = {};

  const search = (filters.search || '').trim();
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { location: { $regex: search, $options: 'i' } },
      { city: { $regex: search, $options: 'i' } },
      { state: { $regex: search, $options: 'i' } },
    ];
  }

  const state = (filters.state || '').trim();
  if (state) {
    query.state = state;
  }

  const course = (filters.course || '').trim();
  if (course) {
    query.courses = course;
  }

  const minFees = filters.minFees ? Number.parseInt(filters.minFees, 10) : undefined;
  if (minFees != null && !Number.isNaN(minFees)) {
    query.fees = { ...((query.fees as Record<string, number>) || {}), $gte: minFees };
  }

  const maxFees = filters.maxFees ? Number.parseInt(filters.maxFees, 10) : undefined;
  if (maxFees != null && !Number.isNaN(maxFees)) {
    query.fees = { ...((query.fees as Record<string, number>) || {}), $lte: maxFees };
  }

  return query;
};

export const getColleges = async (req: AuthRequest, res: Response) => {
  const {
    page = '1',
    limit = '6',
    search = '',
    state = '',
    course = '',
    minFees = '',
    maxFees = '',
  } = req.query;

  try {
    await connectDatabase();
    const { colleges } = getCollections();

    const pageNumber = Number.parseInt(page as string, 10);
    const pageSize = Number.parseInt(limit as string, 10);
    const offset = (pageNumber - 1) * pageSize;
    const query = buildCollegeQuery({
      search: search as string,
      state: state as string,
      course: course as string,
      minFees: minFees as string,
      maxFees: maxFees as string,
    });

    const total = await colleges.countDocuments(query);
    const result = await colleges
      .find(query)
      .sort({ rating: -1, id: 1 })
      .skip(offset)
      .limit(pageSize)
      .toArray();

    res.json({
      data: result.map(formatCollege),
      total,
      page: pageNumber,
      limit: pageSize,
      pages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('Get colleges error:', error);
    res.status(500).json({ message: 'Failed to fetch colleges' });
  }
};

export const getCollegeById = async (req: AuthRequest, res: Response) => {
  try {
    await connectDatabase();
    const { colleges } = getCollections();
    const collegeId = Number.parseInt(req.params.id, 10);

    const college = await colleges.findOne({ id: collegeId });

    if (!college) {
      return res.status(404).json({ message: 'College not found' });
    }

    res.json(formatCollege(college));
  } catch (error) {
    console.error('Get college by ID error:', error);
    res.status(500).json({ message: 'Failed to fetch college' });
  }
};

export const searchColleges = async (req: AuthRequest, res: Response) => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ message: 'Search query is required' });
    }

    await connectDatabase();
    const { colleges } = getCollections();

    const result = await colleges
      .find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { location: { $regex: query, $options: 'i' } },
          { city: { $regex: query, $options: 'i' } },
          { state: { $regex: query, $options: 'i' } },
        ],
      })
      .sort({ rating: -1, id: 1 })
      .limit(10)
      .toArray();

    res.json(result.map(formatCollege));
  } catch (error) {
    console.error('Search colleges error:', error);
    res.status(500).json({ message: 'Failed to search colleges' });
  }
};

export const getFilters = async (req: AuthRequest, res: Response) => {
  try {
    await connectDatabase();
    const { colleges } = getCollections();

    const [states, courses, feesResult] = await Promise.all([
      colleges.distinct('state'),
      colleges.distinct('courses'),
      colleges
        .aggregate([{ $group: { _id: null, min: { $min: '$fees' }, max: { $max: '$fees' } } }])
        .toArray(),
    ]);

    const fees = feesResult[0] ? { min: feesResult[0].min, max: feesResult[0].max } : { min: null, max: null };

    res.json({
      states: states.filter((state): state is string => typeof state === 'string' && state.length > 0).sort(),
      courses: courses
        .flat()
        .filter((course): course is string => typeof course === 'string' && course.length > 0)
        .sort(),
      fees,
    });
  } catch (error) {
    console.error('Get filters error:', error);
    res.status(500).json({ message: 'Failed to fetch filters' });
  }
};
