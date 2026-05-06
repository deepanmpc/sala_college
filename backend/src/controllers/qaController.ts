import { Response } from 'express';
import { connectDatabase, getCollections, nextSequence, MongoQuestion } from '../db/config.js';
import { AuthRequest } from '../types/index.js';

const sortAnswers = (question: MongoQuestion) => [...(question.answers || [])].sort((left, right) => right.upvotes - left.upvotes);

const formatQuestion = (question: MongoQuestion) => ({
  ...question,
  answers: sortAnswers(question),
  answersCount: (question.answers || []).length,
});

export const getQuestions = async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '10' } = req.query;

    await connectDatabase();
    const { questions } = getCollections();

    const pageNumber = Number.parseInt(page as string, 10);
    const pageSize = Number.parseInt(limit as string, 10);
    const offset = (pageNumber - 1) * pageSize;

    const total = await questions.countDocuments();
    const result = await questions
      .find({})
      .sort({ created_at: -1, id: -1 })
      .skip(offset)
      .limit(pageSize)
      .toArray();

    res.json({
      data: result.map(formatQuestion),
      total,
      page: pageNumber,
      limit: pageSize,
      pages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({ message: 'Failed to fetch questions' });
  }
};

export const getQuestionById = async (req: AuthRequest, res: Response) => {
  try {
    await connectDatabase();
    const { questions } = getCollections();
    const questionId = Number.parseInt(req.params.id, 10);

    const question = await questions.findOne({ id: questionId });

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    res.json({
      ...question,
      answers: sortAnswers(question),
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

    await connectDatabase();
    const { questions } = getCollections();

    const author = req.user?.email || 'Anonymous';
    const authorId = req.user?.id || null;
    const now = new Date().toISOString();
    const id = await nextSequence('questions');

    const question = {
      id,
      author_id: authorId,
      author,
      title,
      content,
      date: now,
      created_at: now,
      updated_at: now,
      tags: Array.isArray(tags) ? tags : [],
      answers: [],
    };

    await questions.insertOne(question);

    res.status(201).json({
      message: 'Question created successfully',
      question,
    });
  } catch (error) {
    console.error('Create question error:', error);
    res.status(500).json({ message: 'Failed to create question' });
  }
};

export const answerQuestion = async (req: AuthRequest, res: Response) => {
  try {
    const { questionId, content } = req.body;
    const questionIdNumber = Number.parseInt(String(questionId), 10);

    if (!questionId || !content) {
      return res.status(400).json({ message: 'Question ID and content are required' });
    }

    await connectDatabase();
    const { questions } = getCollections();

    const question = await questions.findOne({ id: questionIdNumber });

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    const author = req.user?.email || 'Anonymous';
    const authorId = req.user?.id || null;
    const now = new Date().toISOString();
    const answerId = await nextSequence('answers');

    const answer = {
      id: answerId,
      question_id: questionIdNumber,
      author_id: authorId,
      author,
      content,
      date: now,
      upvotes: 0,
    };

    await questions.updateOne(
      { id: questionIdNumber },
      {
        $push: { answers: answer },
        $set: { updated_at: now },
      }
    );

    res.status(201).json({
      message: 'Answer posted successfully',
      answer,
    });
  } catch (error) {
    console.error('Answer question error:', error);
    res.status(500).json({ message: 'Failed to post answer' });
  }
};

export const upvoteAnswer = async (req: AuthRequest, res: Response) => {
  try {
    const { answerId } = req.body;
    const answerIdNumber = Number.parseInt(String(answerId), 10);

    if (!answerId) {
      return res.status(400).json({ message: 'Answer ID is required' });
    }

    await connectDatabase();
    const { questions } = getCollections();

    const result = await questions.findOneAndUpdate(
      { 'answers.id': answerIdNumber },
      {
        $inc: { 'answers.$.upvotes': 1 },
        $set: { updated_at: new Date().toISOString() },
      },
      {
        returnDocument: 'after',
        projection: { answers: { $elemMatch: { id: answerIdNumber } } },
      }
    );

    const updatedAnswer = result?.answers?.[0];

    if (!updatedAnswer) {
      return res.status(404).json({ message: 'Answer not found' });
    }

    res.json({
      message: 'Answer upvoted successfully',
      answer: updatedAnswer,
    });
  } catch (error) {
    console.error('Upvote answer error:', error);
    res.status(500).json({ message: 'Failed to upvote answer' });
  }
};

export const searchQuestions = async (req: AuthRequest, res: Response) => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ message: 'Search query is required' });
    }

    await connectDatabase();
    const { questions } = getCollections();

    const result = await questions
      .find({
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { content: { $regex: query, $options: 'i' } },
        ],
      })
      .sort({ created_at: -1, id: -1 })
      .limit(20)
      .toArray();

    res.json(
      result.map((question) => ({
        ...question,
        answersCount: (question.answers || []).length,
      }))
    );
  } catch (error) {
    console.error('Search questions error:', error);
    res.status(500).json({ message: 'Failed to search questions' });
  }
};
