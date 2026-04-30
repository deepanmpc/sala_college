import { Response } from 'express';
import pool from '../db/config.js';
import { AuthRequest } from '../types/index.js';

type QuestionRow = {
  id: number;
  author_id: number | null;
  author: string;
  title: string;
  content: string;
  date: string;
  tags: string[] | null;
};

export const getQuestions = async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '10' } = req.query;

    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    // Get total count
    const countResult = await pool.query('SELECT COUNT(*) as count FROM questions');
    const total = parseInt(countResult.rows[0].count);

    // Get questions with answers
    const result = await pool.query(
      `SELECT id, author_id, author, title, content, date, tags FROM questions
       ORDER BY date DESC
       LIMIT $1 OFFSET $2`,
      [parseInt(limit as string), offset]
    );

    const questions = await Promise.all(
      result.rows.map(async (question: QuestionRow) => {
        const answersResult = await pool.query(
          'SELECT id, author, content, date, upvotes FROM answers WHERE question_id = $1 ORDER BY upvotes DESC',
          [question.id]
        );

        return {
          ...question,
          answers: answersResult.rows,
          answersCount: answersResult.rows.length,
        };
      })
    );

    res.json({
      data: questions,
      total,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      pages: Math.ceil(total / parseInt(limit as string)),
    });
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({ message: 'Failed to fetch questions' });
  }
};

export const getQuestionById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const questionResult = await pool.query(
      'SELECT id, author_id, author, title, content, date, tags FROM questions WHERE id = $1',
      [id]
    );

    if (questionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Question not found' });
    }

    const question = questionResult.rows[0];

    const answersResult = await pool.query(
      'SELECT id, author, content, date, upvotes FROM answers WHERE question_id = $1 ORDER BY upvotes DESC',
      [id]
    );

    res.json({
      ...question,
      answers: answersResult.rows,
    });
  } catch (error) {
    console.error('Get question by ID error:', error);
    res.status(500).json({ message: 'Failed to fetch question' });
  }
};

export const createQuestion = async (req: AuthRequest, res: Response) => {
  try {
    const { title, content, tags } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const author = req.user?.email || 'Anonymous';
    const authorId = req.user?.id || null;

    const result = await pool.query(
      'INSERT INTO questions (author_id, author, title, content, tags) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [authorId, author, title, content, tags || []]
    );

    res.status(201).json({
      message: 'Question created successfully',
      question: result.rows[0],
    });
  } catch (error) {
    console.error('Create question error:', error);
    res.status(500).json({ message: 'Failed to create question' });
  }
};

export const answerQuestion = async (req: AuthRequest, res: Response) => {
  try {
    const { questionId, content } = req.body;

    if (!questionId || !content) {
      return res.status(400).json({ message: 'Question ID and content are required' });
    }

    // Check if question exists
    const questionResult = await pool.query('SELECT id FROM questions WHERE id = $1', [questionId]);

    if (questionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Question not found' });
    }

    const author = req.user?.email || 'Anonymous';
    const authorId = req.user?.id || null;

    const result = await pool.query(
      'INSERT INTO answers (question_id, author_id, author, content) VALUES ($1, $2, $3, $4) RETURNING *',
      [questionId, authorId, author, content]
    );

    res.status(201).json({
      message: 'Answer posted successfully',
      answer: result.rows[0],
    });
  } catch (error) {
    console.error('Answer question error:', error);
    res.status(500).json({ message: 'Failed to post answer' });
  }
};

export const upvoteAnswer = async (req: AuthRequest, res: Response) => {
  try {
    const { answerId } = req.body;

    if (!answerId) {
      return res.status(400).json({ message: 'Answer ID is required' });
    }

    const result = await pool.query(
      'UPDATE answers SET upvotes = upvotes + 1 WHERE id = $1 RETURNING *',
      [answerId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Answer not found' });
    }

    res.json({
      message: 'Answer upvoted successfully',
      answer: result.rows[0],
    });
  } catch (error) {
    console.error('Upvote answer error:', error);
    res.status(500).json({ message: 'Failed to upvote answer' });
  }
};

export const searchQuestions = async (req: AuthRequest, res: Response) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const result = await pool.query(
      `SELECT id, author_id, author, title, content, date, tags FROM questions
       WHERE title ILIKE $1 OR content ILIKE $1
       ORDER BY date DESC
       LIMIT 20`,
      [`%${query}%`]
    );

    const questions = await Promise.all(
      result.rows.map(async (question: QuestionRow) => {
        const answersResult = await pool.query(
          'SELECT COUNT(*) as count FROM answers WHERE question_id = $1',
          [question.id]
        );

        return {
          ...question,
          answersCount: parseInt(answersResult.rows[0].count),
        };
      })
    );

    res.json(questions);
  } catch (error) {
    console.error('Search questions error:', error);
    res.status(500).json({ message: 'Failed to search questions' });
  }
};
