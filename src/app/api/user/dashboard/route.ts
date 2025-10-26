import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "../../../../../generated/prisma";
import { auth } from "@/lib/auth";

const prisma = new PrismaClient();

// GET /api/user/dashboard - Get user's dashboard data
export async function GET(req: NextRequest) {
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

    const userId = session.user.id;
    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") || "month"; // 'week', 'month', 'all'

    // Date calculations
    const now = new Date();
    let startDate: Date;

    if (period === "week") {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
    } else if (period === "month") {
      startDate = new Date(now);
      startDate.setMonth(now.getMonth() - 1);
    } else {
      startDate = new Date(0); // All time
    }

    // Get all enrollments for the user
    const enrollments = await prisma.enrollment.findMany({
      where: { userId },
      include: {
        course: {
          include: {
            videos: true,
          },
        },
      },
    });

    // Get progress for each video the user has watched
    const videoProgress = await prisma.progress.findMany({
      where: {
        userId,
        lastWatched: { gte: startDate },
      },
      include: {
        video: true,
      },
    });

    // Get recent achievements
    const achievements = await prisma.achievement.findMany({
      where: {
        userId,
        awardedAt: { gte: startDate },
      },
      orderBy: {
        awardedAt: "desc",
      },
      take: 5,
    });

    // Calculate total study time in seconds
    const totalStudyTimeInSeconds = videoProgress.reduce(
      (total, progress) => total + progress.watchedSeconds,
      0
    );

    // Convert to hours
    const totalStudyTimeInHours = Math.round(totalStudyTimeInSeconds / 3600);

    // Get completed courses
    const completedCourses = enrollments.filter(
      (enrollment) => enrollment.completed
    );

    // Get courses with certificates
    const certificateCount = enrollments.filter(
      (enrollment) => enrollment.certificateIssued
    ).length;

    // Get courses in progress for "Continue Learning"
    const coursesInProgress = enrollments
      .filter((enrollment) => !enrollment.completed && enrollment.progress > 0)
      .sort(
        (a, b) =>
          new Date(b.lastAccessDate).getTime() -
          new Date(a.lastAccessDate).getTime()
      )
      .slice(0, 5)
      .map((enrollment) => ({
        id: enrollment.courseId,
        title: enrollment.course.title,
        imageUrl: enrollment.course.imageUrl,
        progress: enrollment.progress,
        lastAccessed: enrollment.lastAccessDate,
        videoCount: enrollment.course.videos.length,
        youtubeId: enrollment.course.youtubeId,
      }));

    // Get popular courses as recommendations (courses user is not enrolled in)
    // In a real app, this would use a recommendation algorithm
    const allCourses = await prisma.course.findMany({
      where: {
        id: {
          notIn: enrollments.map((e) => e.courseId),
        },
      },
      take: 5,
      orderBy: {
        enrollments: {
          _count: "desc",
        },
      },
    });

    return NextResponse.json({
      stats: {
        totalCourses: enrollments.length,
        completedCourses: completedCourses.length,
        studyTimeHours: totalStudyTimeInHours,
        certificateCount: certificateCount,
      },
      continueWatching: coursesInProgress,
      recommendations: allCourses.map((course) => ({
        id: course.id,
        title: course.title,
        imageUrl: course.imageUrl,
        level: course.level,
        category: course.category,
        youtubeId: course.youtubeId,
      })),
      achievements: achievements,
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
