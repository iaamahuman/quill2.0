import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { Search, Bell, Upload, User, LogOut, Menu, X, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
// Advanced search removed per design
import { NotificationCenter } from "@/components/notification-center";
import { ThemeToggle } from "@/components/theme-toggle";
import { MicTranscriber } from "@/components/transcription/mic-transcriber";
import { useAuth } from "@/contexts/auth-context";

interface HeaderProps {
  onSearchChange: (query: string) => void;
  onUploadClick: () => void;
}

export function Header({ onSearchChange, onUploadClick }: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [location, setLocation] = useLocation();
  const debounceRef = useRef<number | null>(null);
  const { user, logout, isAuthenticated } = useAuth();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    onSearchChange(value);
    // debounce navigation to avoid spamming route changes while typing
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      try {
        setLocation(value ? `/?search=${encodeURIComponent(value)}` : `/`);
      } catch (err) {
        // ignore
      }
    }, 300);
  };

  // submit search immediately on Enter
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      try {
        setLocation(searchQuery ? `/?search=${encodeURIComponent(searchQuery)}` : `/`);
      } catch (err) {}
    }
  };

  // keep input synced with the URL (so back/forward and direct links work)
  useEffect(() => {
    try {
      const params = new URLSearchParams((location || '').split('?')[1] || '');
      const q = params.get('search') || '';
      setSearchQuery(q);
    } catch (err) {
      // ignore
    }
  }, [location]);

  return (
    <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Navigation */}
          <div className="flex items-center space-x-8">
            <div className="flex items-center space-x-3">
              <div className="bg-primary text-primary-foreground p-2 rounded-lg">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                </svg>
              </div>
              <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent" data-testid="logo-link">
                Quill
              </Link>
            </div>
            <nav className="hidden md:flex space-x-6">
              <Link href="/upload" className="text-gray-600 dark:text-gray-300 hover:text-primary transition-colors" data-testid="nav-upload">
                Upload
              </Link>
              <Link href="/dashboard" className="text-gray-600 dark:text-gray-300 hover:text-primary transition-colors" data-testid="nav-dashboard">
                Dashboard
              </Link>
              <Link href="/transcription" className="text-gray-600 dark:text-gray-300 hover:text-primary transition-colors" data-testid="nav-transcription">
                Transcribe
              </Link>
            </nav>
          </div>

          {/* Search Bar - Hidden on mobile */}
          <div className="hidden lg:flex flex-1 max-w-lg mx-8">
            <div className="flex gap-2 w-full">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search notes by title, subject, or content..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onKeyDown={handleKeyDown}
                  className="w-full pl-10"
                  data-testid="search-input"
                />
              </div>
              {/* Advanced search removed */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Live transcription" data-testid="mic-transcriber-button">
                    <Mic className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <MicTranscriber />
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* User Profile / Auth */}
          <div className="flex items-center space-x-2">
            {/* Theme Toggle */}
            <ThemeToggle />
            
            {/* Mobile Search Button */}
            <Button variant="outline" size="icon" className="lg:hidden" data-testid="mobile-search-button">
              <Search className="h-4 w-4" />
            </Button>

            {isAuthenticated ? (
              <>
                <div className="hidden sm:block">
                  <NotificationCenter />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 p-1 rounded-md transition-colors">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 hidden lg:block" data-testid="user-name">
                        {user?.username || 'User'}
                      </span>
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="w-full">
                        Profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard" className="w-full">
                        Dashboard
                      </Link>
                    </DropdownMenuItem>
                    {/* Bookmarks removed */}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/settings" className="w-full">
                        Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={logout}
                      className="text-red-600 focus:text-red-600"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Button variant="ghost" asChild className="hidden sm:flex">
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/signup">Sign up</Link>
                </Button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              data-testid="mobile-menu-button"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 dark:border-gray-700">
            <div className="px-4 py-6 space-y-4">
              {/* Mobile Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search notes..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onKeyDown={handleKeyDown}
                  className="w-full pl-10"
                  data-testid="mobile-search-input"
                />
              </div>

              {/* Mobile Navigation */}
              <nav className="space-y-2">
                {isAuthenticated ? (
                  <>
                    <Link 
                      href="/upload" 
                      className="block px-3 py-2 text-gray-600 dark:text-gray-300 hover:text-primary hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md transition-colors" 
                      data-testid="mobile-nav-upload"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Upload Notes
                    </Link>
                    <Link 
                      href="/dashboard" 
                      className="block px-3 py-2 text-gray-600 dark:text-gray-300 hover:text-primary hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md transition-colors" 
                      data-testid="mobile-nav-dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Dashboard
                    </Link>
                    {/* Bookmarks removed from mobile nav */}
                    <Link 
                      href="/profile" 
                      className="block px-3 py-2 text-gray-600 dark:text-gray-300 hover:text-primary hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md transition-colors" 
                      data-testid="mobile-nav-profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Profile
                    </Link>
                    <Link 
                      href="/settings" 
                      className="block px-3 py-2 text-gray-600 dark:text-gray-300 hover:text-primary hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md transition-colors" 
                      data-testid="mobile-nav-settings"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Settings
                    </Link>
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start px-3 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                      onClick={() => {
                        logout();
                        setIsMobileMenuOpen(false);
                      }}
                      data-testid="mobile-nav-logout"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign out
                    </Button>
                  </>
                ) : (
                  <div className="space-y-2 pt-2">
                    <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>
                      <Button variant="ghost" className="w-full justify-start" data-testid="mobile-nav-login">
                        Sign in
                      </Button>
                    </Link>
                    <Link href="/signup" onClick={() => setIsMobileMenuOpen(false)}>
                      <Button className="w-full" data-testid="mobile-nav-signup">
                        Sign up
                      </Button>
                    </Link>
                  </div>
                )}
              </nav>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
