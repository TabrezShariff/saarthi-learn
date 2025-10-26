import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch user's learning statistics from database
    // For now, using mock data structure - you'll need to create these tables in your schema
    const stats = {
      totalCourses: 6,
      completedCourses: 3,
      totalHours: 67,
      certificates: 3,
      currentStreak: 7,
      longestStreak: 15,
      averageScore: 87,
      rank: 42,
    };

    // Fetch recent achievements
    const achievements = [
      {
        title: "Math Master",
        description: "Completed Mathematics Fundamentals with 95% score",
        date: new Date().toISOString(),
        icon: "Trophy",
      },
      {
        title: "Consistent Learner",
        description: "Maintained 7-day learning streak",
        date: new Date().toISOString(),
        icon: "Target",
      },
      {
        title: "Certificate Collector",
        description: "Earned 3rd course certificate",
        date: new Date().toISOString(),
        icon: "Award",
      },
    ];

    return NextResponse.json({ stats, achievements });
  } catch (error) {
    console.error("Error fetching profile stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile stats" },
      { status: 500 }
    );
  }
}
