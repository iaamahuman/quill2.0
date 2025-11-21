import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Upload, Search, LayoutGrid, List, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/header";
import { Link } from "wouter";
import { NoteCard } from "@/components/note-card";
import { UploadModal } from "@/components/upload-modal";
import { getRecentNotes, getNotes, getPlatformStats } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [location] = useLocation();
  const searchQuery = new URLSearchParams((location || '').split('?')[1] || '').get('search') || '';
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<'date' | 'likes' | 'downloads' | 'views' | 'rating'>('date');


  const { data: recentNotes = [], isLoading: isLoadingRecent } = useQuery({
    queryKey: ["/api/notes/recent"],
    queryFn: getRecentNotes,
  });

  const { data: allNotesResponse, isLoading: isLoadingAll } = useQuery({
    queryKey: ["/api/notes", { subject: selectedSubject !== "All" ? selectedSubject : undefined, search: searchQuery || undefined, sortBy }],
    queryFn: () => getNotes({
      subject: selectedSubject !== "All" ? selectedSubject : undefined,
      search: searchQuery || undefined,
      sortBy,
    }),
  });

  const { data: platformStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ["/api/platform/stats"],
    queryFn: getPlatformStats,
  });

  const allNotes = allNotesResponse?.notes || [];

  const subjects = [
    "All",
    "Mathematics",
    "Computer Science",
    "Physics",
    "Chemistry",
    "Biology",
    "Literature",
  ];

  const handleSubjectFilter = (subject: string) => {
    setSelectedSubject(subject);
  };

  // Header will update the URL; Home reads the search query from the location query param.
  const handleSearchChange = (_query: string) => {
    // no-op: Home reads search from URL
  };

  const NoteSkeleton = () => (
    <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
      <div className="flex items-start justify-between mb-4">
        <Skeleton className="w-16 h-6" />
        <Skeleton className="w-12 h-6" />
      </div>
      <Skeleton className="w-full h-32 mb-4" />
      <Skeleton className="w-3/4 h-6 mb-2" />
      <Skeleton className="w-full h-4 mb-3" />
      <div className="flex items-center justify-between mb-4">
        <Skeleton className="w-20 h-4" />
        <Skeleton className="w-16 h-4" />
      </div>
      <div className="flex items-center space-x-3 mb-4">
        <Skeleton className="w-6 h-6 rounded-full" />
        <Skeleton className="w-20 h-4" />
        <Skeleton className="w-24 h-4" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="flex-1 h-10" />
        <Skeleton className="w-10 h-10" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header 
        onSearchChange={handleSearchChange}
        onUploadClick={() => setIsUploadModalOpen(true)}
      />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary to-purple-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                Share Knowledge,<br />Ace Your Studies
              </h1>
              <p className="text-xl text-purple-100 mb-6">
                Upload your notes and access thousands of study materials shared by students worldwide.
              </p>
            </div>
            <div className="hidden md:block">
              <img
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600"
                alt="Students studying together"
                className="rounded-xl shadow-2xl w-full"
              />
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12 pt-8 border-t border-purple-400">
            <div className="text-center" data-testid="stat-notes">
              {isLoadingStats ? (
                <Skeleton className="h-9 w-16 mx-auto mb-2 bg-purple-200" />
              ) : (
                <div className="text-3xl font-bold">{(platformStats?.notesShared ?? 0).toLocaleString()}</div>
              )}
              <div className="text-purple-200">Notes Shared</div>
            </div>
            <div className="text-center" data-testid="stat-users">
              {isLoadingStats ? (
                <Skeleton className="h-9 w-16 mx-auto mb-2 bg-purple-200" />
              ) : (
                <div className="text-3xl font-bold">{(platformStats?.activeStudents ?? 0).toLocaleString()}</div>
              )}
              <div className="text-purple-200">Active Students</div>
            </div>
            <div className="text-center" data-testid="stat-subjects">
              {isLoadingStats ? (
                <Skeleton className="h-9 w-16 mx-auto mb-2 bg-purple-200" />
              ) : (
                <div className="text-3xl font-bold">{(platformStats?.subjects ?? 0).toLocaleString()}</div>
              )}
              <div className="text-purple-200">Subjects</div>
            </div>
            <div className="text-center" data-testid="stat-universities">
              {isLoadingStats ? (
                <Skeleton className="h-9 w-16 mx-auto mb-2 bg-purple-200" />
              ) : (
                <div className="text-3xl font-bold">{(platformStats?.universities ?? 0).toLocaleString()}</div>
              )}
              <div className="text-purple-200">Universities</div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Section */}
      <section className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Subject Filters */}
            <div className="flex flex-wrap gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 mr-2">Filter by subject:</span>
              {subjects.map((subject) => (
                <Button
                  key={subject}
                  onClick={() => handleSubjectFilter(subject)}
                  variant={selectedSubject === subject ? "default" : "outline"}
                  size="sm"
                  className="rounded-full"
                  data-testid={`filter-${subject.toLowerCase().replace(' ', '-')}`}
                >
                  {subject}
                </Button>
              ))}
            </div>

            {/* View and Sort Controls */}
            <div className="flex items-center gap-4">
              <div className="flex bg-gray-100 rounded-lg p-1">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  data-testid="view-grid"
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  data-testid="view-list"
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-600">Sort:</label>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="rounded-md border border-gray-200 p-1 text-sm">
                  <option value="date">Newest</option>
                  <option value="likes">Most liked</option>
                  <option value="downloads">Most downloads</option>
                  <option value="views">Most views</option>
                  <option value="rating">Top rated</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Featured Notes removed */}

        {/* Subjects: show grouped recent uploads when 'All', otherwise show filtered notes for selected subject */}
        <section className="mb-12">
          {selectedSubject === 'All' ? (
            // Show per-subject recent uploads (hide empty subjects)
            subjects.map((subject) => {
              const subjectNotes = recentNotes.filter(n => n.subject === subject);
              const sortedSubjectNotes = subjectNotes.slice().sort((a, b) => {
                switch (sortBy) {
                  case 'likes':
                    return (b.likesCount || 0) - (a.likesCount || 0);
                  case 'downloads':
                    return (b.downloads || 0) - (a.downloads || 0);
                  case 'views':
                    return (b.views || 0) - (a.views || 0);
                  case 'rating':
                    return (b.rating || 0) - (a.rating || 0);
                  case 'date':
                  default:
                    return (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                }
              });
              if (subjectNotes.length === 0) return null;
              return (
                <div key={subject} className="mb-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                      {subject} Notes
                    </h2>
                    <div className="text-sm text-gray-500" data-testid={`results-count-${subject}`}>
                      {subjectNotes.length} results
                    </div>
                  </div>

                    {isLoadingRecent ? (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="bg-white rounded-lg shadow p-4 border border-gray-100">
                          <Skeleton className="w-full h-20" />
                        </div>
                      ))}
                    </div>
                    ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid={`subject-notes-grid-${subject.toLowerCase().replace(/\s+/g,'-')}`}>
                      {sortedSubjectNotes.map((note) => (
                        <NoteCard key={note.id} note={note} variant="compact" />
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            // Show filtered notes for the selected subject using getNotes result
            <div className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {selectedSubject} Notes
                </h2>
                <div className="text-sm text-gray-500" data-testid="results-count-filtered">
                  {allNotes.length} results
                </div>
              </div>

              {isLoadingAll ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="bg-white rounded-lg shadow p-4 border border-gray-100">
                      <Skeleton className="w-full h-20" />
                    </div>
                  ))}
                </div>
              ) : allNotes.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-gray-500">No notes found for {selectedSubject}.</p>
                </div>
              ) : (
                <div className={`grid gap-4 ${viewMode === 'grid' 
                  ? 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
                  : 'grid-cols-1'
                }`} data-testid="filtered-notes-grid">
                  {allNotes.map((note) => (
                    <NoteCard key={note.id} note={note} variant="compact" />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* All Notes Section (only show for search queries) */}
        {searchQuery && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="search-results-title">
                {searchQuery ? `Search results for "${searchQuery}"` : `${selectedSubject} Notes`}
              </h2>
              <div className="text-sm text-gray-500" data-testid="results-count">
                {allNotes.length} results
              </div>
            </div>

            {isLoadingAll ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-lg shadow p-4 border border-gray-100">
                    <Skeleton className="w-full h-32" />
                  </div>
                ))}
              </div>
            ) : allNotes.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500" data-testid="no-search-results">
                  No notes found matching your criteria.
                </p>
              </div>
            ) : (
              <div 
                className={`grid gap-4 ${viewMode === 'grid' 
                  ? 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
                  : 'grid-cols-1'
                }`}
                data-testid="search-results-grid"
              >
                {allNotes.map((note) => (
                  <NoteCard key={note.id} note={note} variant="compact" />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 dark:bg-gray-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            {/* Brand */}
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="text-primary text-2xl">✒️</div>
                <span className="text-2xl font-bold">Quill</span>
              </div>
              <p className="text-gray-400 mb-4">
                Empowering students worldwide through collaborative note sharing and knowledge exchange.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Upload Notes</a></li>
                <li><a href="#" className="hover:text-white">My Library</a></li>
                <li><a href="#" className="hover:text-white">Popular Subjects</a></li>
              </ul>
            </div>

            {/* Support */}
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><a href="#" className="hover:text-white">Community Guidelines</a></li>
                <li><a href="#" className="hover:text-white">Contact Us</a></li>
                <li><a href="#" className="hover:text-white">Report Content</a></li>
              </ul>
            </div>

            {/* Academic Resources */}
            <div>
              <h4 className="font-semibold mb-4">Academic Resources</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Study Tips</a></li>
                <li><a href="#" className="hover:text-white">Citation Guide</a></li>
                <li><a href="#" className="hover:text-white">University Partners</a></li>
                <li><a href="#" className="hover:text-white">Academic Integrity</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Quill. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />
    </div>
  );
}
