import { NextRequest, NextResponse } from "next/server";
import { getCuratedPlaylists } from "@/lib/services/youtubeService";
import db from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const language = searchParams.get("language") || "all";
    const subject = searchParams.get("subject") || "all";
    const source = searchParams.get("source") || "database"; // 'database' or 'youtube'

    console.log(
      `API: Fetching courses for language: ${language}, subject: ${subject}, source: ${source}`
    );

    // Get session for user-specific data
    const session = await auth.api.getSession({
      headers: request.headers,
    });
    const userId = session?.user?.id;

    if (source === "database") {
      // Fetch courses from database first
      const whereClause: { language?: string; category?: string } = {};

      if (language !== "all") {
        whereClause.language = language;
      }

      if (subject !== "all") {
        whereClause.category = subject;
      }

      const dbCourses = await db.course.findMany({
        where: whereClause,
        include: {
          videos: {
            take: 1, // Just get one video for thumbnail
            orderBy: { position: "asc" },
          },
          enrollments: userId
            ? {
                where: { userId },
              }
            : false,
          _count: {
            select: {
              enrollments: true,
              videos: true,
            },
          },
        },
        orderBy: {
          enrollments: {
            _count: "desc",
          },
        },
      });

      if (dbCourses.length > 0) {
        // Transform database courses to match the expected format
        const transformedCourses = dbCourses.map((course) => {
          const enrollment =
            userId && course.enrollments && course.enrollments.length > 0
              ? course.enrollments[0]
              : null;

          return {
            id: course.id,
            youtubeId: course.youtubeId,
            title: course.title,
            description: course.description,
            thumbnails: {
              default: { url: course.imageUrl, width: 120, height: 90 },
              medium: { url: course.imageUrl, width: 320, height: 180 },
              high: { url: course.imageUrl, width: 480, height: 360 },
            },
            channelTitle: course.instructor,
            channelId: "saarthi",
            videoCount: course._count.videos,
            publishedAt: course.createdAt.toISOString(),
            language: course.language,
            category: course.category,
            // Additional fields for course card
            instructor: course.instructor,
            rating: 4.5, // Default rating
            students: course._count.enrollments,
            duration: "4-8 weeks",
            level: course.level,
            price: "Free",
            image: course.imageUrl,
            progress: enrollment?.progress || 0,
            enrolled: !!enrollment,
            featured: false,
            url: `/courses/${course.id}`,
          };
        });

        return NextResponse.json({
          success: true,
          courses: transformedCourses,
          count: transformedCourses.length,
          language,
          subject,
          source: "database",
        });
      }
    }

    // Fallback to YouTube API if no database courses found or source is "youtube"
    const playlists = await getCuratedPlaylists(language);

    // Filter by subject if specified
    const filteredPlaylists =
      subject === "all"
        ? playlists
        : playlists.filter((playlist) => {
            // Map subjects to course categories
            const subjectMapping: Record<string, string[]> = {
              mathematics: [
                "math",
                "mathematics",
                "algebra",
                "geometry",
                "calculus",
              ],
              science: ["science", "physics", "chemistry", "biology"],
              physics: ["physics"],
              chemistry: ["chemistry"],
              biology: ["biology"],
              english: ["english", "language", "literature"],
            };

            const keywords = subjectMapping[subject] || [subject];
            const searchText =
              `${playlist.title} ${playlist.description}`.toLowerCase();

            return keywords.some((keyword) => searchText.includes(keyword));
          });

    // Transform YouTube playlists to course format with internal URLs
    // Note: Using YouTube playlist ID for the URL since our API will handle the lookup/creation
    const transformedCourses = filteredPlaylists.map((playlist) => ({
      id: playlist.id, // Keep YouTube playlist ID as identifier
      youtubeId: playlist.id,
      title: playlist.title,
      description: playlist.description,
      thumbnails: playlist.thumbnails,
      channelTitle: playlist.channelTitle,
      channelId: playlist.channelId,
      videoCount: playlist.videoCount,
      publishedAt: playlist.publishedAt,
      language: playlist.language || "english",
      category: playlist.category || "education",
      // Additional fields for course card with INTERNAL URL
      instructor: playlist.channelTitle,
      rating: 4.5,
      students: Math.floor(Math.random() * 5000) + 500,
      duration: "4-8 weeks",
      level: "All Levels",
      price: "Free",
      image:
        playlist.thumbnails.maxres?.url ||
        playlist.thumbnails.high?.url ||
        playlist.thumbnails.medium?.url ||
        "/logo.jpg",
      progress: 0,
      enrolled: false,
      featured: false,
      url: `/courses/${playlist.id}`, // Use YouTube playlist ID - API will handle database lookup/creation
    }));

    return NextResponse.json({
      success: true,
      courses: transformedCourses,
      count: transformedCourses.length,
      language,
      subject,
      source: "youtube",
    });
  } catch (error) {
    console.error("Courses API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch courses",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, courseId, userId } = body;

    if (action === "enroll") {
      // Here you would typically save enrollment to database
      console.log(`User ${userId} enrolling in course ${courseId}`);

      return NextResponse.json({
        success: true,
        message: "Successfully enrolled in course",
        enrolled: true,
      });
    }

    if (action === "unenroll") {
      // Here you would typically remove enrollment from database
      console.log(`User ${userId} unenrolling from course ${courseId}`);

      return NextResponse.json({
        success: true,
        message: "Successfully unenrolled from course",
        enrolled: false,
      });
    }

    return NextResponse.json(
      { success: false, error: "Invalid action" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Course enrollment error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to process enrollment",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
