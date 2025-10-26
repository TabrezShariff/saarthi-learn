import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import db from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId, videoId, watchedSeconds, completed, event } =
      await request.json();

    // Validate input
    if (!videoId || typeof watchedSeconds !== "number") {
      return NextResponse.json(
        { error: "Missing required fields: videoId, watchedSeconds" },
        { status: 400 }
      );
    }

    // Verify the user owns this session
    if (session.user.id !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get video details with course information
    const video = await db.video.findUnique({
      where: { id: videoId },
      include: {
        course: {
          include: {
            videos: {
              orderBy: { position: "asc" },
            },
          },
        },
      },
    });

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    // Update or create progress record
    const progress = await db.progress.upsert({
      where: {
        userId_videoId: {
          userId,
          videoId,
        },
      },
      update: {
        watchedSeconds,
        completed: completed || false,
        lastWatched: new Date(),
      },
      create: {
        userId,
        videoId,
        watchedSeconds,
        completed: completed || false,
        lastWatched: new Date(),
      },
    });

    // Calculate course progress
    const courseProgress = await calculateCourseProgress(
      userId,
      video.courseId
    );

    // Update enrollment progress
    await db.enrollment.upsert({
      where: {
        userId_courseId: {
          userId,
          courseId: video.courseId,
        },
      },
      update: {
        progress: courseProgress.overallProgress,
        completed: courseProgress.completed,
        lastAccessDate: new Date(),
      },
      create: {
        userId,
        courseId: video.courseId,
        progress: courseProgress.overallProgress,
        completed: courseProgress.completed,
        enrollmentDate: new Date(),
        lastAccessDate: new Date(),
      },
    });

    // Award achievements if course is completed
    if (courseProgress.completed && !courseProgress.previouslyCompleted) {
      await awardCourseCompletionAchievement(
        userId,
        video.courseId,
        video.course.title
      );
    }

    // Log progress event for analytics
    console.log(
      `Progress updated: User ${userId}, Video ${videoId}, Event: ${event}, Time: ${watchedSeconds}s, Completed: ${completed}`
    );

    return NextResponse.json({
      success: true,
      progress,
      courseProgress,
    });
  } catch (error) {
    console.error("Error updating progress:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId");
    const videoId = searchParams.get("videoId");
    const userId = session.user.id;

    if (videoId) {
      // Get progress for a specific video
      const progress = await db.progress.findUnique({
        where: {
          userId_videoId: {
            userId,
            videoId,
          },
        },
        include: {
          video: {
            include: {
              course: true,
            },
          },
        },
      });

      return NextResponse.json({
        success: true,
        progress,
      });
    }

    if (courseId) {
      // Get progress for all videos in a course
      const progress = await db.progress.findMany({
        where: {
          userId,
          video: {
            courseId,
          },
        },
        include: {
          video: true,
        },
        orderBy: {
          video: {
            position: "asc",
          },
        },
      });

      const courseProgress = await calculateCourseProgress(userId, courseId);

      return NextResponse.json({
        success: true,
        progress,
        courseProgress,
      });
    }

    // Get all progress for the user
    const progress = await db.progress.findMany({
      where: { userId },
      include: {
        video: {
          include: {
            course: true,
          },
        },
      },
      orderBy: {
        lastWatched: "desc",
      },
      take: 50, // Limit to recent progress
    });

    return NextResponse.json({
      success: true,
      progress,
    });
  } catch (error) {
    console.error("Error fetching progress:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Calculate comprehensive course progress
 */
async function calculateCourseProgress(userId: string, courseId: string) {
  // Get all videos in the course
  const courseVideos = await db.video.findMany({
    where: { courseId },
    orderBy: { position: "asc" },
  });

  // Get user's progress for all videos in the course
  const userProgress = await db.progress.findMany({
    where: {
      userId,
      video: {
        courseId,
      },
    },
  });

  // Check if course was previously completed
  const enrollment = await db.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId,
      },
    },
  });

  const totalVideos = courseVideos.length;
  const completedVideos = userProgress.filter((p) => p.completed).length;
  const overallProgress =
    totalVideos > 0 ? Math.round((completedVideos / totalVideos) * 100) : 0;
  const completed = overallProgress >= 100;
  const previouslyCompleted = enrollment?.completed || false;

  // Calculate total watch time
  const totalWatchTime = userProgress.reduce(
    (sum, p) => sum + p.watchedSeconds,
    0
  );

  return {
    courseId,
    totalVideos,
    completedVideos,
    overallProgress,
    completed,
    previouslyCompleted,
    totalWatchTime,
    videosWithProgress: userProgress.length,
  };
}

/**
 * Award course completion achievement
 */
async function awardCourseCompletionAchievement(
  userId: string,
  courseId: string,
  courseTitle: string
) {
  try {
    await db.achievement.create({
      data: {
        userId,
        type: "course_completion",
        title: "Course Completed!",
        description: `Congratulations! You have completed the course "${courseTitle}"`,
        imageUrl: "/achievements/course-completion.png",
        awardedAt: new Date(),
      },
    });

    console.log(
      `Achievement awarded: Course completion for ${courseTitle} to user ${userId}`
    );
  } catch (error) {
    console.error("Error awarding achievement:", error);
  }
}
