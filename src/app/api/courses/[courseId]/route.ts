import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "../../../../../generated/prisma";
import { auth } from "@/lib/auth";

const prisma = new PrismaClient();

// Helper function to check if a string is a valid MongoDB ObjectId
function isValidObjectId(id: string): boolean {
  return /^[a-f\d]{24}$/i.test(id);
}

// GET /api/courses/[courseId] - Get course details with user progress
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    console.log("📚 GET /api/courses/[courseId] - Starting request");

    const session = await auth.api.getSession({
      headers: req.headers,
    });
    console.log(
      "🔐 Session check:",
      session?.user ? `User: ${session.user.email}` : "No user"
    );

    const { courseId } = await params;
    console.log("🎯 Requested courseId:", courseId);
    console.log("🔍 Is valid ObjectId:", isValidObjectId(courseId));

    // Build the where clause conditionally based on whether courseId is a valid ObjectId
    const whereClause = isValidObjectId(courseId)
      ? {
          OR: [{ id: courseId }, { youtubeId: courseId }],
        }
      : {
          youtubeId: courseId, // Only search by youtubeId if not a valid ObjectId
        };

    // First, try to get course from database by ID (for existing courses) or youtubeId (for YouTube playlists)
    let course = await prisma.course.findFirst({
      where: whereClause,
      include: {
        videos: {
          orderBy: { position: "asc" },
        },
      },
    });

    if (course) {
      console.log(
        "✅ Course found in database:",
        course.title,
        `(${course.videos.length} videos)`
      );

      // If course exists but has no videos, try to fetch and create them from YouTube
      if (course.videos.length === 0 && course.youtubeId) {
        console.log(
          `⚠️ Course has no videos, attempting to fetch from YouTube playlist: ${course.youtubeId}`
        );
        try {
          const { fetchPlaylist, fetchVideo } = await import(
            "@/lib/services/youtubeService"
          );
          const playlistData = await fetchPlaylist(course.youtubeId);

          if (
            playlistData &&
            playlistData.items &&
            playlistData.items.length > 0
          ) {
            console.log(
              `🎥 Found ${playlistData.items.length} videos in YouTube playlist, creating them...`
            );
            const videoPromises = playlistData.items
              .slice(0, 10)
              .map(async (item, index) => {
                try {
                  const videoData = await fetchVideo(item.videoId);

                  // Create video with data from API or fallback to basic info
                  return prisma.video.create({
                    data: {
                      youtubeId: item.videoId,
                      courseId: course!.id,
                      title: videoData?.title || `Video ${index + 1}`,
                      description:
                        videoData?.description || `Lesson ${index + 1}`,
                      duration: videoData?.duration || 600,
                      position: item.position,
                      thumbnailUrl:
                        videoData?.thumbnails.medium?.url ||
                        `https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`,
                    },
                  });
                } catch (videoError) {
                  console.error(
                    `❌ Error creating video ${item.videoId}:`,
                    videoError
                  );
                  // Create video anyway with minimal data
                  try {
                    return prisma.video.create({
                      data: {
                        youtubeId: item.videoId,
                        courseId: course!.id,
                        title: `Video ${index + 1}`,
                        description: `Lesson ${index + 1}`,
                        duration: 600,
                        position: item.position,
                        thumbnailUrl: `https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`,
                      },
                    });
                  } catch (fallbackError) {
                    console.error(
                      `❌ Failed to create fallback video:`,
                      fallbackError
                    );
                    return null;
                  }
                }
              });

            const videos = await Promise.all(videoPromises);
            const successCount = videos.filter((v) => v !== null).length;
            console.log(
              `✅ Created ${successCount} videos for existing course`
            );

            // Refresh course with videos
            course = await prisma.course.findUnique({
              where: { id: course.id },
              include: {
                videos: {
                  orderBy: { position: "asc" },
                },
              },
            });
            console.log(
              `🔄 Course refreshed with ${course?.videos.length} videos`
            );
          }
        } catch (error) {
          console.error(`❌ Error fetching videos for existing course:`, error);
        }
      }
    }

    // If not found in database, check if it's a YouTube playlist ID and create course entry
    if (!course) {
      console.log(
        `🔍 Course ${courseId} not found in database, checking YouTube...`
      );

      try {
        // Import YouTube service functions
        const { fetchPlaylist, fetchVideo } = await import(
          "@/lib/services/youtubeService"
        );
        console.log("📦 YouTube service imported successfully");

        // Fetch playlist from YouTube
        console.log(`🎬 Fetching playlist from YouTube: ${courseId}`);
        const playlistData = await fetchPlaylist(courseId);

        if (playlistData) {
          console.log(
            `✅ Found YouTube playlist: ${playlistData.title} (${playlistData.videoCount} videos)`
          );

          // Create course in database (let MongoDB auto-generate ObjectId, use youtubeId for playlist reference)
          console.log("💾 Creating course in database from YouTube data...");
          course = await prisma.course.create({
            data: {
              youtubeId: courseId,
              title: playlistData.title,
              description: playlistData.description,
              instructor: playlistData.channelTitle,
              imageUrl:
                playlistData.thumbnails.high?.url ||
                playlistData.thumbnails.medium?.url ||
                "/logo.jpg",
              category: "education",
              language: "english", // Default, could be enhanced with language detection
              level: "All Levels",
              totalVideos: playlistData.videoCount,
            },
            include: {
              videos: {
                orderBy: { position: "asc" },
              },
            },
          });

          // Create videos if playlist has items and course was created successfully
          if (course && playlistData.items && playlistData.items.length > 0) {
            console.log(
              `🎥 Creating ${playlistData.items.length} videos for course ${course.id}`
            );
            const videoPromises = playlistData.items
              .slice(0, 10)
              .map(async (item, index) => {
                try {
                  const videoData = await fetchVideo(item.videoId);

                  // Create video with data from API or fallback to basic info
                  return prisma.video.create({
                    data: {
                      youtubeId: item.videoId,
                      courseId: course!.id,
                      title: videoData?.title || `Video ${index + 1}`,
                      description:
                        videoData?.description ||
                        `Lesson ${index + 1} of ${playlistData.title}`,
                      duration: videoData?.duration || 600, // Default 10 minutes if API unavailable
                      position: item.position,
                      thumbnailUrl:
                        videoData?.thumbnails.medium?.url ||
                        `https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`,
                    },
                  });
                } catch (videoError) {
                  console.error(
                    `❌ Error creating video ${item.videoId}:`,
                    videoError
                  );
                  // Create video anyway with minimal data
                  try {
                    return prisma.video.create({
                      data: {
                        youtubeId: item.videoId,
                        courseId: course!.id,
                        title: `Video ${index + 1}`,
                        description: `Lesson ${index + 1}`,
                        duration: 600,
                        position: item.position,
                        thumbnailUrl: `https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`,
                      },
                    });
                  } catch (fallbackError) {
                    console.error(
                      `❌ Failed to create fallback video:`,
                      fallbackError
                    );
                    return null;
                  }
                }
              });

            const videos = await Promise.all(videoPromises);
            const successCount = videos.filter((v) => v !== null).length;
            console.log(
              `✅ Created ${successCount} videos successfully (${playlistData.items.length} total in playlist)`
            );

            // Refresh course with videos
            course = await prisma.course.findUnique({
              where: { id: course.id },
              include: {
                videos: {
                  orderBy: { position: "asc" },
                },
              },
            });
            console.log(
              `🔄 Course refreshed with ${course?.videos.length} videos`
            );
          }
        } else {
          console.log(
            `⚠️ No YouTube playlist found for ID: ${courseId} - creating mock course`
          );
          // Create a mock course for testing when YouTube API is not available
          course = await prisma.course.create({
            data: {
              youtubeId: courseId,
              title: `Course ${courseId}`,
              description:
                "This is a sample course created for testing purposes.",
              instructor: "Test Instructor",
              imageUrl: "/logo.jpg",
              category: "education",
              language: "english",
              level: "All Levels",
              totalVideos: 5,
            },
            include: {
              videos: {
                orderBy: { position: "asc" },
              },
            },
          });

          // Create some mock videos
          const mockVideos = [
            { title: "Introduction", duration: 300 },
            { title: "Basic Concepts", duration: 450 },
            { title: "Advanced Topics", duration: 600 },
            { title: "Practice Session", duration: 720 },
            { title: "Conclusion", duration: 240 },
          ];

          if (course) {
            const courseId_safe = course.id; // Capture course ID for use in closure
            const videoPromises = mockVideos.map(async (mockVideo, index) => {
              return prisma.video.create({
                data: {
                  youtubeId: `${courseId}_video_${index + 1}`,
                  courseId: courseId_safe,
                  title: mockVideo.title,
                  description: `Mock video: ${mockVideo.title}`,
                  duration: mockVideo.duration,
                  position: index + 1,
                  thumbnailUrl: "/logo.jpg",
                },
              });
            });

            await Promise.all(videoPromises);
            console.log(
              `✅ Created ${mockVideos.length} mock videos for testing`
            );

            // Refresh course with videos
            course = await prisma.course.findUnique({
              where: { id: course.id },
              include: {
                videos: {
                  orderBy: { position: "asc" },
                },
              },
            });
            console.log(
              `🔄 Mock course refreshed with ${course?.videos.length} videos`
            );
          }
        }
      } catch (youtubeError) {
        console.error("❌ Error fetching from YouTube:", youtubeError);
        console.error(
          "Stack trace:",
          youtubeError instanceof Error ? youtubeError.stack : "N/A"
        );
      }
    }

    if (!course) {
      console.log("❌ Course could not be found or created");
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    console.log(
      `✅ Returning course: ${course.title} with ${course.videos.length} videos`
    );

    // Debug: Log first video details
    if (course.videos.length > 0) {
      console.log(`📹 First video sample:`, {
        id: course.videos[0].id,
        youtubeId: course.videos[0].youtubeId,
        title: course.videos[0].title,
        position: course.videos[0].position,
      });
    }

    // Get user's progress if authenticated
    let userProgress = null;
    let videosWithProgress = course.videos;

    // If user is authenticated, get their progress
    if (session?.user) {
      console.log(`📊 Fetching progress for user ${session.user.email}...`);
      const userId = session.user.id;

      // Get user's enrollment
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: userId,
            courseId: course.id, // Use actual database course ID
          },
        },
      });
      console.log(
        `📋 Enrollment found:`,
        enrollment ? `Yes (${enrollment.progress}% complete)` : "No"
      );

      // Get progress for all videos in this course
      const videoProgress = await prisma.progress.findMany({
        where: {
          userId: userId,
          video: {
            courseId: course.id, // Use actual database course ID
          },
        },
      });
      console.log(
        `🎬 Video progress found: ${videoProgress.length} videos tracked`
      );

      // Map progress to videos
      videosWithProgress = course.videos.map((video) => {
        const progress = videoProgress.find((p) => p.videoId === video.id);
        return {
          ...video,
          completed: progress?.completed || false,
          watchedSeconds: progress?.watchedSeconds || 0,
        };
      });

      userProgress = {
        enrolled: !!enrollment,
        progress: enrollment?.progress || 0,
        completed: enrollment?.completed || false,
        lastAccessDate: enrollment?.lastAccessDate,
      };
    }

    console.log(`📤 Sending response with ${videosWithProgress.length} videos`);
    return NextResponse.json({
      id: course.id,
      youtubeId: course.youtubeId,
      title: course.title,
      description: course.description,
      instructor: course.instructor,
      imageUrl: course.imageUrl,
      category: course.category,
      language: course.language,
      level: course.level,
      totalVideos: course.totalVideos,
      videoCount: course.videos.length,
      currentProgress: userProgress?.progress || 0,
      videos: videosWithProgress,
      userProgress,
    });
  } catch (error) {
    console.error("❌ Error in GET /api/courses/[courseId]:", error);
    console.error(
      "Error details:",
      error instanceof Error ? error.message : String(error)
    );
    console.error(
      "Stack trace:",
      error instanceof Error ? error.stack : "No stack trace"
    );

    return NextResponse.json(
      {
        error: "Failed to fetch course data",
        message: error instanceof Error ? error.message : "Unknown error",
        details:
          process.env.NODE_ENV === "development" ? String(error) : undefined,
      },
      { status: 500 }
    );
  }
}

// POST /api/courses/[courseId] - Enroll in course
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    console.log("📝 POST /api/courses/[courseId] - Enrollment request");

    const session = await auth.api.getSession({
      headers: req.headers,
    });

    if (!session?.user) {
      console.log("❌ No user session found");
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    console.log(`🔐 User authenticated: ${session.user.email}`);

    const { courseId } = await params;
    console.log(`🎯 Enrolling in course: ${courseId}`);
    console.log("🔍 Is valid ObjectId:", isValidObjectId(courseId));

    // Build the where clause conditionally based on whether courseId is a valid ObjectId
    const whereClause = isValidObjectId(courseId)
      ? {
          OR: [{ id: courseId }, { youtubeId: courseId }],
        }
      : {
          youtubeId: courseId, // Only search by youtubeId if not a valid ObjectId
        };

    // Check if course exists (using the same logic as GET to handle YouTube playlists)
    let course = await prisma.course.findFirst({
      where: whereClause,
    });

    if (course) {
      console.log(`✅ Course found: ${course.title}`);
    }

    // If not found in database, try to create from YouTube playlist
    if (!course) {
      console.log("🔍 Course not in DB, attempting to create from YouTube...");
      try {
        const { fetchPlaylist, fetchVideo } = await import(
          "@/lib/services/youtubeService"
        );
        const playlistData = await fetchPlaylist(courseId);

        if (playlistData) {
          console.log(
            `📺 Creating course from YouTube: ${playlistData.title} (${playlistData.videoCount} videos)`
          );
          course = await prisma.course.create({
            data: {
              youtubeId: courseId,
              title: playlistData.title,
              description: playlistData.description,
              instructor: playlistData.channelTitle,
              imageUrl:
                playlistData.thumbnails.high?.url ||
                playlistData.thumbnails.medium?.url ||
                "/logo.jpg",
              category: "education",
              language: "english",
              level: "All Levels",
              totalVideos: playlistData.videoCount,
            },
          });
          console.log(`✅ Course created: ${course.id}`);

          // Create videos from playlist items
          if (course && playlistData.items && playlistData.items.length > 0) {
            console.log(
              `🎥 Creating ${playlistData.items.length} videos for course ${course.id}`
            );
            const videoPromises = playlistData.items
              .slice(0, 10)
              .map(async (item, index) => {
                try {
                  const videoData = await fetchVideo(item.videoId);

                  // Create video with data from API or fallback to basic info
                  return prisma.video.create({
                    data: {
                      youtubeId: item.videoId,
                      courseId: course!.id,
                      title: videoData?.title || `Video ${index + 1}`,
                      description:
                        videoData?.description ||
                        `Lesson ${index + 1} of ${playlistData.title}`,
                      duration: videoData?.duration || 600,
                      position: item.position,
                      thumbnailUrl:
                        videoData?.thumbnails.medium?.url ||
                        `https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`,
                    },
                  });
                } catch (videoError) {
                  console.error(
                    `❌ Error creating video ${item.videoId}:`,
                    videoError
                  );
                  // Create video anyway with minimal data
                  try {
                    return prisma.video.create({
                      data: {
                        youtubeId: item.videoId,
                        courseId: course!.id,
                        title: `Video ${index + 1}`,
                        description: `Lesson ${index + 1}`,
                        duration: 600,
                        position: item.position,
                        thumbnailUrl: `https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`,
                      },
                    });
                  } catch (fallbackError) {
                    console.error(
                      `❌ Failed to create fallback video:`,
                      fallbackError
                    );
                    return null;
                  }
                }
              });

            const videos = await Promise.all(videoPromises);
            const successCount = videos.filter((v) => v !== null).length;
            console.log(
              `✅ Created ${successCount} videos successfully in POST (${playlistData.items.length} total in playlist)`
            );
          }
        } else {
          console.log("⚠️ YouTube API returned null");
        }
      } catch (error) {
        console.error("❌ Error creating course from YouTube:", error);
      }
    }

    if (!course) {
      console.log("❌ Course not found");
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    console.log(`💾 Creating/updating enrollment for user ${session.user.id}`);

    // Create or update enrollment (use the actual database course ID)
    const enrollment = await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId: course.id, // Use the actual database ID, not the YouTube playlist ID
        },
      },
      update: {
        lastAccessDate: new Date(),
      },
      create: {
        userId: session.user.id,
        courseId: course.id, // Use the actual database ID, not the YouTube playlist ID
        enrollmentDate: new Date(),
        lastAccessDate: new Date(),
        progress: 0,
        completed: false,
      },
    });

    console.log(`✅ Enrollment successful: ${enrollment.id}`);

    return NextResponse.json({
      success: true,
      enrollment,
    });
  } catch (error) {
    console.error("❌ Error enrolling in course:", error);
    console.error(
      "Error details:",
      error instanceof Error ? error.message : String(error)
    );
    console.error(
      "Stack trace:",
      error instanceof Error ? error.stack : "No stack trace"
    );
    return NextResponse.json(
      { error: "Failed to enroll in course" },
      { status: 500 }
    );
  }
}
