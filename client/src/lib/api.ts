import { apiRequest, API_BASE } from "./queryClient";
import type { 
  NoteWithUploader, 
  NoteWithDetails, 
  CommentWithUser, 
  UserProfile,
  InsertComment 
} from "@shared/schema";

const BASE = API_BASE;

// Platform statistics functions
export async function getPlatformStats(): Promise<{
  notesShared: number;
  activeStudents: number;
  subjects: number;
  universities: number;
}> {
  const response = await fetch(`${BASE}/api/platform/stats`);
  if (!response.ok) {
    throw new Error('Failed to fetch platform statistics');
  }
  return response.json();
}

export async function uploadNote(formData: FormData) {
  console.log('Uploading note with formData:', Object.fromEntries(formData.entries()));
  const response = await apiRequest("POST", "/api/notes", formData);
  const data = await response.json();
  console.log('Upload response:', data);
  if (!data.cloudinaryUrl) {
    console.error('No Cloudinary URL in response:', data);
    throw new Error('File upload failed: No URL returned');
  }
  return data;
}

export async function viewNote(id: string) {
  const response = await fetch(`${BASE}/api/notes/${id}/details`);
  if (!response.ok) throw new Error('Failed to fetch note details');
  const note = await response.json();

  // Use the view endpoint for better file handling
  window.open(`${BASE}/api/notes/${id}/view`, '_blank', 'noopener,noreferrer');
}

export async function downloadNote(id: string) {
  // Always use the download endpoint for explicit downloads
  window.location.href = `${BASE}/api/notes/${id}/download`;
}

export async function getNotes(params?: { subject?: string; search?: string }): Promise<{
  notes: NoteWithUploader[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const searchParams = new URLSearchParams();
  if (params?.subject) searchParams.append('subject', params.subject);
  if (params?.search) searchParams.append('search', params.search);
  
  const response = await fetch(`${BASE}/api/notes?${searchParams.toString()}`);
  if (!response.ok) throw new Error('Failed to fetch notes');
  return response.json();
}

export async function getFeaturedNotes(): Promise<NoteWithUploader[]> {
  const response = await fetch(`${BASE}/api/notes/featured`);
  if (!response.ok) throw new Error('Failed to fetch featured notes');
  return response.json();
}

export async function getRecentNotes(): Promise<NoteWithUploader[]> {
  const response = await fetch(`${BASE}/api/notes/recent`);
  if (!response.ok) throw new Error('Failed to fetch recent notes');
  return response.json();
}

// Note details with user context (bookmarks, ratings, etc.)
export async function getNoteDetails(id: string): Promise<NoteWithDetails> {
  const response = await fetch(`${BASE}/api/notes/${id}/details`);
  if (!response.ok) throw new Error('Failed to fetch note details');
  return response.json();
}

// Comments
export async function getNoteComments(noteId: string): Promise<CommentWithUser[]> {
  const response = await fetch(`${BASE}/api/notes/${noteId}/comments`);
  if (!response.ok) throw new Error('Failed to fetch comments');
  return response.json();
}

export async function createComment(data: { noteId: string; content: string; parentId?: string }) {
  const response = await apiRequest("POST", "/api/comments", data);
  return response.json();
}

// User profile and data

export async function updateUserProfile(data: Partial<UserProfile>) {
  const response = await apiRequest("PUT", "/api/user/profile", data);
  if (!response.ok) throw new Error("Failed to update user profile");
  return response.json();
}
export async function getUserProfile(): Promise<UserProfile> {
  const response = await fetch(`${BASE}/api/user/profile`);
  if (!response.ok) throw new Error('Failed to fetch user profile');
  return response.json();
}

export async function getUserNotes(): Promise<NoteWithUploader[]> {
  const response = await fetch(`${BASE}/api/user/notes`);
  if (!response.ok) throw new Error('Failed to fetch user notes');
  return response.json();
}

export async function getUserBookmarks(): Promise<NoteWithUploader[]> {
  const response = await fetch(`${BASE}/api/user/bookmarks`);
  if (!response.ok) throw new Error('Failed to fetch user bookmarks');
  return response.json();
}

export async function getUserStats(): Promise<{
  totalViews: number;
  avgRating: number;
  thisMonthUploads: number;
  thisMonthDownloads: number;
}> {
  const response = await fetch(`${BASE}/api/user/stats`);
  if (!response.ok) throw new Error('Failed to fetch user stats');
  return response.json();
}

// Bookmarks
export async function createBookmark(noteId: string) {
  const response = await apiRequest("POST", "/api/bookmarks", { noteId });
  return response.json();
}

export async function removeBookmark(noteId: string) {
  const response = await apiRequest("DELETE", `/api/bookmarks/${noteId}`);
  return response.json();
}

// Enhanced search with advanced filtering
export async function searchNotes(params: {
  search?: string;
  subject?: string;
  fileType?: string;
  professor?: string;
  course?: string;
  semester?: string;
  minRating?: number;
  sortBy?: string;
  tags?: string;
  page?: number;
  limit?: number;
}): Promise<{
  notes: NoteWithUploader[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, value.toString());
    }
  });
  
  const response = await fetch(`${BASE}/api/notes?${searchParams.toString()}`);
  if (!response.ok) throw new Error('Failed to search notes');
  return response.json();
}

// Search suggestions
export async function getSearchSuggestions(query: string): Promise<string[]> {
  if (query.length < 2) return [];
  
  const response = await fetch(`${BASE}/api/search/suggestions?query=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error('Failed to fetch suggestions');
  return response.json();
}

// Trending notes
export async function getTrendingNotes(): Promise<NoteWithUploader[]> {
  const response = await fetch(`${BASE}/api/notes/trending`);
  if (!response.ok) throw new Error('Failed to fetch trending notes');
  return response.json();
}

// Delete a note
export async function deleteNote(id: string) {
  const response = await apiRequest("DELETE", `/api/notes/${id}`);
  if (!response.ok) throw new Error('Failed to delete note');
  return response.json();
}

// Personalized recommendations
export async function getPersonalizedRecommendations(): Promise<NoteWithUploader[]> {
  const response = await fetch(`${BASE}/api/notes/recommendations`);
  if (!response.ok) throw new Error('Failed to fetch recommendations');
  return response.json();
}

// Related notes for a specific note
export async function getRelatedNotes(noteId: string): Promise<NoteWithUploader[]> {
  const response = await fetch(`${BASE}/api/notes/${noteId}/related`);
  if (!response.ok) throw new Error('Failed to fetch related notes');
  return response.json();
}
