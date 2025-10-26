import { NextResponse } from "next/server";
import {
  getCuratedPlaylists,
  playlistToCourse,
} from "@/lib/services/youtubeService";

export async function GET() {
  const apiKey = process.env.YOUTUBE_DATA_API_KEY;

  try {
    console.log(
      "Testing YouTube API connection with key:",
      apiKey ? `${apiKey.substring(0, 5)}...` : "missing"
    );

    // Try to fetch data for English language as a test
    const playlists = await getCuratedPlaylists("english");

    if (!playlists || playlists.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "No playlists found",
          apiKeyPresent: !!apiKey,
        },
        { status: 404 }
      );
    }

    // Convert the first playlist to course format for testing
    const sampleCourse = playlistToCourse(playlists[0]);

    return NextResponse.json({
      success: true,
      message: "YouTube API connection successful",
      apiKeyPresent: !!apiKey,
      playlistsCount: playlists.length,
      sample: {
        title: sampleCourse.title,
        instructor: sampleCourse.instructor,
        thumbnail: sampleCourse.image,
      },
    });
  } catch (error) {
    console.error("YouTube API Test Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: `Error testing YouTube API: ${
          error instanceof Error ? error.message : String(error)
        }`,
        apiKeyPresent: !!apiKey,
      },
      { status: 500 }
    );
  }
}
