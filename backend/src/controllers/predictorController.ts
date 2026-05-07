import { Response } from 'express';
import { getCollegeCatalog, type CollegeRecord } from '../services/collegeCatalog.js';
import { AuthRequest } from '../types/index.js';

type PredictionCollege = CollegeRecord & {
  match: 'Safe' | 'Moderate' | 'Tough';
  probability: number;
  closingRank: number;
  openingRank: number;
};

const isEngineeringExam = (exam: string) => /jee/i.test(exam);

const isMedicalExam = (exam: string) => /neet/i.test(exam);

const normalizeExam = (exam: string) => exam.trim().toLowerCase();

const isIitCollege = (college: CollegeRecord) => /\biit\b|indian institute of technology/i.test(college.name);

const scoreIitCollege = (college: CollegeRecord, rank: number): PredictionCollege | null => {
  // IIT-specific scoring logic: accept JEE Advanced ranks up to 30000
  if (rank > 30000) {
    return null;
  }

  const openingRank = Math.max(1, Math.min(college.minRank, college.maxRank));
  const closingRank = Math.max(openingRank, college.maxRank);

  let match: PredictionCollege['match'] = 'Tough';
  let probability = 66;

  if (rank <= 200) {
    match = 'Safe';
    probability = 96;
  } else if (rank <= 3000) {
    match = 'Moderate';
    probability = 82;
  } else {
    match = 'Tough';
    probability = 66;
  }

  return {
    ...college,
    match,
    probability: Math.max(10, Math.min(99, probability)),
    openingRank,
    closingRank,
  };
};

const isEligibleForExam = (exam: string, college: CollegeRecord) => {
  const normalizedType = college.type.toLowerCase();
  const normalizedExam = normalizeExam(exam);

  if (normalizedExam === 'jee') {
    return !isIitCollege(college) && (normalizedType.includes('engineering') || normalizedType.includes('architecture') || normalizedType.includes('university'));
  }

  if (normalizedExam === 'jee-advanced') {
    return normalizedType.includes('engineering') || normalizedType.includes('architecture') || normalizedType.includes('university') || isIitCollege(college);
  }

  if (isMedicalExam(exam)) {
    return normalizedType.includes('medical') || normalizedType.includes('dental') || normalizedType.includes('pharmacy') || normalizedType.includes('university');
  }

  return true;
};

const scoreCollege = (college: CollegeRecord, rank: number): PredictionCollege | null => {
  if (isIitCollege(college)) {
    return scoreIitCollege(college, rank);
  }

  const openingRank = Math.max(1, Math.min(college.minRank, college.maxRank));
  const closingRank = Math.max(openingRank, college.maxRank);
  const buffer = Math.max(250, Math.round(closingRank * 0.2));

  if (rank > closingRank + buffer) {
    return null;
  }

  const withinRange = rank <= closingRank;
  const safeBoundary = Math.max(openingRank, Math.round(closingRank * 0.8));
  const moderateBoundary = Math.max(openingRank, Math.round(closingRank * 0.95));

  let match: PredictionCollege['match'] = 'Tough';
  let probability = 35;

  if (rank <= safeBoundary) {
    match = 'Safe';
    probability = 85;
  } else if (rank <= moderateBoundary) {
    match = 'Moderate';
    probability = 65;
  } else if (withinRange) {
    match = 'Tough';
    probability = 45;
  }

  if (!withinRange) {
    probability = Math.max(20, 55 - Math.round(((rank - closingRank) / Math.max(closingRank, 1)) * 100));
  }

  return {
    ...college,
    match,
    probability: Math.max(10, Math.min(95, probability)),
    openingRank,
    closingRank,
  };
};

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

    const catalog = await getCollegeCatalog();
    const predictedColleges = catalog.colleges
      .filter((college) => isEligibleForExam(exam, college))
      .map((college) => scoreCollege(college, parsedRank))
      .filter((college): college is PredictionCollege => Boolean(college))
      .sort((left, right) => {
        if (left.match !== right.match) {
          const order: Record<PredictionCollege['match'], number> = { Safe: 0, Moderate: 1, Tough: 2 };
          return order[left.match] - order[right.match];
        }

        return left.closingRank - right.closingRank;
      })
      .slice(0, 25);

    const specialMessage = normalizeExam(exam) === 'jee' ? 'IIT admission requires a JEE Advanced rank.' : undefined;

    res.json({
      mode: 'indian',
      exam,
      rank: parsedRank,
      message: specialMessage,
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
