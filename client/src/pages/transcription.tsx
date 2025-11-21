import { Mic } from "lucide-react";
import { Header } from "@/components/header";
import { MicTranscriber } from "@/components/transcription/mic-transcriber";

export default function Transcription() {
  return (
    <div className="min-h-screen bg-background">
      <Header onSearchChange={() => {}} onUploadClick={() => {}} />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Mic className="h-6 w-6 text-primary" /> Live Transcription
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Record from your microphone and get real-time transcripts. Best in Chrome/Edge.
          </p>
        </div>
        <MicTranscriber />
      </main>
    </div>
  );
}
