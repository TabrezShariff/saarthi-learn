# YouTube Course Tracking Implementation

This document outlines the implementation of the dynamic dashboard feature that tracks user progress on YouTube courses.

## Database Schema

We've extended the Prisma schema to support course tracking with the following models:

- **Course**: Represents a YouTube playlist
- **Video**: Individual videos within a playlist
- **Enrollment**: Tracks user enrollment in courses
- **Progress**: Records video watching progress
- **Achievement**: Stores user achievements and rewards

## API Routes

### Course Management APIs

1. **GET /api/courses**

   - Gets all courses with optional filtering by subject, language, and level
   - Returns courses with enrollment status and progress for logged-in users

2. **POST /api/courses**

   - Handles course enrollment
   - Creates course record from YouTube playlist if not already in database

3. **GET /api/user/dashboard**

   - Provides all dashboard data including course stats, progress, and recommendations
   - Calculates time spent learning, completed courses, and earned certificates

4. **POST /api/user/progress/:videoId**
   - Tracks video watching progress
   - Updates completion status when video is fully watched

## Components

### Dashboard Page

The dashboard (`/dashboard`) displays:

1. **User Stats**

   - Total enrolled courses
   - Completed courses
   - Study time in hours
   - Earned certificates

2. **Continue Learning Section**

   - Shows courses in progress
   - Displays progress bars for each course
   - Links directly to where the user left off

3. **Recommendation Section**

   - Suggests courses based on user interests and popular content
   - Shows course image, title, level, and category

4. **Achievements Section**
   - Displays recent achievements and badges
   - Shows completion certificates

### Course Player

The course player (`/courses/[courseId]`) includes:

1. **Video Player**

   - Embedded YouTube iframe
   - Progress tracking
   - Time markers

2. **Course Content Sidebar**

   - List of all videos in the course
   - Visual indicators for completed videos
   - Current video highlight

3. **Course Information**
   - Description tab
   - Notes tab for taking notes
   - Resources tab for additional materials

## Implementation Notes

### YouTube Integration

- We use the YouTube Data API to fetch playlist and video information
- Course data is stored locally after initial fetch to reduce API calls
- Video progress is tracked on the client and synced to the server

### Progress Tracking

- Video progress is tracked in seconds
- Completion is marked when a user watches at least 90% of a video
- Course progress is calculated as (completed videos / total videos) \* 100

### Next Steps

1. **Authentication Integration**

   - Connect the enrollment system with the authentication service
   - Restrict course access based on enrollment status

2. **Recommendation Engine**

   - Implement a more sophisticated recommendation algorithm
   - Consider user interests, previous courses, and learning patterns

3. **Offline Support**

   - Add functionality to download videos for offline viewing
   - Sync progress when user comes back online

4. **Certificate Generation**
   - Create downloadable PDF certificates upon course completion
   - Add blockchain verification for certificates

## Technical Challenges

1. **YouTube API Quotas**

   - The YouTube Data API has strict quotas
   - Implementation uses caching to reduce API calls

2. **Progress Sync**

   - Video progress needs to be reliably saved even if user closes the page
   - Uses periodic saving and beforeunload events

3. **Mobile Experience**
   - Optimized layout for mobile users
   - Handles interruptions like incoming calls or app switching
