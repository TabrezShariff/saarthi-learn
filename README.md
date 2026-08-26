# Saarthi-Learn

Saarthi-Learn is an AI-powered e-learning platform designed to help students learn in a simple, accessible, and multilingual way. The application combines personalized course discovery, native-language learning support, AI tutoring, YouTube-based video lessons, and lecture transcription to make online education more practical for learners in Indian regional language contexts.

The platform is built with Next.js, TypeScript, Prisma, MongoDB, Better Auth, and Gemini AI. It is structured around a learner dashboard, course explorer, progress tracking, AI chat assistant, and video-to-notes workflow.

## 1. Project overview

### Business purpose
Saarthi-Learn focuses on making education easier for students who may prefer learning in regional languages and need structured support while studying. The product includes:

- Course exploration and enrollment
- Video-based learning with progress persistence
- Personalized dashboard and recommendations
- AI tutor for academic support
- Lecture transcription and PDF/text note generation
- Multilingual experience for Hindi and other Indian languages

### Key product idea
The platform blends three core education experiences:

1. Structured learning through curated course playlists
2. Self-paced study with video progress and completion tracking
3. AI-assisted guidance through Saarthi Buddy and automated lecture summarization

## 2. End-to-end functionality

### 2.1 Authentication and user identity
The app uses Better Auth with a Prisma MongoDB adapter.

Features:

- Email and password sign-up/sign-in
- Google OAuth login support
- Session-based user management
- User profile data saved in MongoDB via Prisma
- User roles, languages, and profile metadata support

Authentication code is centered in:

- `src/lib/auth.ts`
- `src/lib/auth-client.ts`
- Prisma models for `User`, `Session`, `Account`, and `Verification`

Typical user journey:

- User lands on `/login` or `/signup`
- User authenticates via email/password or Google
- Access is granted to dashboard and protected learning pages
- Session is used to fetch user-specific state for courses and progress

### 2.2 Dashboard and learner analytics
The dashboard provides a personalized overview for the logged-in learner.

It displays:

- Total enrolled courses
- Number of completed courses
- Total study hours computed from watched video progress
- Certificates earned count
- Continue Learning module with recently active courses
- Achievement cards
- Recommendations for additional courses

The dashboard data is served from:

- `src/app/api/user/dashboard/route.ts`

Frontend page:

- `src/app/(sidebar)/dashboard/page.tsx`

### 2.3 Course discovery and catalog
The course explorer is one of the main learning surfaces in the product.

Capabilities:

- Browse courses by subject and language
- Search for courses by title, description, or instructor
- Filter by subject, level, and language
- Fallback to structured offline course data if external data is unavailable
- Fetch curated course playlists from YouTube API when needed

Relevant code paths:

- `src/app/api/courses/route.ts`
- `src/lib/services/youtubeService.ts`
- `src/app/(sidebar)/courses/page.tsx`

The system supports two sources for course content:

- Database-backed courses stored in MongoDB
- YouTube playlist-based course discovery via Google YouTube Data API

If a course is not found in the database, the app attempts to look it up by YouTube playlist and stores its metadata and video data in MongoDB for later access.

### 2.4 Course viewing and video playback
Each course page loads the course detail and all playlist/video items.

User capabilities:

- View course overview and metadata
- Open learning content inside a video player
- Watch lessons using the YouTube IFrame API
- Track progress while watching a lesson
- Mark progress completion when a learner watches enough of the video
- Update course-level enrollment progress automatically

Technical implementation:

- `src/app/api/courses/[courseId]/route.ts`
- `src/lib/youtubeTracker.ts`
- `src/components/ui/course-viewer.tsx`
- `src/app/(sidebar)/courses/[courseId]/page.tsx`

Progress tracking logic includes:

- Player state monitoring: started, playing, paused, ended
- Periodic progress updates to the database
- Completion threshold logic (90% completion used in the tracker)
- Enrollment progress recalculation using each watched video

### 2.5 Progress persistence and learning analytics
Progress is stored in MongoDB through Prisma models:

- `Enrollment`
- `Progress`
- `Achievement`

The platform records:

- watched seconds per video
- whether a video is complete
- last access timestamps
- overall course completion percentage
- awardable achievements such as course completion or milestones

The progress API is implemented in:

- `src/app/api/progress/route.ts`
- `src/app/api/user/progress/[videoId]/route.ts`

This allows the app to support a continuous learning loop rather than just static content browsing.

### 2.6 Saarthi Buddy: AI tutor
Saarthi Buddy is the AI learning assistant built on Gemini.

Functions:

- Students ask conceptual or academic questions
- Assistant keeps recent conversation context for better follow-up answers
- Supports educational responses in plain and understandable language
- Can answer within subject-specific contexts
- Provides fallback messaging when AI service is unavailable or rate-limited

Relevant files:

- `src/app/api/saarthi-buddy/route.ts`
- `src/lib/gemini.ts`
- `src/app/(sidebar)/saarthi-buddy/page.tsx`

This is designed as an interactive mentor to help students clarify concepts, revise topics, and ask educational questions without leaving the platform.

### 2.7 Saarthi Notes: lecture transcription workflow
This feature turns uploaded video lectures into transcripts and summaries.

User flow:

- User uploads a lecture video (MP4, AVI, MOV, WMV, WebM)
- File is validated for type and size
- Lecture record is created in MongoDB
- Video is processed via Gemini AI
- Transcript is generated from the media content
- Summary is created in the learner’s preferred language
- Transcript is uploaded to Filebase storage
- User can download the transcript as `.txt` or PDF

Relevant code:

- `src/app/api/transcribe-upload/route.ts`
- `src/app/(sidebar)/saarthi-notes/page.tsx`
- `src/lib/filebase.ts`
- `src/lib/pdfService.ts`

This workflow is especially valuable for students who want lecture notes in their native language after watching a class recording.

### 2.8 Profile and settings management
Users can view and update personal profile details such as:

- Name
- Profile image
- Role
- Preferred language

Relevant files:

- `src/app/api/profile/route.ts`
- `src/app/(sidebar)/profile/page.tsx`
- `src/app/(sidebar)/settings/page.tsx`
- `src/components/app-sidebar.tsx`

This makes the platform personalized and user-aware across learning journeys.

## 3. System architecture

### Frontend
- Next.js App Router
- TypeScript
- React 19
- Tailwind CSS
- Radix UI-based component library components

### Backend
- Next.js server actions and API routes
- Prisma ORM for database access
- MongoDB as the primary data store

### AI services
- Google Gemini for:
  - AI tutoring
  - transcript generation
  - lecture summary generation

### Media and storage
- YouTube Data API for educational content discovery
- Filebase for transcript storage
- Theme and asset rendering via static public files and Next Image

### Authentication and session management
- Better Auth
- Prisma MongoDB adapter
- Cookie-based session support for authenticated pages

## 4. Project structure

```text
saarthi-learn/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (sidebar)/
│   │   ├── api/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── app-header.tsx
│   │   ├── app-footer.tsx
│   │   ├── app-sidebar.tsx
│   │   └── ui/
│   ├── lib/
│   │   ├── auth.ts
│   │   ├── auth-client.ts
│   │   ├── db.ts
│   │   ├── gemini.ts
│   │   ├── filebase.ts
│   │   ├── pdfService.ts
│   │   ├── seedCourses.ts
│   │   ├── youtubeTracker.ts
│   │   └── services/
│   └── hooks/
├── prisma/
│   └── schema.prisma
├── generated/
│   └── prisma/
├── public/
├── docs/
├── package.json
├── tsconfig.json
├── next.config.ts
├── components.json
├── README.md
└── .env.local (not committed in source)
```

## 5. Database model summary

The Prisma schema implements a MongoDB-based e-learning model with the following major entities:

### User-related models
- `User`
- `Session`
- `Account`
- `Verification`

These provide authentication and session tracking.

### Learning models
- `Lecture`
  - stores uploaded lecture metadata, transcript URL, summary, file name, size, duration, language, and processing status
- `Course`
  - stores course metadata including YouTube playlist ID, title, instructor, category, image, and language
- `Video`
  - stores individual lesson data such as YouTube video ID, duration, thumbnail, and position within a course
- `Enrollment`
  - tracks course enrollment, progress, completion, and certificate issuance
- `Progress`
  - tracks watched seconds and completion status for each video
- `Achievement`
  - stores learner milestones and awards

## 6. Core API routes

The platform exposes server routes for the learning experience:

- `GET /api/courses` – fetch filtered course catalog
- `GET /api/courses/[courseId]` – fetch course details and videos
- `GET /api/user/dashboard` – fetch learner dashboard stats
- `POST /api/progress` – update watched progress
- `POST /api/transcribe-upload` – upload lecture and generate transcript
- `POST /api/saarthi-buddy` – ask the AI tutor a question
- `GET /api/profile` – fetch current user profile
- `PUT /api/profile` – update profile information
- `GET /api/test/youtube-api` – debug/test YouTube integration

## 7. Environment configuration

Create a `.env.local` file in the project root with variables similar to the following:

```bash
DATABASE_URL="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority"

GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

GEMINI_API_KEY="your-gemini-api-key"
GOOGLE_GEMINI_MODEL="gemini-1.5-flash"

YOUTUBE_DATA_API_KEY="your-youtube-data-api-key"
NEXT_PUBLIC_BETTER_AUTH_URL="http://localhost:3000"
```

Additional storage and cloud variables may also be needed for Filebase or other media-related integrations depending on deployment.

## 8. Setup and run

### Install dependencies

```bash
npm install
```

### Generate Prisma client

```bash
npx prisma generate
```

### Run the project locally

```bash
npm run dev
```

Then open:

```text
http://localhost:3000
```

### Production build

```bash
npm run build
npm run start
```

## 9. Example user journey

A typical student flow in Saarthi-Learn looks like this:

1. Sign in or create an account
2. View the dashboard with personalized stats and suggestions
3. Browse courses by subject or language
4. Open a course and watch lecture videos
5. Progress is tracked automatically as the learner views content
6. Ask Saarthi Buddy questions about difficult concepts
7. Upload lecture videos for transcription and notes generation
8. Download notes or summaries in PDF/text format
9. Resume study and continue learning from the dashboard

## 10. Key strengths of the project

- Multilingual e-learning experience
- AI-enabled tutoring and note generation
- Personalized learning dashboard
- Progress tracking across videos and courses
- YouTube-based educational content integration
- MongoDB-driven persistence for quick iteration
- Next.js-based modern UI and scalable architecture

## 11. Important notes

- The app depends on environment variables for external services such as Gemini, Google auth, and YouTube API.
- The app is designed for educational use and can be extended with additional course providers, assessments, quizzes, or certificates.
- The AI transcription flow uses fallback mock data when Gemini fails so the application remains usable in limited environments.
- For production use, consider implementing stronger security controls, rate limiting, role-based authorization, and monitoring.

## 12. Future enhancement ideas

- Quiz and assessment modules
- Certificate generation with templates
- Community forum or discussion boards
- Recommendation engine based on learner behavior
- Course completion analytics and admin dashboard
- Better multi-language transcript summarization quality
- Admin panel for content moderation and course management

## 13. Conclusion

Saarthi-Learn is a modern AI-powered education platform focused on affordable, accessible, and native-language learning. It combines course browsing, progress tracking, video learning, AI tutoring, and transcript generation into a cohesive system that can support students in self-paced learning environments.

This project is ideal for educational technology use cases where the goal is to simplify learning through personalization, accessibility, and AI support.
