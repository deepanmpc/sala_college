import pool from './config.js';

export const collegesData = [
  {
    name: "Indian Institute of Technology, Bombay",
    location: "Powai, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    fees: 200000,
    rating: 4.8,
    type: "Public",
    established: 1958,
    image: "https://images.unsplash.com/photo-1562774053-701939374585?w=800&h=400&fit=crop",
    placementRate: 95,
    averagePackage: 2100000,
    highestPackage: 15000000,
    totalStudents: 10000,
    facultyCount: 650,
    campusSize: "550 acres",
    minRank: 1,
    maxRank: 500,
    description: "IIT Bombay is one of the premier engineering institutions in India, known for its excellence in technical education and research.",
    courses: ["B.Tech", "M.Tech", "PhD", "MBA"],
  },
  {
    name: "Indian Institute of Technology, Delhi",
    location: "Hauz Khas, New Delhi",
    city: "Delhi",
    state: "Delhi",
    fees: 210000,
    rating: 4.7,
    type: "Public",
    established: 1961,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=400&fit=crop",
    placementRate: 93,
    averagePackage: 2000000,
    highestPackage: 14500000,
    totalStudents: 9500,
    facultyCount: 600,
    campusSize: "320 acres",
    minRank: 1,
    maxRank: 600,
    description: "IIT Delhi is a leading technical university known for its academic excellence and innovation.",
    courses: ["B.Tech", "M.Tech", "PhD", "MBA", "MSc"],
  },
  {
    name: "National Institute of Technology, Trichy",
    location: "Tiruchirappalli",
    city: "Trichy",
    state: "Tamil Nadu",
    fees: 150000,
    rating: 4.5,
    type: "Public",
    established: 1964,
    image: "https://images.unsplash.com/photo-1564981797816-1043664bf78d?w=800&h=400&fit=crop",
    placementRate: 90,
    averagePackage: 1400000,
    highestPackage: 8500000,
    totalStudents: 8000,
    facultyCount: 450,
    campusSize: "800 acres",
    minRank: 500,
    maxRank: 3000,
    description: "NIT Trichy is one of the oldest and most prestigious NITs in India.",
    courses: ["B.Tech", "M.Tech", "MBA", "MCA"],
  },
  {
    name: "Birla Institute of Technology and Science, Pilani",
    location: "Pilani",
    city: "Pilani",
    state: "Rajasthan",
    fees: 450000,
    rating: 4.6,
    type: "Private",
    established: 1964,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=400&fit=crop",
    placementRate: 92,
    averagePackage: 1800000,
    highestPackage: 11000000,
    totalStudents: 18000,
    facultyCount: 800,
    campusSize: "328 acres",
    minRank: 1000,
    maxRank: 5000,
    description: "BITS Pilani is a premier private institute known for its academic rigor and industry connections.",
    courses: ["B.E", "M.Tech", "MBA", "PhD"],
  },
  {
    name: "Delhi University",
    location: "North Campus, Delhi",
    city: "Delhi",
    state: "Delhi",
    fees: 80000,
    rating: 4.3,
    type: "Public",
    established: 1922,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=400&fit=crop",
    placementRate: 75,
    averagePackage: 600000,
    highestPackage: 4000000,
    totalStudents: 25000,
    facultyCount: 1200,
    campusSize: "500 acres",
    minRank: 5000,
    maxRank: 15000,
    description: "Delhi University is one of India's oldest and most prestigious universities.",
    courses: ["BA", "BSc", "BCom", "MA", "MSc", "MCom"],
  },
  {
    name: "Vellore Institute of Technology",
    location: "Vellore",
    city: "Vellore",
    state: "Tamil Nadu",
    fees: 500000,
    rating: 4.4,
    type: "Private",
    established: 1984,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=400&fit=crop",
    placementRate: 88,
    averagePackage: 1200000,
    highestPackage: 8000000,
    totalStudents: 20000,
    facultyCount: 900,
    campusSize: "600 acres",
    minRank: 2000,
    maxRank: 8000,
    description: "VIT is a premier private engineering institution with excellent infrastructure and placements.",
    courses: ["B.Tech", "M.Tech", "MBA", "MCA"],
  },
  {
    name: "Manipal Institute of Technology",
    location: "Manipal",
    city: "Manipal",
    state: "Karnataka",
    fees: 480000,
    rating: 4.4,
    type: "Private",
    established: 1957,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=400&fit=crop",
    placementRate: 87,
    averagePackage: 1100000,
    highestPackage: 7500000,
    totalStudents: 15000,
    facultyCount: 700,
    campusSize: "550 acres",
    minRank: 2500,
    maxRank: 9000,
    description: "Manipal is a premier private engineering institute with global recognition.",
    courses: ["B.Tech", "M.Tech", "MBA", "MCA"],
  },
  {
    name: "BITS Hyderabad",
    location: "Hyderabad",
    city: "Hyderabad",
    state: "Telangana",
    fees: 430000,
    rating: 4.5,
    type: "Private",
    established: 2008,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=400&fit=crop",
    placementRate: 90,
    averagePackage: 1500000,
    highestPackage: 9500000,
    totalStudents: 5000,
    facultyCount: 300,
    campusSize: "250 acres",
    minRank: 1500,
    maxRank: 6000,
    description: "BITS Hyderabad offers quality education with strong industry connections.",
    courses: ["B.E", "M.Tech", "MBA"],
  },
  {
    name: "Anna University",
    location: "Chennai",
    city: "Chennai",
    state: "Tamil Nadu",
    fees: 120000,
    rating: 4.2,
    type: "Public",
    established: 1978,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=400&fit=crop",
    placementRate: 72,
    averagePackage: 500000,
    highestPackage: 3500000,
    totalStudents: 40000,
    facultyCount: 1500,
    campusSize: "700 acres",
    minRank: 8000,
    maxRank: 25000,
    description: "Anna University is a major engineering university in South India.",
    courses: ["B.E", "M.E", "MBA", "MCA"],
  },
  {
    name: "Mumbai University",
    location: "Fort, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    fees: 100000,
    rating: 4.1,
    type: "Public",
    established: 1857,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&h=400&fit=crop",
    placementRate: 70,
    averagePackage: 550000,
    highestPackage: 4200000,
    totalStudents: 30000,
    facultyCount: 1300,
    campusSize: "400 acres",
    minRank: 7000,
    maxRank: 20000,
    description: "Mumbai University is one of the oldest universities in India with diverse programs.",
    courses: ["BA", "BSc", "BCom", "BCS", "MA", "MSc"],
  },
];

async function seedData() {
  const client = await pool.connect();
  try {
    // Clear existing data
    await client.query('TRUNCATE college_courses, placements, reviews, saved_colleges, comparisons, answers, questions, colleges, users CASCADE');

    // Insert colleges
    for (const college of collegesData) {
      const { courses, ...collegeData } = college;
      
      const result = await client.query(
        `INSERT INTO colleges (
          name, location, city, state, fees, rating, type, established, image,
          placement_rate, average_package, highest_package, total_students,
          faculty_count, campus_size, min_rank, max_rank, description
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING id`,
        [
          collegeData.name,
          collegeData.location,
          collegeData.city,
          collegeData.state,
          collegeData.fees,
          collegeData.rating,
          collegeData.type,
          collegeData.established,
          collegeData.image,
          collegeData.placementRate,
          collegeData.averagePackage,
          collegeData.highestPackage,
          collegeData.totalStudents,
          collegeData.facultyCount,
          collegeData.campusSize,
          collegeData.minRank,
          collegeData.maxRank,
          collegeData.description,
        ]
      );

      const collegeId = result.rows[0].id;

      // Insert courses
      for (const course of courses) {
        await client.query(
          'INSERT INTO college_courses (college_id, course_name) VALUES ($1, $2)',
          [collegeId, course]
        );
      }

      // Insert sample reviews
      const reviewsData = [
        {
          author: "Rahul Sharma",
          rating: 5,
          comment: "Excellent infrastructure and world-class faculty. Best decision of my life!",
          course: "B.Tech CSE",
        },
        {
          author: "Priya Patel",
          rating: 4,
          comment: "Great placement opportunities. Campus life is amazing.",
          course: courses[0],
        },
      ];

      for (const review of reviewsData) {
        await client.query(
          'INSERT INTO reviews (college_id, author, rating, comment, course) VALUES ($1, $2, $3, $4, $5)',
          [collegeId, review.author, review.rating, review.comment, review.course]
        );
      }

      // Insert sample placements
      const placements = [
        { year: 2025, company: "Google", package: 15000000, studentsPlaced: 25 },
        { year: 2025, company: "Microsoft", package: 12000000, studentsPlaced: 30 },
        { year: 2024, company: "Amazon", package: 11000000, studentsPlaced: 28 },
      ];

      for (const placement of placements) {
        await client.query(
          'INSERT INTO placements (college_id, year, company, package, students_placed) VALUES ($1, $2, $3, $4, $5)',
          [collegeId, placement.year, placement.company, placement.package, placement.studentsPlaced]
        );
      }
    }

    console.log('✅ Database seeding completed successfully');
  } catch (error) {
    console.error('❌ Seeding error:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (process.argv[1]?.includes('seed')) {
  seedData()
    .then(() => {
      console.log('Database seeding complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Failed to seed database:', error);
      process.exit(1);
    });
}
