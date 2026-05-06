import { Response } from 'express';
import { connectDatabase, getCollections, MongoCollege } from '../db/config.js';
import { AuthRequest } from '../types/index.js';

const predictColleges = (exam: string, rank: number) => {
  if (exam.toUpperCase() === 'JEE') {
    if (rank <= 500) {
      return [1, 2];
    } else if (rank <= 3000) {
      return [3];
    } else if (rank <= 6000) {
      return [4, 6, 7];
    } else if (rank <= 20000) {
      return [5, 8, 9];
    }

    return [5, 8, 9, 10];
  }

  if (exam.toUpperCase() === 'NEET') {
    if (rank <= 1000) {
      return [1, 2];
    } else if (rank <= 5000) {
      return [3, 4];
    }

    return [5, 6, 7, 8, 9, 10];
  }

  return [1, 2, 3, 4, 5];
};

const formatCollege = (college: MongoCollege, rank: number) => ({
  ...college,
  courses: college.courses || [],
  reviews: college.reviews || [],
  placements: college.placements || [],
  match: rank <= college.max_rank && rank >= college.min_rank ? 'Perfect Match' : 'Possible Match',
});

export const predict = async (req: AuthRequest, res: Response) => {
  try {
    const { exam, rank } = req.body;

    if (!exam || !rank) {
      return res.status(400).json({ message: 'Exam and rank are required' });
    }

    const parsedRank = Number.parseInt(String(rank), 10);
    if (Number.isNaN(parsedRank) || parsedRank < 1) {
      return res.status(400).json({ message: 'Rank must be a positive number' });
    }

    const predictedIds = predictColleges(exam, parsedRank);

    await connectDatabase();
    const { colleges } = getCollections();

    const documents = await colleges.find({ id: { $in: predictedIds } }).toArray();
    const collegeMap = new Map(documents.map((college) => [college.id, college]));

    const predictedColleges = predictedIds
      .map((collegeId) => collegeMap.get(collegeId))
      .filter((college): college is NonNullable<typeof college> => Boolean(college))
      .map((college) => formatCollege(college, parsedRank));

    res.json({
      exam,
      rank: parsedRank,
      colleges: predictedColleges,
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
