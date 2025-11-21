import { useState } from "react";
import { X, Download, Maximize2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

interface FilePreviewProps {
  fileUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  onDownload?: () => void;
  className?: string;
}

export function FilePreview({
  fileUrl,
  fileName,
  fileType,
  fileSize,
  onDownload,
  className,
}: FilePreviewProps) {
  // PDF preview with Google Docs Viewer fallback
  if (fileType === 'pdf' || fileType === 'application/pdf' || fileUrl.toLowerCase().endsWith('.pdf')) {
    const [pdfError, setPdfError] = useState(false);
    const googleViewer = `https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=true`;
    return (
      <div className={`w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-lg ${className}`}>
        {!pdfError ? (
          <iframe
            src={fileUrl}
            className="w-full h-full rounded-lg"
            title={fileName}
            data-testid="pdf-preview"
            onError={() => setPdfError(true)}
          />
        ) : (
          <iframe
            src={googleViewer}
            className="w-full h-full rounded-lg"
            title={fileName}
            data-testid="google-preview"
          />
        )}
      </div>
    );
  }

  // Video preview
  const isVideoType = (type: string) => {
    const videoExtensions = ['mp4', 'webm', 'avi', 'mov'];
    return type.startsWith('video/') ||
           videoExtensions.includes(type.toLowerCase()) ||
           videoExtensions.some(ext => fileUrl.toLowerCase().endsWith(`.${ext}`));
  };

  if (isVideoType(fileType)) {
    return (
      <div className={`w-full h-full flex items-center justify-center bg-black rounded-lg ${className}`}>
        <video
          src={fileUrl}
          controls
          className="max-w-full max-h-full"
          data-testid="video-preview"
        >
          <track kind="captions" />
          Your browser does not support the video tag.
        </video>
      </div>
    );
  }

  // Image preview
  const isImageType = (type: string) => {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
    return type.startsWith('image/') || 
           imageExtensions.includes(type.toLowerCase()) ||
           imageExtensions.some(ext => fileUrl.toLowerCase().endsWith(`.${ext}`));
  };
  
  if (isImageType(fileType)) {
    return (
      <div className={`w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden ${className}`}>
        <img
          src={fileUrl}
          alt={fileName}
          className="max-w-full max-h-full object-contain"
          data-testid="image-preview"
        />
      </div>
    );
  }

  // Simple iframe preview for any other file type
  return (
    <div className={`w-full h-full bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden ${className}`}>
      <iframe
        src={fileUrl}
        className="w-full h-full border-0"
        title={fileName}
        sandbox="allow-same-origin"
      />
    </div>
  );
}