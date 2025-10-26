import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { PrismaClient } from "../../../../../../generated/prisma";

const prisma = new PrismaClient();

// POST /api/user/progress/:videoId - Track and record video watching progress
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: req.headers,
    });

    if (!session?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { watchedSeconds, completed = false } = await req.json();
    const { videoId } = await params;

    if (typeof watchedSeconds !== "number") {
      return NextResponse.json(
        { error: "watchedSeconds must be a number" },
        { status: 400 }
      );
    }

    // Find the video to update progress for
    const video = await prisma.video.findUnique({
      where: {
        id: videoId,
      },
    });

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    // Update or create progress record
    const progress = await prisma.progress.upsert({
      where: {
        userId_videoId: {
          userId: session.user.id,
          videoId: videoId,
        },
      },
      update: {
        watchedSeconds: watchedSeconds,
        completed: completed,
        lastWatched: new Date(),
      },
      create: {
        userId: session.user.id,
        videoId: videoId,
        watchedSeconds: watchedSeconds,
        completed: completed,
        lastWatched: new Date(),
      },
    });

    // Update course progress
    const courseProgress = await updateCourseProgress(
      session.user.id,
      video.courseId
    );

    return NextResponse.json({
      success: true,
      progress,
      courseProgress,
      message: "Progress updated successfully",
    });
  } catch (error) {
    console.error("Error updating progress:", error);
    return NextResponse.json(
      { error: "Failed to update progress" },
      { status: 500 }
    );
  }
}

// Helper function to update course progress based on video progress
async function updateCourseProgress(userId: string, courseId: string) {
  try {
    // Get all videos for the course
    const allVideos = await prisma.video.findMany({
      where: {
        courseId: courseId,
      },
    });

    // Get completed videos for this course and user
    const completedVideos = await prisma.progress.count({
      where: {
        userId: userId,
        completed: true,
        video: {
          courseId: courseId,
        },
      },
    });

    // Calculate progress percentage
    const totalVideos = allVideos.length;
    const progressPercentage =
      totalVideos > 0 ? Math.round((completedVideos / totalVideos) * 100) : 0;
    const completed = progressPercentage === 100;

    // Update enrollment record
    const enrollment = await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: userId,
          courseId: courseId,
        },
      },
      update: {
        progress: progressPercentage,
        completed: completed,
        lastAccessDate: new Date(),
      },
      create: {
        userId: userId,
        courseId: courseId,
        progress: progressPercentage,
        completed: completed,
        enrollmentDate: new Date(),
        lastAccessDate: new Date(),
      },
    });

    // If course is completed and no certificate issued yet, create achievement
    if (completed && !enrollment.certificateIssued) {
      const course = await prisma.course.findUnique({
        where: { id: courseId },
      });

      if (course) {
        await prisma.achievement.create({
          data: {
            userId: userId,
            type: "course_completion",
            title: `Completed ${course.title}`,
            description: `You've successfully completed all lessons in ${course.title}`,
            awardedAt: new Date(),
          },
        });

        // Update enrollment to mark certificate as issued
        await prisma.enrollment.update({
          where: {
            userId_courseId: {
              userId: userId,
              courseId: courseId,
            },
          },
          data: {
            certificateIssued: true,
          },
        });
      }
    }

    return {
      courseId,
      progress: progressPercentage,
      completed,
    };
  } catch (error) {
    console.error("Error updating course progress:", error);
    return null;
  }
}
