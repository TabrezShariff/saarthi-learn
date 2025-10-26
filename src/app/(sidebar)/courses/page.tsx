"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, BookOpen, AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CourseCard } from "@/components/ui/course-card";
import { authClient } from "@/lib/auth-client";
import {
  playlistToCourse,
  searchPlaylists,
  YouTubePlaylist,
} from "@/lib/services/youtubeService";

// High School Subjects with their YouTube category mappings
const subjects = [
  { id: "all", name: "All Subjects", youtubeCategory: "education" },
  { id: "mathematics", name: "Mathematics", youtubeCategory: "mathematics" },
  { id: "science", name: "Science", youtubeCategory: "science" },
  { id: "physics", name: "Physics", youtubeCategory: "physics" },
  { id: "chemistry", name: "Chemistry", youtubeCategory: "chemistry" },
  { id: "biology", name: "Biology", youtubeCategory: "biology" },
  { id: "english", name: "English", youtubeCategory: "language" },
];

type Course = ReturnType<typeof playlistToCourse>;

// Fallback courses for when API fails
const fallbackCourses: Course[] = [
  {
    id: "fallback1",
    title: "Mathematics Fundamentals",
    description: "Master the basics of mathematics with interactive lessons.",
    instructor: "Dr. Rajesh Kumar",
    rating: 4.8,
    students: 1234,
    duration: "8 weeks",
    level: "Beginner",
    language: "hindi",
    category: "mathematics",
    price: "Free",
    image: "/logo.jpg",
    progress: 0,
    enrolled: false,
    featured: false,
    videoCount: 24,
    url: "#",
  },
  {
    id: "fallback2",
    title: "Basic Science Concepts",
    description: "Explore the wonders of science through hands-on experiments.",
    instructor: "Prof. Meera Sharma",
    rating: 4.7,
    students: 987,
    duration: "6 weeks",
    level: "Intermediate",
    language: "english",
    category: "science",
    price: "Free",
    image: "/logo.jpg",
    progress: 0,
    enrolled: false,
    featured: false,
    videoCount: 18,
    url: "#",
  },
];

export default function CoursesPage() {
  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [sortBy, setSortBy] = useState("popular");
  const [levelFilter, setLevelFilter] = useState("all");
  const [selectedLanguage, setSelectedLanguage] = useState("all");

  // Data states
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);

  const router = useRouter();

  // Get current user session
  useEffect(() => {
    const getSession = async () => {
      try {
        const session = await authClient.getSession();
        if (session.data?.user) {
          setCurrentUser({
            id: session.data.user.id,
            name: session.data.user.name,
            email: session.data.user.email,
          });
        }
      } catch (error) {
        console.error("Error getting session:", error);
      }
    };

    getSession();
  }, []);

  // Handle course enrollment/opening
  const handleCourseOpen = async (course: Course) => {
    try {
      if (!currentUser) {
        alert("Please log in to access courses");
        return;
      }

      // Extract course ID - now all courses should use internal URLs
      const courseId =
        course.url && course.url.startsWith("/courses/")
          ? course.url.split("/courses/")[1]
          : course.id; // Fallback to course.id if URL format is different

      console.log(`Opening course: ${courseId}`);

      // Navigate to the course viewer page
      router.push(`/courses/${courseId}`);
    } catch (error) {
      console.error("Error opening course:", error);
      alert("Unable to open course. Please try again later.");
    }
  };

  // Fetch courses when filters change
  useEffect(() => {
    async function fetchCourses() {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          language: selectedLanguage,
          subject: selectedSubject,
        });

        const response = await fetch(`/api/courses?${params}`);
        const data = await response.json();

        if (data.success && data.courses) {
          const courseData = data.courses.map((playlist: YouTubePlaylist) =>
            playlistToCourse(playlist)
          );
          setAllCourses(courseData);
        } else {
          console.warn("API returned no courses, using fallback");
          setAllCourses(fallbackCourses);
        }
      } catch (err) {
        console.error("Error fetching courses:", err);
        setError("Failed to load courses. Using offline content.");
        setAllCourses(fallbackCourses);
      } finally {
        setIsLoading(false);
      }
    }

    fetchCourses();
  }, [selectedLanguage, selectedSubject]);

  // Handle search with debouncing
  useEffect(() => {
    if (!searchQuery || searchQuery.length < 3) return;

    const searchTimer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const result = await searchPlaylists(searchQuery);
        if (result.playlists.length > 0) {
          const courseData = result.playlists.map((playlist) =>
            playlistToCourse(playlist)
          );
          setAllCourses(courseData);
        }
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setIsLoading(false);
      }
    }, 500);

    return () => clearTimeout(searchTimer);
  }, [searchQuery]);

  // Apply search, level, and language filters (subject filtering is done on backend)
  const filteredAndSortedCourses = (() => {
    const filtered = allCourses.filter((course) => {
      // Search filter
      const matchesSearch =
        !searchQuery ||
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.instructor.toLowerCase().includes(searchQuery.toLowerCase());

      // Level filter
      const matchesLevel =
        levelFilter === "all" ||
        course.level.toLowerCase() === levelFilter.toLowerCase();

      // Language filter (additional client-side filtering)
      const matchesLanguage =
        selectedLanguage === "all" || course.language === selectedLanguage;

      return matchesSearch && matchesLevel && matchesLanguage;
    });

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "rating":
          return b.rating - a.rating;
        case "newest":
          return 0; // No date data available
        case "price":
          return a.price.localeCompare(b.price);
        case "popular":
        default:
          return b.students - a.students;
      }
    });

    return filtered;
  })();

  // Get current subject for display
  const currentSubject =
    subjects.find((s) => s.id === selectedSubject) || subjects[0];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-brand-1 to-brand-2 rounded-lg p-6">
        <h1 className="text-3xl font-bold mb-2 text-neutral-700">
          Explore Courses
        </h1>
        <p className="text-cyan-500">
          Discover knowledge in your native language with AI-powered learning
        </p>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-lg border p-6">
        {/* Search and Main Filters */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search courses, topics, or instructors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="flex gap-4">
            <Select
              value={selectedLanguage}
              onValueChange={setSelectedLanguage}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Languages</SelectItem>
                <SelectItem value="english">English</SelectItem>
                <SelectItem value="hindi">Hindi</SelectItem>
                <SelectItem value="kannada">Kannada</SelectItem>
                <SelectItem value="tamil">Tamil</SelectItem>
              </SelectContent>
            </Select>

            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popular">Most Popular</SelectItem>
                <SelectItem value="rating">Highest Rated</SelectItem>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="price">Price: Low to High</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Subject Buttons */}
        <div className="flex flex-wrap gap-2">
          {subjects.map((subject) => (
            <Button
              key={subject.id}
              variant={selectedSubject === subject.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedSubject(subject.id)}
              className={
                selectedSubject === subject.id
                  ? "bg-brand-1 hover:bg-brand-2"
                  : ""
              }
            >
              {subject.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Results Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">
            {currentSubject.name}
            <span className="text-gray-500 ml-2">
              ({filteredAndSortedCourses.length} courses)
            </span>
          </h2>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 text-blue-600 animate-spin mb-4" />
            <p className="text-lg font-medium text-gray-700">
              Loading courses...
            </p>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <Alert className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Notice</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Course Grid */}
        {!isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSortedCourses.map((course) => (
              <CourseCard
                key={course.id}
                {...course}
                onClick={() => handleCourseOpen(course)}
              />
            ))}
          </div>
        )}

        {/* No Results */}
        {!isLoading && filteredAndSortedCourses.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No courses found
            </h3>
            <p className="text-gray-600">
              Try adjusting your search or filter criteria
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
