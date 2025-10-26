import db from "@/lib/db";

const sampleCourses = [
  {
    youtubeId: "PLrAXtmRdnEQy5COLbC6-E9q7FLO6qVBRC",
    title: "Complete React Tutorial for Beginners",
    description:
      "Learn React from scratch with this comprehensive tutorial series. Master components, state management, hooks, and modern React patterns.",
    instructor: "Code with Harry",
    imageUrl: "https://i.ytimg.com/vi/RGKi6LSPDLU/maxresdefault.jpg",
    category: "programming",
    language: "english",
    level: "Beginner",
    videos: [
      {
        youtubeId: "RGKi6LSPDLU",
        title: "What is React? | React Tutorial #1",
        description:
          "Introduction to React and its fundamentals. Learn about components, JSX, and the React ecosystem.",
        duration: 720, // 12 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/RGKi6LSPDLU/maxresdefault.jpg",
      },
      {
        youtubeId: "SqcY0GlETPk",
        title: "Setting up React Environment | React Tutorial #2",
        description:
          "Learn how to set up your development environment for React with Create React App and VS Code.",
        duration: 860, // 14 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/SqcY0GlETPk/maxresdefault.jpg",
      },
      {
        youtubeId: "Tn6-PIqc4UM",
        title: "JSX and Components | React Tutorial #3",
        description:
          "Understanding JSX syntax and creating your first React components. Learn about props and component composition.",
        duration: 1240, // 20 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/Tn6-PIqc4UM/maxresdefault.jpg",
      },
      {
        youtubeId: "4UZrsTqkcW4",
        title: "State and Events | React Tutorial #4",
        description:
          "Learn about component state and handling user events in React applications.",
        duration: 980, // 16 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/4UZrsTqkcW4/maxresdefault.jpg",
      },
      {
        youtubeId: "1u06QAuWifI",
        title: "React Hooks | React Tutorial #5",
        description:
          "Master React Hooks including useState, useEffect, and custom hooks.",
        duration: 1560, // 26 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/1u06QAuWifI/maxresdefault.jpg",
      },
    ],
  },
  {
    youtubeId: "PLu0W_9lII9agqNSy6UkIr1_YMb1djIq40",
    title: "Python Tutorial for Beginners - Complete Course",
    description:
      "Complete Python programming course for absolute beginners. Learn Python from basics to advanced concepts with hands-on projects.",
    instructor: "CodeWithHarry",
    imageUrl: "https://i.ytimg.com/vi/7wnove7K-ZQ/maxresdefault.jpg",
    category: "programming",
    language: "hindi",
    level: "Beginner",
    videos: [
      {
        youtubeId: "7wnove7K-ZQ",
        title: "Introduction to Python | Python Tutorial #1",
        description:
          "Learn what Python is, why it's so popular, and how to get started with Python programming.",
        duration: 680, // 11 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/7wnove7K-ZQ/maxresdefault.jpg",
      },
      {
        youtubeId: "WyQUO7AShpM",
        title: "Installing Python | Python Tutorial #2",
        description:
          "Step-by-step guide to install Python on Windows, Mac, and Linux systems.",
        duration: 520, // 8 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/WyQUO7AShpM/maxresdefault.jpg",
      },
      {
        youtubeId: "DfOdNj1PjhI",
        title: "Your First Python Program | Python Tutorial #3",
        description:
          "Write and run your first Python program. Learn about print statements and basic syntax.",
        duration: 420, // 7 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/DfOdNj1PjhI/maxresdefault.jpg",
      },
      {
        youtubeId: "v5E-s4XBmKs",
        title: "Variables and Data Types | Python Tutorial #4",
        description:
          "Understanding variables, data types, and how to work with numbers, strings, and booleans in Python.",
        duration: 840, // 14 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/v5E-s4XBmKs/maxresdefault.jpg",
      },
    ],
  },
  {
    youtubeId: "PLrjkTql3jnm-CLxHftqLgkrZbM8fUt0vn",
    title: "Mathematics for Class 10 - Complete Course",
    description:
      "Complete mathematics course for 10th grade students covering all NCERT topics with detailed explanations and solved examples.",
    instructor: "Vedantu Math",
    imageUrl: "https://i.ytimg.com/vi/8QeCGS_V3JE/maxresdefault.jpg",
    category: "mathematics",
    language: "hindi",
    level: "Intermediate",
    videos: [
      {
        youtubeId: "8QeCGS_V3JE",
        title: "Real Numbers | Class 10 Maths Chapter 1",
        description:
          "Understanding real numbers, rational and irrational numbers, and their properties with examples.",
        duration: 1800, // 30 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/8QeCGS_V3JE/maxresdefault.jpg",
      },
      {
        youtubeId: "2oP7mUC7G8o",
        title: "Polynomials | Class 10 Maths Chapter 2",
        description:
          "Learn about polynomials, their operations, and how to find zeros of polynomials.",
        duration: 1620, // 27 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/2oP7mUC7G8o/maxresdefault.jpg",
      },
      {
        youtubeId: "kKzAZAKwOaU",
        title: "Linear Equations in Two Variables | Class 10 Maths Chapter 3",
        description:
          "Solving linear equations in two variables using graphical and algebraic methods.",
        duration: 1440, // 24 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/kKzAZAKwOaU/maxresdefault.jpg",
      },
      {
        youtubeId: "nF4KB7tgyFg",
        title: "Quadratic Equations | Class 10 Maths Chapter 4",
        description:
          "Master quadratic equations, methods of solving, and their applications.",
        duration: 2100, // 35 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/nF4KB7tgyFg/maxresdefault.jpg",
      },
    ],
  },
  {
    youtubeId: "PLrjkTql3jnm9U_8K6lq6eVpejeT0u1+1e",
    title: "Physics Class 11 - Complete Course",
    description:
      "Comprehensive physics course for Class 11 students covering mechanics, thermodynamics, and waves with practical examples.",
    instructor: "Physics Wallah",
    imageUrl: "https://i.ytimg.com/vi/3N1Q8oFpX1Y/maxresdefault.jpg",
    category: "physics",
    language: "hindi",
    level: "Intermediate",
    videos: [
      {
        youtubeId: "3N1Q8oFpX1Y",
        title: "Physical World and Units | Physics Class 11 Chapter 1",
        description:
          "Introduction to physics, fundamental and derived quantities, and systems of units.",
        duration: 1500, // 25 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/3N1Q8oFpX1Y/maxresdefault.jpg",
      },
      {
        youtubeId: "iWJzLz7ER9Q",
        title: "Motion in a Straight Line | Physics Class 11 Chapter 2",
        description:
          "Understanding position, velocity, acceleration and equations of motion in one dimension.",
        duration: 1800, // 30 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/iWJzLz7ER9Q/maxresdefault.jpg",
      },
      {
        youtubeId: "7qfV8Ed3Jx4",
        title: "Motion in a Plane | Physics Class 11 Chapter 3",
        description:
          "Vector addition, projectile motion, and uniform circular motion concepts.",
        duration: 2040, // 34 minutes
        thumbnailUrl: "https://i.ytimg.com/vi/7qfV8Ed3Jx4/maxresdefault.jpg",
      },
    ],
  },
];

export async function seedCourses() {
  console.log("🌱 Starting to seed courses...");

  try {
    for (const courseData of sampleCourses) {
      // Check if course already exists
      const existingCourse = await db.course.findUnique({
        where: { youtubeId: courseData.youtubeId },
      });

      if (existingCourse) {
        console.log(
          `📚 Course "${courseData.title}" already exists, skipping...`
        );
        continue;
      }

      // Create course
      const course = await db.course.create({
        data: {
          youtubeId: courseData.youtubeId,
          title: courseData.title,
          description: courseData.description,
          instructor: courseData.instructor,
          imageUrl: courseData.imageUrl,
          category: courseData.category,
          language: courseData.language,
          level: courseData.level,
          totalVideos: courseData.videos.length,
        },
      });

      // Create videos
      const videoData = courseData.videos.map((video, index) => ({
        youtubeId: video.youtubeId,
        title: video.title,
        description: video.description,
        duration: video.duration,
        position: index + 1,
        thumbnailUrl: video.thumbnailUrl,
        courseId: course.id,
      }));

      await db.video.createMany({
        data: videoData,
      });

      console.log(
        `✅ Created course: "${courseData.title}" with ${videoData.length} videos`
      );
    }

    console.log("🎉 Course seeding completed successfully!");
    return { success: true, message: "Courses seeded successfully" };
  } catch (error) {
    console.error("❌ Error seeding courses:", error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  seedCourses()
    .then(() => {
      console.log("✨ Seeding finished!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Seeding failed:", error);
      process.exit(1);
    });
}
