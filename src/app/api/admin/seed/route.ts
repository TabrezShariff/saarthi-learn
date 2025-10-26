import { NextResponse } from "next/server";
import { seedCourses } from "@/lib/seedCourses";

export async function POST() {
  try {
    // Optional: Add some authentication here to protect this endpoint
    // For now, we'll allow it for development purposes

    const result = await seedCourses();

    return NextResponse.json({
      success: true,
      message: "Courses seeded successfully",
      data: result,
    });
  } catch (error) {
    console.error("Error seeding courses:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to seed courses",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
