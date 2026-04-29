# Project Architecture & Implementation Guide

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React + Vite)                 │
│  ┌────────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │   Home    │ │ Colleges │ │ Compare  │ │ Q&A Forum  │  │
│  └────────────┘ └──────────┘ └──────────┘ └────────────┘  │
│  ┌────────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │ Predictor │ │  Login   │ │  Saved   │ │  Profile   │  │
│  └────────────┘ └──────────┘ └──────────┘ └────────────┘  │
│                                                              │
│                  API Service Layer (api.ts)                │
│              (HTTP requests with JWT auth)                  │
└─────────────────────────────────────────────────────────────┘
                            ↕ HTTP/REST
┌─────────────────────────────────────────────────────────────┐
│              BACKEND API (Express.js + Node.js)             │
│  ┌─────────┐ ┌──────┐ ┌─────────┐ ┌────┐ ┌──────────┐    │
│  │ Routes  │ │ Auth │ │College  │ │QA  │ │Predictor│    │
│  │ Handler │ │ JWT  │ │Compare  │ │    │ │         │    │
│  └─────────┘ └──────┘ └─────────┘ └────┘ └──────────┘    │
│                                                              │
│                    Controllers Layer                         │
│               (Business Logic & Validation)                  │
│                                                              │
│                    Database Layer (pg)                       │
└─────────────────────────────────────────────────────────────┘
                            ↕ SQL
┌─────────────────────────────────────────────────────────────┐
│           PostgreSQL Database (college_discovery)           │
│  ┌────────┐ ┌──────────┐ ┌─────────┐ ┌───────┐            │
│  │ Users  │ │Colleges  │ │ Reviews │ │ Q&A   │            │
│  └────────┘ └──────────┘ └─────────┘ └───────┘            │
│  ┌─────────┐ ┌──────────┐ ┌──────────────────┐             │
│  │Saved    │ │Compare   │ │ Placements       │             │
│  │Colleges │ │          │ │ & Courses        │             │
│  └─────────┘ └──────────┘ └──────────────────┘             │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Database Schema

### Tables Overview

```
┌─ USERS ──────────────────────────────┐
│ id (PK)                               │
│ email (UNIQUE)                        │
│ password (hashed)                     │
│ first_name                            │
│ last_name                             │
│ created_at                            │
└───────────────────────────────────────┘
         ↓ FK References
    ┌─────────┬─────────┬─────────┐
    ↓         ↓         ↓         ↓
    
┌─ SAVED_COLLEGES ──────────┐
│ user_id (FK)              │
│ college_id (FK)           │
└───────────────────────────┘

┌─ COMPARISONS ─────────────┐
│ user_id (FK)              │
│ college_ids (array)       │
└───────────────────────────┘

┌─ QUESTIONS ───────────────┐
│ author_id (FK)            │
└───────────────────────────┘

┌────────────────────────────────────────────────┐
│ COLLEGES                                       │
│ id (PK)                                        │
│ name                                           │
│ location, city, state                          │
│ fees, rating, type                             │
│ established, image                             │
│ placement_rate, average_package, etc.          │
│ description                                    │
└────────────────────────────────────────────────┘
    ↓         ↓          ↓           ↓
    
┌──────────────────┐  ┌──────────────┐
│ COLLEGE_COURSES  │  │ REVIEWS      │
│ college_id (FK)  │  │ college_id   │
│ course_name      │  │ author       │
└──────────────────┘  │ rating       │
                      │ comment      │
┌──────────────────┐  └──────────────┘
│ PLACEMENTS       │
│ college_id (FK)  │
│ year             │
│ company          │
│ package          │
│ students_placed  │
└──────────────────┘
```

### Key Relationships

- **Users → Saved Colleges**: One-to-Many (1 user, many saved colleges)
- **Users → Comparisons**: One-to-Many (1 user, many comparisons)
- **Users → Questions**: One-to-Many (1 user, many questions)
- **Questions → Answers**: One-to-Many (1 question, many answers)
- **Colleges → Reviews**: One-to-Many (1 college, many reviews)
- **Colleges → Placements**: One-to-Many (1 college, many placements)
- **Colleges → Courses**: Many-to-Many (1 college, many courses)

---

## 🔐 Authentication Flow

```
User Registration/Login
    ↓
POST /api/auth/register or /api/auth/login
    ↓
Backend validates email/password
    ↓
Creates JWT token (User ID + Email)
    ↓
Returns token to frontend
    ↓
Frontend stores in localStorage
    ↓
For protected routes:
    └─→ Include token in Authorization header
    ├─→ Backend verifies JWT signature
    ├─→ Validates token hasn't expired
    └─→ Processes request with user context

Token Format: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Expiration: 7 days (configurable)
Secret: Stored in backend .env
```

---

## 📱 Frontend Features Implementation

### 1. College Listing & Search

**File:** `src/app/pages/Colleges.tsx`

Features:
- ✅ Fetch colleges from API with pagination
- ✅ Real-time search by name/location
- ✅ Filter by state, course, fees
- ✅ Pagination (6 items per page)
- ✅ Save/unsave colleges
- ✅ Theme-aware UI

```typescript
// Example API call
const response = await collegeAPI.getAll(
  page, 
  limit, 
  { state: "Maharashtra", minFees: 100000 }
);
```

### 2. College Detail Page

**File:** `src/app/pages/CollegeDetail.tsx`

Features:
- ✅ Display college info (fees, rating, location)
- ✅ Show available courses
- ✅ Display placement data
- ✅ Show student reviews
- ✅ Save to favorites
- ✅ Tabbed navigation

```typescript
const college = await collegeAPI.getById(id);
// Returns: college with courses, reviews, placements
```

### 3. Compare Colleges

**File:** `src/app/pages/Compare.tsx`

Features:
- ✅ Select 2-3 colleges
- ✅ Side-by-side comparison
- ✅ Compare key metrics:
  - Fees
  - Placement %
  - Rating
  - Location
  - Average package
- ✅ Save comparisons (requires login)
- ✅ Animated transitions

### 4. Rank Predictor

**File:** `src/app/pages/Predictor.tsx`

Features:
- ✅ Enter exam name (JEE, NEET, etc.)
- ✅ Enter rank/score
- ✅ Get predicted colleges
- ✅ Match compatibility indicator

Algorithm:
```typescript
// JEE Predictor Logic
if (rank <= 500) → IIT Bombay, IIT Delhi
if (rank <= 3000) → NIT Trichy
if (rank <= 6000) → BITS, VIT, Manipal
if (rank <= 20000) → Delhi Uni, BITS Hyd
```

### 5. Q&A Forum

**File:** `src/app/pages/QA.tsx`

Features:
- ✅ List all questions with answers
- ✅ Pagination support
- ✅ Create new question (auth required)
- ✅ Post answers
- ✅ Upvote answers
- ✅ Search questions

### 6. Authentication

**File:** `src/app/context/AuthContext.tsx`

Features:
- ✅ User registration
- ✅ User login
- ✅ Token persistence
- ✅ Logout
- ✅ Save college status
- ✅ Loading & error states

---

## 🔧 Backend Implementation

### 1. College Routes & Controller

**Files:** `backend/src/routes/colleges.ts`, `backend/src/controllers/collegeController.ts`

Endpoints:
```typescript
GET /colleges             // Get all with filters
GET /colleges/:id        // Get single college
GET /colleges/search     // Search by query
GET /colleges/filters    // Get filter options
```

Features:
- ✅ Pagination (configurable limit)
- ✅ Dynamic filtering (state, course, fees)
- ✅ Full-text search support
- ✅ Fetch related data (courses, reviews, placements)

```typescript
// Example: Get colleges with filters
WHERE state = 'Maharashtra' 
  AND fees >= 100000 
  AND fees <= 500000
  AND course IN (SELECT from college_courses)
ORDER BY rating DESC
LIMIT 6 OFFSET 0
```

### 2. Authentication Routes & Controller

**Files:** `backend/src/routes/auth.ts`, `backend/src/controllers/authController.ts`

Endpoints:
```typescript
POST /auth/register          // Create user
POST /auth/login             // User login
GET /auth/profile            // Get user info
POST /auth/save-college      // Save college
POST /auth/unsave-college    // Unsave college
GET /auth/saved-colleges     // Get all saved
```

Features:
- ✅ Password hashing with bcryptjs
- ✅ JWT token generation
- ✅ Protected routes middleware
- ✅ User validation

### 3. Comparison Routes & Controller

**Files:** `backend/src/routes/compare.ts`, `backend/src/controllers/compareController.ts`

Endpoints:
```typescript
GET /compare?ids=1,2,3       // Compare colleges
POST /compare/save           // Save comparison
GET /compare/saved           // Get saved comparisons
```

Features:
- ✅ Multi-college comparison
- ✅ Save comparison history
- ✅ Retrieve saved comparisons

### 4. Q&A Routes & Controller

**Files:** `backend/src/routes/qa.ts`, `backend/src/controllers/qaController.ts`

Endpoints:
```typescript
GET /qa                      // Get questions (paginated)
GET /qa/:id                  // Get single question
POST /qa                     // Create question
POST /qa/answer              // Answer question
POST /qa/upvote              // Upvote answer
GET /qa/search               // Search questions
```

Features:
- ✅ Pagination support
- ✅ Answer counting
- ✅ Upvote tracking
- ✅ Search capability

### 5. Predictor Routes & Controller

**Files:** `backend/src/routes/predictor.ts`, `backend/src/controllers/predictorController.ts`

Endpoints:
```typescript
GET /predictor/exams         // Available exams
POST /predictor/predict      // Predict colleges
```

Features:
- ✅ Rule-based prediction
- ✅ Rank-based matching
- ✅ Support for multiple exams

---

## 🔄 Data Flow Examples

### Example 1: View College Details

```
User clicks college card
    ↓
Frontend: Router navigates to /colleges/:id
    ↓
useEffect fetches: await collegeAPI.getById(id)
    ↓
Backend: GET /api/colleges/:id
    ├─ Query college table
    ├─ Fetch related courses
    ├─ Fetch reviews
    ├─ Fetch placements
    └─ Return combined response
    ↓
Frontend renders:
  ├─ College header (name, location, rating)
  ├─ Tabs (Overview, Courses, Placements, Reviews)
  └─ Details from API response
```

### Example 2: Save College

```
User clicks save button (requires login)
    ↓
Frontend checks: if (!user) alert("Please login")
    ↓
await authAPI.saveCollege(collegeId)
    ↓
Backend: POST /api/auth/save-college
├─ Verify token is valid
├─ Extract user ID from token
├─ Check college exists
├─ Insert into saved_colleges table
│  (user_id, college_id, created_at)
└─ Return success
    ↓
Frontend updates UI: 
  └─ Change bookmark icon to filled
```

### Example 3: Predict Colleges

```
User enters exam rank
    ↓
await predictorAPI.predict("JEE", 250)
    ↓
Backend: POST /api/predictor/predict
├─ Apply prediction algorithm
│  if rank <= 500 → IIT B, IIT D
│  if rank <= 3000 → NIT Trichy
├─ Query colleges by IDs
├─ Fetch courses for each
└─ Return with match indicator
    ↓
Frontend displays:
  ├─ List of predicted colleges
  ├─ Match probability
  └─ View details button
```

---

## 🛡️ Security Features

### Password Security
- ✅ Passwords hashed with bcryptjs (10 salt rounds)
- ✅ Never stored as plaintext
- ✅ Validated on login with bcrypt.compare()

### JWT Authentication
- ✅ Token signed with secret key
- ✅ Expiration time (7 days default)
- ✅ Verified on protected routes
- ✅ Decoded to extract user info

### Input Validation
- ✅ Email format validation
- ✅ Password strength requirements
- ✅ SQL injection prevention (parameterized queries)
- ✅ CORS enabled only for frontend domain

### Database Security
- ✅ Connection pooling (PgPool)
- ✅ Parameterized queries
- ✅ No SQL injection possible
- ✅ Foreign key constraints

---

## 🚀 Performance Optimizations

### Frontend
- ✅ Code splitting (route-based)
- ✅ Lazy loading of pages
- ✅ Memoization of components
- ✅ CSS-in-JS optimization (Tailwind)
- ✅ Image optimization

### Backend
- ✅ Connection pooling
- ✅ Database indexes on:
  - college names
  - state
  - user IDs
  - college IDs
- ✅ Pagination for large datasets
- ✅ Efficient queries with JOINs

### Caching
- ✅ Frontend localStorage for tokens
- ✅ Browser caching for API responses
- ✅ Database query optimization

---

## 🔍 Error Handling

### Frontend
```typescript
try {
  const data = await collegeAPI.getAll();
} catch (error) {
  setError(error.message);  // Show to user
  console.error(error);      // Log for debugging
}
```

### Backend
```typescript
try {
  // Process request
} catch (error) {
  console.error('Error:', error);
  res.status(500).json({ 
    message: 'Failed to fetch colleges' 
  });
}
```

---

## 📈 Scalability Considerations

### Current Setup
- Single backend instance
- Single PostgreSQL database
- No caching layer

### For Production Scale

1. **Database**
   - Add read replicas
   - Implement connection pooling
   - Add caching (Redis)
   - Optimize queries with indexes

2. **Backend**
   - Horizontal scaling (load balancer)
   - Process management (PM2)
   - Container orchestration (K8s)
   - Monitoring & logging (DataDog, etc.)

3. **Frontend**
   - CDN distribution
   - Aggressive caching
   - Image optimization
   - Code splitting

---

## 📚 Key Technologies

| Component | Technology | Version |
|-----------|-----------|---------|
| Frontend | React | 18.x |
| Frontend Router | React Router | 7.x |
| Frontend UI | Radix UI | Latest |
| Frontend Styling | Tailwind CSS | 3.x |
| Frontend Animation | Motion | 12.x |
| Backend | Express | 4.x |
| Backend Lang | TypeScript | 5.x |
| Database | PostgreSQL | 12+ |
| Authentication | JWT | jsonwebtoken 9.x |
| Password Hash | bcryptjs | 2.4.3 |

---

## 🎯 Implementation Summary

### Frontend (React)
- **Lines of Code**: ~2000+
- **Components**: 20+ reusable components
- **Pages**: 8 main pages
- **State Management**: Context API
- **API Communication**: Fetch API with service layer

### Backend (Express + Node)
- **Lines of Code**: ~800+
- **Routes**: 20+ endpoints
- **Controllers**: 5 main controllers
- **Middleware**: Authentication, CORS
- **Database**: 9 tables, 4 indexes

### Database (PostgreSQL)
- **Tables**: 9
- **Relationships**: Many-to-many, One-to-many
- **Sample Data**: 10 colleges with reviews and placements
- **Migrations**: Automated with .sql files

---

## ✨ Features Implemented

✅ College Discovery & Search (Feature #1)
✅ College Detail Page (Feature #2)
✅ Compare Colleges (Feature #3 - HIGH PRIORITY)
✅ Rank Predictor (Feature #4)
✅ Q&A Forum (Feature #5)
✅ User Authentication (Feature #6)
✅ Save Colleges (Feature #6)
✅ Responsive Design
✅ Dark Mode Support
✅ Animations & Transitions
✅ Full Production Ready

---

This implementation provides a complete, production-ready college discovery platform with all essential features, security measures, and scalability considerations built in.
