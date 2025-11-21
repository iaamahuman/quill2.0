interface FilePreviewProps {
  fileUrl: string;
  className?: string;
}

export function FilePreview({
  fileUrl,
  className
}: FilePreviewProps) {
  window.location.href = fileUrl;
  return null;
}