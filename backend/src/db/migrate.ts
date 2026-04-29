import pool from './config.js';

const createTablesSQL = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Colleges table
CREATE TABLE IF NOT EXISTS colleges (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  location VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(100),
  fees INTEGER,
  rating DECIMAL(3, 1),
  type VARCHAR(50),
  established INTEGER,
  image VARCHAR(500),
  placement_rate INTEGER,
  average_package INTEGER,
  highest_package INTEGER,
  total_students INTEGER,
  faculty_count INTEGER,
  campus_size VARCHAR(100),
  min_rank INTEGER,
  max_rank INTEGER,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- College Courses (Many-to-Many)
CREATE TABLE IF NOT EXISTS college_courses (
  id SERIAL PRIMARY KEY,
  college_id INTEGER NOT NULL,
  course_name VARCHAR(100),
  FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  college_id INTEGER NOT NULL,
  user_id INTEGER,
  author VARCHAR(255),
  rating INTEGER,
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  comment TEXT,
  course VARCHAR(100),
  FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Placements table
CREATE TABLE IF NOT EXISTS placements (
  id SERIAL PRIMARY KEY,
  college_id INTEGER NOT NULL,
  year INTEGER,
  company VARCHAR(255),
  package INTEGER,
  students_placed INTEGER,
  FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE
);

-- Saved Colleges (User - College relationship)
CREATE TABLE IF NOT EXISTS saved_colleges (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  college_id INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, college_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE
);

-- Comparisons table
CREATE TABLE IF NOT EXISTS comparisons (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  college_ids INTEGER[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Questions table
CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  author_id INTEGER,
  author VARCHAR(255),
  title VARCHAR(255),
  content TEXT,
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  tags VARCHAR(100)[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Answers table
CREATE TABLE IF NOT EXISTS answers (
  id SERIAL PRIMARY KEY,
  question_id INTEGER NOT NULL,
  author_id INTEGER,
  author VARCHAR(255),
  content TEXT,
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  upvotes INTEGER DEFAULT 0,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_colleges_name ON colleges(name);
CREATE INDEX IF NOT EXISTS idx_colleges_state ON colleges(state);
CREATE INDEX IF NOT EXISTS idx_colleges_city ON colleges(city);
CREATE INDEX IF NOT EXISTS idx_saved_colleges_user ON saved_colleges(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_college ON reviews(college_id);
CREATE INDEX IF NOT EXISTS idx_placements_college ON placements(college_id);
CREATE INDEX IF NOT EXISTS idx_questions_author ON questions(author_id);
`;

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(createTablesSQL);
    console.log('✅ Database migration completed successfully');
  } catch (error) {
    console.error('❌ Migration error:', error);
    throw error;
  } finally {
    client.release();
  }
}

migrate()
  .then(() => {
    console.log('Database setup complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed to setup database:', error);
    process.exit(1);
  });
