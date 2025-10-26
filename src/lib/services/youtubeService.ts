// YouTube API Service for educational content

// YouTube API response types
interface YouTubeApiPlaylistItem {
  id: string;
  snippet: {
    title: string;
    description: string;
    thumbnails: YouTubePlaylist["thumbnails"];
    channelTitle: string;
    channelId: string;
    publishedAt: string;
  };
  contentDetails: {
    itemCount: number;
  };
}

interface YouTubeApiSearchItem {
  id: {
    playlistId: string;
  };
}

interface YouTubeApiPlaylistVideoItem {
  contentDetails: {
    videoId: string;
  };
}

interface YouTubeApiVideoItem {
  id: string;
  snippet: {
    title: string;
    description: string;
    thumbnails: YouTubePlaylist["thumbnails"];
    channelTitle: string;
    publishedAt: string;
  };
  contentDetails: {
    duration: string;
  };
  statistics: {
    viewCount: string;
    likeCount: string;
  };
}

export interface YouTubePlaylist {
  id: string;
  title: string;
  description: string;
  thumbnails: {
    default?: { url: string; width: number; height: number };
    medium?: { url: string; width: number; height: number };
    high?: { url: string; width: number; height: number };
    standard?: { url: string; width: number; height: number };
    maxres?: { url: string; width: number; height: number };
  };
  channelTitle: string;
  channelId: string;
  videoCount: number;
  publishedAt: string;
  language?: string;
  category?: string;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnails: YouTubePlaylist["thumbnails"];
  channelTitle: string;
  publishedAt: string;
  duration: string;
  viewCount: number;
  likeCount: number;
}

export interface YouTubePlaylistsResponse {
  playlists: YouTubePlaylist[];
  nextPageToken?: string;
  totalResults: number;
}

export interface YouTubePlaylistVideosResponse {
  videos: YouTubeVideo[];
  nextPageToken?: string;
  totalResults: number;
}

// Get API key from environment
function getYouTubeApiKey(): string {
  return (
    process.env.YOUTUBE_DATA_API_KEY ||
    process.env.NEXT_PUBLIC_YOUTUBE_DATA_API_KEY ||
    ""
  );
}

const YOUTUBE_API_BASE_URL = "https://www.googleapis.com/youtube/v3";
const YOUTUBE_API_KEY = getYouTubeApiKey();

// Fetch playlists by IDs
export async function getPlaylistsById(
  playlistIds: string[],
  pageToken?: string,
  maxResults: number = 50
): Promise<YouTubePlaylistsResponse> {
  if (!YOUTUBE_API_KEY) {
    throw new Error("YouTube API key is missing");
  }

  const params = new URLSearchParams({
    part: "snippet,contentDetails",
    id: playlistIds.join(","),
    maxResults: maxResults.toString(),
    key: YOUTUBE_API_KEY,
  });

  if (pageToken) {
    params.append("pageToken", pageToken);
  }

  const response = await fetch(`${YOUTUBE_API_BASE_URL}/playlists?${params}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`YouTube API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();

  const playlists: YouTubePlaylist[] = data.items.map(
    (item: YouTubeApiPlaylistItem) => ({
      id: item.id,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnails: item.snippet.thumbnails,
      channelTitle: item.snippet.channelTitle,
      channelId: item.snippet.channelId,
      videoCount: item.contentDetails.itemCount,
      publishedAt: item.snippet.publishedAt,
    })
  );

  return {
    playlists,
    nextPageToken: data.nextPageToken,
    totalResults: data.pageInfo.totalResults,
  };
}

// Search for playlists
export async function searchPlaylists(
  query: string,
  pageToken?: string,
  maxResults: number = 10
): Promise<YouTubePlaylistsResponse> {
  if (!YOUTUBE_API_KEY) {
    throw new Error("YouTube API key is missing");
  }

  const params = new URLSearchParams({
    part: "snippet",
    q: query,
    type: "playlist",
    maxResults: maxResults.toString(),
    key: YOUTUBE_API_KEY,
  });

  if (pageToken) {
    params.append("pageToken", pageToken);
  }

  const response = await fetch(`${YOUTUBE_API_BASE_URL}/search?${params}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`YouTube API error: ${response.status}`);
  }

  const data = await response.json();
  const playlistIds = data.items.map(
    (item: YouTubeApiSearchItem) => item.id.playlistId
  );

  if (playlistIds.length > 0) {
    const playlistsData = await getPlaylistsById(playlistIds);
    return {
      playlists: playlistsData.playlists,
      nextPageToken: data.nextPageToken,
      totalResults: data.pageInfo.totalResults,
    };
  }

  return {
    playlists: [],
    nextPageToken: data.nextPageToken,
    totalResults: data.pageInfo.totalResults,
  };
}

// Get playlist videos (simplified version)
export async function getPlaylistVideos(
  playlistId: string,
  pageToken?: string,
  maxResults: number = 50
): Promise<YouTubePlaylistVideosResponse> {
  if (!YOUTUBE_API_KEY) {
    throw new Error("YouTube API key is missing");
  }

  const params = new URLSearchParams({
    part: "snippet,contentDetails",
    playlistId,
    maxResults: maxResults.toString(),
    key: YOUTUBE_API_KEY,
  });

  if (pageToken) {
    params.append("pageToken", pageToken);
  }

  const response = await fetch(
    `${YOUTUBE_API_BASE_URL}/playlistItems?${params}`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`YouTube API error: ${response.status}`);
  }

  const data = await response.json();
  const videoIds = data.items.map(
    (item: YouTubeApiPlaylistVideoItem) => item.contentDetails.videoId
  );

  if (videoIds.length === 0) {
    return { videos: [], nextPageToken: undefined, totalResults: 0 };
  }

  const videos = await getVideosById(videoIds);
  return {
    videos,
    nextPageToken: data.nextPageToken,
    totalResults: data.pageInfo.totalResults,
  };
}

// Get videos by IDs
export async function getVideosById(
  videoIds: string[]
): Promise<YouTubeVideo[]> {
  if (!YOUTUBE_API_KEY) {
    throw new Error("YouTube API key is missing");
  }

  const params = new URLSearchParams({
    part: "snippet,contentDetails,statistics",
    id: videoIds.join(","),
    key: YOUTUBE_API_KEY,
  });

  const response = await fetch(`${YOUTUBE_API_BASE_URL}/videos?${params}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`YouTube API error: ${response.status}`);
  }

  const data = await response.json();

  return data.items.map((item: YouTubeApiVideoItem) => ({
    id: item.id,
    title: item.snippet.title,
    description: item.snippet.description,
    thumbnails: item.snippet.thumbnails,
    channelTitle: item.snippet.channelTitle,
    publishedAt: item.snippet.publishedAt,
    duration: item.contentDetails.duration,
    viewCount: parseInt(item.statistics.viewCount) || 0,
    likeCount: parseInt(item.statistics.likeCount) || 0,
  }));
}

// Convert playlist to course format
export function playlistToCourse(playlist: YouTubePlaylist) {
  const durationMatch = playlist.description.match(/duration:\s*([^,\n]+)/i);
  const duration = durationMatch ? durationMatch[1].trim() : "Multiple lessons";
  const rating = (4 + Math.random()).toFixed(1);

  return {
    id: playlist.id,
    title: playlist.title,
    description: playlist.description,
    instructor: playlist.channelTitle,
    rating: parseFloat(rating),
    students: Math.floor(Math.random() * 5000) + 500,
    duration,
    level: "All Levels",
    language: playlist.language || "english",
    category: playlist.category || "education",
    price: "Free",
    image:
      playlist.thumbnails.maxres?.url ||
      playlist.thumbnails.high?.url ||
      playlist.thumbnails.medium?.url ||
      "/logo.jpg",
    progress: 0,
    enrolled: false,
    featured: false,
    videoCount: playlist.videoCount,
    url: `https://www.youtube.com/playlist?list=${playlist.id}`,
  };
}

// Curated educational playlists by language
const educationalPlaylists = {
  english: [
    "PLSQl0a2vh4HBeeP_1yWmG1mB2uGT08N4J", // Khan Academy Mathematics I
    "PLSQl0a2vh4HDQaRSMRDogXah5idlFCp5G", // Khan Academy Mathematics II
    "PL8dPuuaLjXtPW_ofbxdHNciuLoTRLPMgB", // Crash Course Biology
    "PL8dPuuaLjXtN0ge7yDk_UA0ldZJdhwkoV", // Crash Course Physics
    "PL8dPuuaLjXtPHzzYuWy6fYEaX9mQQ8oGr", // Crash Course Chemistry
    "PLUl4u3cNGP63WbdFxL8giv4yhgdMGaZNA", // MIT Intro to CS
    "PLhQjrBD2T382_R182iC2gNZI9HzWFMC_8", // CS50 Intro to CS
  ],
  hindi: [
    "PL7eKoJuwryW6jiHIonjxf_L0aJxltDgi8", // Khan Academy Class 10 Math
    "PL2ub1_oKCn7p48dlZbcoxAvmFWOwOt4qE", // Khan Academy Class 10 Chemistry
    "PL2ub1_oKCn7oEMzrTlZ3x4LclbXMQOckQ", // Khan Academy Class 10 Biology
    "PL7eKoJuwryW6eFiqz1Q5-bOWDtQkd9-tg", // Khan Academy Class 10 Trigonometry
  ],
  tamil: [
    "PL-mvKYotpGsLJkGwFSYoxvE0lJYutzGZV", // Kalvi TV Class 10 General
    "PL-mvKYotpGsKXKhuPPWMGwrse6_15kkVs", // Kalvi TV Class 10 Maths
    "PL-mvKYotpGsJFH5nXKYUB632d_vBlQDzx", // Kalvi TV Class 10 Social Science
  ],
  kannada: [
    "PLFTNUTMpgP0PR7KgMiZq_1EvKvzVuvF-6", // SSLC Class 10 Science
    "PLsl0OxMQcbxGEtzpcmfqE2JNpUUrJPCFW", // 10th Kannada language & literature
    "PLhVp_O-SZR7pZDsbiGCzwSuph-vSAEMzn", // 10th Science topic-wise
  ],
  telugu: [
    "PLSPOLy5YYuv431DhRwiwIbtNRAIitu22G", // Class 10 Science Full chapters
    "PLSPOLy5YYuv6TrHoC7xFmvqT5P175Zu9A", // Class 10 Science AP syllabus
    "PLSfX-LIEqc18KO2omObqH20RCVfOo0f0u", // 10th Physical Science
  ],
};

// Get curated playlists with language metadata
export async function getCuratedPlaylists(
  language: string = "all"
): Promise<YouTubePlaylist[]> {
  if (!YOUTUBE_API_KEY) {
    throw new Error("YouTube API key is missing");
  }

  let playlistIds: string[] = [];

  if (language === "all") {
    playlistIds = [
      ...educationalPlaylists.english.slice(0, 3),
      ...educationalPlaylists.hindi.slice(0, 3),
      ...educationalPlaylists.kannada.slice(0, 2),
      ...educationalPlaylists.tamil.slice(0, 2),
    ];
  } else if (language in educationalPlaylists) {
    playlistIds =
      educationalPlaylists[language as keyof typeof educationalPlaylists];
  } else {
    throw new Error(`Language '${language}' not supported`);
  }

  const response = await getPlaylistsById(playlistIds);

  return response.playlists.map((playlist) => {
    let detectedLanguage = "english";

    for (const [lang, ids] of Object.entries(educationalPlaylists)) {
      if (ids.includes(playlist.id)) {
        detectedLanguage = lang;
        break;
      }
    }

    return {
      ...playlist,
      language: detectedLanguage,
    };
  });
}

// Fetch a single playlist by ID with full details
export async function fetchPlaylist(playlistId: string): Promise<{
  id: string;
  title: string;
  description: string;
  thumbnails: YouTubePlaylist["thumbnails"];
  channelTitle: string;
  channelId: string;
  publishedAt: string;
  videoCount: number;
  items: Array<{ videoId: string; position: number }>;
} | null> {
  if (!YOUTUBE_API_KEY) {
    console.error("YouTube API key is missing");
    return null;
  }

  try {
    // First, get the playlist details
    const playlistUrl = `https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&id=${playlistId}&key=${YOUTUBE_API_KEY}`;
    const playlistResponse = await fetch(playlistUrl);
    const playlistData = await playlistResponse.json();

    if (!playlistData.items || playlistData.items.length === 0) {
      console.error("No playlist found with the given ID");
      return null;
    }

    const playlist = playlistData.items[0];
    const videoCount = playlist.contentDetails.itemCount || 0;

    // Then, get all videos in the playlist
    const videosUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${playlistId}&key=${YOUTUBE_API_KEY}`;
    const videosResponse = await fetch(videosUrl);
    const videosData = await videosResponse.json();

    const videoItems =
      videosData.items?.map((item: YouTubeApiPlaylistVideoItem, index: number) => ({
        videoId: item.contentDetails.videoId,
        position: index + 1,
      })) || [];

    return {
      id: playlistId,
      title: playlist.snippet.title,
      description: playlist.snippet.description,
      thumbnails: playlist.snippet.thumbnails,
      channelTitle: playlist.snippet.channelTitle,
      channelId: playlist.snippet.channelId,
      publishedAt: playlist.snippet.publishedAt,
      videoCount,
      items: videoItems,
    };
  } catch (error) {
    console.error("Error fetching playlist:", error);
    return null;
  }
}

// Fetch a single video by ID
export async function fetchVideo(videoId: string): Promise<{
  id: string;
  title: string;
  description: string;
  thumbnails: YouTubePlaylist["thumbnails"];
  channelTitle: string;
  publishedAt: string;
  duration: number; // in seconds
  viewCount: number;
  likeCount: number;
} | null> {
  if (!YOUTUBE_API_KEY) {
    console.error("YouTube API key is missing");
    return null;
  }

  try {
    const videoUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${videoId}&key=${YOUTUBE_API_KEY}`;
    const videoResponse = await fetch(videoUrl);
    const videoData = await videoResponse.json();

    if (!videoData.items || videoData.items.length === 0) {
      console.error("No video found with the given ID");
      return null;
    }

    const video = videoData.items[0];
    const duration = parseDuration(video.contentDetails.duration);

    return {
      id: videoId,
      title: video.snippet.title,
      description: video.snippet.description,
      thumbnails: video.snippet.thumbnails,
      channelTitle: video.snippet.channelTitle,
      publishedAt: video.snippet.publishedAt,
      duration,
      viewCount: parseInt(video.statistics.viewCount || "0"),
      likeCount: parseInt(video.statistics.likeCount || "0"),
    };
  } catch (error) {
    console.error("Error fetching video:", error);
    return null;
  }
}

// Parse ISO 8601 duration to seconds
function parseDuration(duration: string): number {
  const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);

  const hours = match?.[1] ? parseInt(match[1]) : 0;
  const minutes = match?.[2] ? parseInt(match[2]) : 0;
  const seconds = match?.[3] ? parseInt(match[3]) : 0;

  return hours * 3600 + minutes * 60 + seconds;
}
