import { Response } from 'express';
import pool from '../db/config.js';
import { getCollegeCatalog } from '../services/collegeCatalog.js';
import { AuthRequest, College } from '../types/index.js';
import { collegesData } from '../db/seed.js';

type SeedCollege = (typeof collegesData)[number];

type FallbackCollege = SeedCollege & { id: number };

const fallbackColleges: FallbackCollege[] = collegesData.map((college, index) => ({
  id: index + 1,
  ...college,
}));

const matchesSearch = (college: FallbackCollege, search: string) => {
  const needle = search.toLowerCase();
  return (
    college.name.toLowerCase().includes(needle) ||
    college.location.toLowerCase().includes(needle) ||
    college.city.toLowerCase().includes(needle) ||
    college.state.toLowerCase().includes(needle)
  );
};

const filterFallbackColleges = (filters: {
  search?: string;
  state?: string;
  course?: string;
  minFees?: string;
  maxFees?: string;
}) => {
  const search = (filters.search || '').trim();
  const state = (filters.state || '').trim();
  const course = (filters.course || '').trim();
  const minFees = filters.minFees ? parseInt(filters.minFees, 10) : undefined;
  const maxFees = filters.maxFees ? parseInt(filters.maxFees, 10) : undefined;

  return fallbackColleges.filter((college) => {
    if (search && !matchesSearch(college, search)) {
      return false;
    }

    if (state && college.state !== state) {
      return false;
    }

    if (course && !college.courses.includes(course)) {
      return false;
    }

    if (minFees != null && college.fees < minFees) {
      return false;
    }

    if (maxFees != null && college.fees > maxFees) {
      return false;
    }

    return true;
  });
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
    const pageNumber = parseInt(page as string);
    const pageSize = parseInt(limit as string);
    const offset = (pageNumber - 1) * pageSize;

    // Try to get from database first
    let query = 'FROM colleges c';
    let countQuery = 'FROM colleges c';
    const conditions = ['1=1'];
    const params: any[] = [];

    // Search by name or location
    if (search) {
      conditions.push(`(c.name ILIKE $${params.length + 1} OR c.location ILIKE $${params.length + 1})`);
      params.push(`%${search}%`);
    }

    // Filter by state
    if (state) {
      conditions.push(`c.state = $${params.length + 1}`);
      params.push(state);
    }

    // Filter by course
    if (course) {
      conditions.push(`EXISTS (
        SELECT 1 FROM college_courses cc_filter
        WHERE cc_filter.college_id = c.id AND cc_filter.course_name = $${params.length + 1}
      )`);
      params.push(course);
    }

    // Filter by fees
    if (minFees) {
      conditions.push(`c.fees >= $${params.length + 1}`);
      params.push(parseInt(minFees as string));
    }

    if (maxFees) {
      conditions.push(`c.fees <= $${params.length + 1}`);
      params.push(parseInt(maxFees as string));
    }

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(DISTINCT c.id) as count ${countQuery} WHERE ${conditions.join(' AND ')}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    // If database has data, use it
    if (total > 0) {
      params.push(pageSize, offset);
      const collegesQuery = `
        SELECT
          c.*,
          COALESCE(
            array_remove(array_agg(DISTINCT cc.course_name), NULL),
            '{}'::text[]
          ) AS courses
        ${query}
        LEFT JOIN college_courses cc ON cc.college_id = c.id
        WHERE ${conditions.join(' AND ')}
        GROUP BY c.id
        ORDER BY c.rating DESC
        LIMIT $${params.length - 1} OFFSET $${params.length}
      `;

      const result = await pool.query(collegesQuery, params);

      return res.json({
        data: result.rows,
        total,
        page: pageNumber,
        limit: pageSize,
        pages: Math.ceil(total / pageSize),
      });
    }

    // Database is empty, fall back to catalog (collegeAPI)
    const catalog = await getCollegeCatalog();
    let filtered = [...catalog.colleges];

    // Apply filters
    const searchLower = (search as string).toLowerCase();
    if (searchLower) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(searchLower) ||
          c.location.toLowerCase().includes(searchLower) ||
          c.city.toLowerCase().includes(searchLower) ||
          c.state.toLowerCase().includes(searchLower)
      );
    }

    if (state) {
      filtered = filtered.filter((c) => c.state === state);
    }

    if (course) {
      filtered = filtered.filter((c) => c.courses.includes(course));
    }

    const minFeesNum = minFees ? parseInt(minFees as string) : undefined;
    const maxFeesNum = maxFees ? parseInt(maxFees as string) : undefined;

    if (minFeesNum != null) {
      filtered = filtered.filter((c) => c.fees >= minFeesNum);
    }

    if (maxFeesNum != null) {
      filtered = filtered.filter((c) => c.fees <= maxFeesNum);
    }

    // Sort by rating
    filtered = filtered.sort((a, b) => b.rating - a.rating);

    const totalCatalog = filtered.length;
    const paginatedData = filtered.slice(offset, offset + pageSize);

    res.json({
      data: paginatedData,
      total: totalCatalog,
      page: pageNumber,
      limit: pageSize,
      pages: Math.ceil(totalCatalog / pageSize),
      source: 'catalog',
    });
  } catch (error) {
    console.error('Get colleges error:', error);

    // Final fallback to seed data
    const fallback = filterFallbackColleges({
      search: search as string,
      state: state as string,
      course: course as string,
      minFees: minFees as string,
      maxFees: maxFees as string,
    });
    const fallbackPage = parseInt(page as string);
    const fallbackLimit = parseInt(limit as string);
    const start = (fallbackPage - 1) * fallbackLimit;

    res.json({
      data: fallback.slice(start, start + fallbackLimit),
      total: fallback.length,
      page: fallbackPage,
      limit: fallbackLimit,
      pages: Math.ceil(fallback.length / fallbackLimit),
      source: 'seed',
    });
  }
};

export const getCollegeById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const collegeResult = await pool.query(
      `
      SELECT
        c.*,
        COALESCE(
          array_remove(array_agg(DISTINCT cc.course_name), NULL),
          '{}'::text[]
        ) AS courses
      FROM colleges c
      LEFT JOIN college_courses cc ON cc.college_id = c.id
      WHERE c.id = $1
      GROUP BY c.id
      `,
      [id]
    );

    if (collegeResult.rows.length > 0) {
      const college = collegeResult.rows[0];

      // Get reviews
      const reviewsResult = await pool.query(
        'SELECT id, author, rating, comment, course, date FROM reviews WHERE college_id = $1 ORDER BY date DESC',
        [id]
      );

      // Get placements
      const placementsResult = await pool.query(
        'SELECT year, company, package, students_placed FROM placements WHERE college_id = $1 ORDER BY year DESC',
        [id]
      );

      const collegeData = {
        ...college,
        courses: Array.isArray(college.courses) ? college.courses : [],
        reviews: reviewsResult.rows,
        placements: placementsResult.rows,
      };

      return res.json(collegeData);
    }

    // Database is empty, try catalog
    const catalog = await getCollegeCatalog();
    const catalogCollege = catalog.colleges.find((c) => c.id === id);

    if (catalogCollege) {
      return res.json(catalogCollege);
    }

    // Try fallback
    const fallback = fallbackColleges.find((entry) => String(entry.id) === String(id));
    if (fallback) {
      return res.json(fallback);
    }

    res.status(404).json({ message: 'College not found' });
  } catch (error) {
    console.error('Get college by ID error:', error);

    // Try catalog on error
    try {
      const catalog = await getCollegeCatalog();
      const catalogCollege = catalog.colleges.find((c) => c.id === req.params.id);

      if (catalogCollege) {
        return res.json(catalogCollege);
      }
    } catch (_) {
      // Ignore catalog errors
    }

    const college = fallbackColleges.find((entry) => String(entry.id) === String(req.params.id));
    if (!college) {
      return res.status(404).json({ message: 'College not found' });
    }

    res.json({
      ...college,
      reviews: [],
      placements: [],
      fallback: true,
    });
  }
};

export const searchColleges = async (req: AuthRequest, res: Response) => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const result = await pool.query(
      `
      SELECT
        c.*,
        COALESCE(
          array_remove(array_agg(DISTINCT cc.course_name), NULL),
          '{}'::text[]
        ) AS courses
      FROM colleges c
      LEFT JOIN college_courses cc ON cc.college_id = c.id
      WHERE c.name ILIKE $1 OR c.location ILIKE $1 OR c.city ILIKE $1 OR c.state ILIKE $1
      GROUP BY c.id
      ORDER BY c.rating DESC
      LIMIT 10
      `,
      [`%${query}%`]
    );

    if (result.rows.length > 0) {
      return res.json(result.rows);
    }

    // Database is empty, try catalog
    const catalog = await getCollegeCatalog();
    const queryLower = query.toLowerCase();
    const catalogResults = catalog.colleges
      .filter(
        (c) =>
          c.name.toLowerCase().includes(queryLower) ||
          c.location.toLowerCase().includes(queryLower) ||
          c.city.toLowerCase().includes(queryLower) ||
          c.state.toLowerCase().includes(queryLower)
      )
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 10);

    res.json(catalogResults);
  } catch (error) {
    console.error('Search colleges error:', error);
    const search = typeof req.query.query === 'string' ? req.query.query : '';
    const results = fallbackColleges
      .filter((college) => matchesSearch(college, search))
      .slice(0, 10);

    res.json(results);
  }
};

export const getFilters = async (req: AuthRequest, res: Response) => {
  try {
    // Get all unique states
    const statesResult = await pool.query('SELECT DISTINCT state FROM colleges ORDER BY state');
    const states = statesResult.rows.map((r: any) => r.state);

    // Get all unique courses
    const coursesResult = await pool.query('SELECT DISTINCT course_name FROM college_courses ORDER BY course_name');
    const courses = coursesResult.rows.map((r: any) => r.course_name);

    // Get fee range
    const feesResult = await pool.query('SELECT MIN(fees) as min, MAX(fees) as max FROM colleges');
    const fees = {
      min: feesResult.rows[0].min,
      max: feesResult.rows[0].max,
    };

    if (states.length > 0 && courses.length > 0 && fees.min != null) {
      return res.json({ states, courses, fees });
    }

    // Database is empty, use catalog
    const catalog = await getCollegeCatalog();
    const catalogStates = catalog.states;
    const catalogCourses = catalog.courses;
    const catalogFees = catalog.colleges.reduce(
      (acc, college) => ({
        min: acc.min === null ? college.fees : Math.min(acc.min, college.fees),
        max: acc.max === null ? college.fees : Math.max(acc.max, college.fees),
      }),
      { min: null as number | null, max: null as number | null }
    );

    res.json({
      states: catalogStates,
      courses: catalogCourses,
      fees: catalogFees,
      source: 'catalog',
    });
  } catch (error) {
    console.error('Get filters error:', error);
    const states = Array.from(new Set(fallbackColleges.map((college) => college.state))).sort();
    const courses = Array.from(
      new Set(fallbackColleges.flatMap((college) => college.courses))
    ).sort();
    const fees = fallbackColleges.reduce(
      (accumulator, college) => ({
        min: accumulator.min === null ? college.fees : Math.min(accumulator.min, college.fees),
        max: accumulator.max === null ? college.fees : Math.max(accumulator.max, college.fees),
      }),
      { min: null as number | null, max: null as number | null }
    );

    res.json({ states, courses, fees, source: 'seed' });
  }
};
