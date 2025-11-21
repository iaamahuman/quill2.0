import { FileText, FileImage, Eye, Share2, MoreVertical, ThumbsUp } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useQueryClient } from '@tanstack/react-query';
import { deleteNote } from '@/lib/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/rating-stars";
import type { NoteWithUploader } from "@shared/schema";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface NoteCardProps {
  note: NoteWithUploader;
  variant?: "featured" | "compact";
  showBookmark?: boolean;
  isBookmarked?: boolean;
  onBookmarkToggle?: (noteId: string) => void;
}

export function NoteCard({ 
  note, 
  variant = "featured", 
  showBookmark = true,
  isBookmarked = false,
  onBookmarkToggle 
}: NoteCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const [likesCount, setLikesCount] = useState<number>(note.likesCount || 0);
  const [isLiked, setIsLiked] = useState<boolean>(!!note.isLiked);
  const queryClient = useQueryClient();

  const handleViewFile = async () => {
    console.log('View file clicked', { 
      noteId: note.id,
      title: note.title,
      fileType: note.fileType,
      cloudinaryUrl: note.cloudinaryUrl 
    });
    
    if (!note.id) {
      console.error('No note ID available', { note });
      toast({
        title: "Error",
        description: "File not available",
        variant: "destructive"
      });
      return;
    }

    try {
      // First, verify the file URL
      const response = await fetch(`/api/notes/${note.id}/details`);
      if (!response.ok) {
        throw new Error('Failed to fetch note details');
      }
      
      const details = await response.json();
      console.log('Note details:', {
        id: details.id,
        cloudinaryUrl: details.cloudinaryUrl,
        fileType: details.fileType
      });

      if (!details.cloudinaryUrl) {
        toast({
          title: "Error",
          description: "File URL not available",
          variant: "destructive"
        });
        return;
      }

      // Try to view the file
      if (details.fileType === 'pdf' || details.fileType === 'image') {
        // Use the view endpoint for PDFs and images
        window.open(`/api/notes/${note.id}/view`, '_blank', 'noopener,noreferrer');
      } else {
        // For other files, use direct Cloudinary URL
        window.open(details.cloudinaryUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      toast({
        title: "Error",
        description: "Failed to open file. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Bookmark UI removed

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: note.title,
        text: note.description || `Check out this note: ${note.title}`,
        url: `${window.location.origin}/notes/${note.id}`,
      });
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/notes/${note.id}`);
      toast({
        title: "Link copied",
        description: "Note link copied to clipboard",
      });
    }
  };

  const getFileIcon = () => {
    switch (note.fileType) {
      case "pdf":
        return <FileText className="text-red-500 text-xl" />;
      case "image":
        return <FileImage className="text-green-500 text-xl" />;
      default:
        return <FileText className="text-blue-500 text-xl" />;
    }
  };

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  };  if (variant === "compact") {
    return (
      <Card 
        className="hover:shadow-lg transition-all duration-200 border border-gray-200 dark:border-gray-700 dark:bg-gray-800" 
        data-testid={`note-card-compact-${note.id}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              {getFileIcon()}
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {note.fileType.toUpperCase()} • {formatFileSize(note.fileSize)}
              </span>
            </div>
            {note.tags && note.tags.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                {note.tags[0]}
              </Badge>
            )}
          </div>
          
          <h4 className="font-medium text-gray-900 dark:text-white mb-2 line-clamp-2" data-testid={`note-title-${note.id}`}>
            {note.title}
          </h4>
          
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-3" data-testid={`note-subject-${note.id}`}>
            {note.subject}
          </p>

          <div className="flex items-center justify-between mb-3">
            <RatingStars rating={note.rating || 0} size="sm" readonly />
            <div className="text-sm text-muted-foreground ml-2">
              <span>{note.downloads} downloads</span>
              <span>•</span>
              <span>{note.views} views</span>
            </div>
          </div>

          <Button 
            variant="outline" 
            size="sm" 
            className="mb-2 w-full" 
            onClick={handleViewFile}
            data-testid={`preview-button-${note.id}`}
          >
            <Eye className="h-4 w-4 mr-2" />
            View File
          </Button>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                {note.uploader.username.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs text-gray-600 dark:text-gray-300" data-testid={`note-uploader-${note.id}`}>
                {note.uploader.username}
              </span>
              <span className="text-xs text-gray-400">•</span>
              <span className="text-xs text-gray-500 dark:text-gray-400" data-testid={`note-date-${note.id}`}>
                {formatDate(note.createdAt)}
              </span>
            </div>
            
            {isHovered && showBookmark && (
              <div className="flex items-center space-x-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      try {
                        if (!user) throw new Error('Authentication required');
                        if (isLiked) {
                          const res = await fetch(`/api/likes/${note.id}`, { method: 'DELETE' });
                          if (!res.ok) throw new Error('Failed to remove like');
                          setLikesCount(c => Math.max(0, c - 1));
                          setIsLiked(false);
                          toast({ title: 'Like removed' });
                        } else {
                          const res = await fetch('/api/likes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ noteId: note.id }) });
                          if (!res.ok) throw new Error('Failed to like');
                          setLikesCount(c => c + 1);
                          setIsLiked(true);
                          toast({ title: 'Liked' });
                        }
                      } catch (err) {
                        toast({ title: 'Error', description: (err as Error).message, variant: 'destructive' });
                      }
                    }}
                    className="h-6 w-6 p-0"
                    data-testid={`like-button-${note.id}`}
                  >
                    <ThumbsUp className={`h-3 w-3 ${isLiked ? 'text-blue-500' : ''}`} />
                  </Button>
                  <div className="text-xs text-gray-500">{likesCount}</div>
                {/* Bookmark removed */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
                      <MoreVertical className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={handleShare}>
                      <Share2 className="h-4 w-4 mr-2" />
                      Share
                    </DropdownMenuItem>
                    {user && user.id === note.uploader.id && (
                      <DropdownMenuItem onClick={async () => {
                        const ok = window.confirm('Delete this note? This action cannot be undone.');
                        if (!ok) return;
                        try {
                          await deleteNote(note.id);
                          toast({ title: 'Note deleted', description: 'The note was removed.' });
                          queryClient.invalidateQueries({ queryKey: ['/api/notes'] });
                          queryClient.invalidateQueries({ queryKey: ['/api/user/notes'] });
                        } catch (err) {
                          toast({ title: 'Delete failed', description: (err as Error).message, variant: 'destructive' });
                        }
                      }}>
                        Delete
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      className="shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 dark:border-gray-700 dark:bg-gray-800 group" 
      data-testid={`note-card-featured-${note.id}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-2">
            {getFileIcon()}
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
              {note.fileType.toUpperCase()}
            </span>
            {note.tags && note.tags.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                {note.tags[0]}
              </Badge>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <RatingStars rating={note.rating || 0} size="sm" readonly />
            {isHovered && showBookmark && (
              <></>
            )}
          </div>
        </div>

        <div className="w-full h-32 bg-gradient-to-r from-blue-100 to-purple-100 rounded-lg mb-4 flex items-center justify-center">
          <div className="text-6xl opacity-20">
            {note.fileType === "pdf" ? "📄" : note.fileType === "image" ? "🖼️" : "📝"}
          </div>
        </div>

        <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-2 line-clamp-2" data-testid={`note-title-${note.id}`}>
          {note.title}
        </h3>
        <p className="text-gray-600 dark:text-gray-300 text-sm mb-3 line-clamp-3" data-testid={`note-description-${note.id}`}>
          {note.description || "No description available"}
        </p>

        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
          <span data-testid={`note-subject-${note.id}`}>{note.subject}</span>
          <span data-testid={`note-date-${note.id}`}>{formatDate(note.createdAt)}</span>
        </div>

        <div className="flex items-center space-x-3 mb-4">
          <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
            {note.uploader.username.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm text-gray-600 dark:text-gray-300" data-testid={`note-uploader-${note.id}`}>
            {note.uploader.username}
          </span>
          <span className="text-sm text-gray-400">•</span>
          <span className="text-sm text-gray-500 dark:text-gray-400" data-testid={`note-downloads-${note.id}`}>
            {note.downloads} downloads
          </span>
          <span className="text-sm text-gray-400">•</span>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {note.views} views
          </span>
        </div>

        <div className="flex gap-2">
          <Button 
            className="w-full flex-1" 
            onClick={handleViewFile}
            data-testid={`button-view-${note.id}`}
          >
            <Eye className="h-4 w-4 mr-2" />
            View
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                if (!user) throw new Error('Authentication required');
                if (isLiked) {
                  const res = await fetch(`/api/likes/${note.id}`, { method: 'DELETE' });
                  if (!res.ok) throw new Error('Failed to remove like');
                  setLikesCount(c => Math.max(0, c - 1));
                  setIsLiked(false);
                  toast({ title: 'Like removed' });
                } else {
                  const res = await fetch('/api/likes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ noteId: note.id }) });
                  if (!res.ok) throw new Error('Failed to like');
                  setLikesCount(c => c + 1);
                  setIsLiked(true);
                  toast({ title: 'Liked' });
                }
              } catch (err) {
                toast({ title: 'Error', description: (err as Error).message, variant: 'destructive' });
              }
            }}
            data-testid={`button-like-${note.id}`}
          >
            <ThumbsUp className="h-4 w-4 mr-2" />
            <span className="text-sm">{likesCount}</span>
          </Button>
          <Button
            variant="outline"
            onClick={handleShare}
            data-testid={`button-share-${note.id}`}
          >
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
