import { Router } from 'express';
import {
  getColleges,
  getCollegeById,
  searchColleges,
  getFilters,
} from '../controllers/collegeController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

// Get all colleges with filters and pagination
router.get('/', optionalAuth, getColleges);

// Get filters (states, courses, fees range)
router.get('/filters', optionalAuth, getFilters);

// Search colleges
router.get('/search', optionalAuth, searchColleges);

// Get single college by ID
router.get('/:id', optionalAuth, getCollegeById);

export default router;
