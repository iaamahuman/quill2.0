import React, { useState } from "react";
import { Header } from "../components/header";
import { Card, CardHeader, CardTitle, CardContent } from "../components/ui/card.tsx";
import { UploadModal } from "../components/upload-modal";

export default function Upload() {
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header onSearchChange={() => {}} onUploadClick={() => setModalOpen(true)} />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1 flex flex-col items-center justify-center">
        <Card className="w-full max-w-xl mb-8">
          <CardHeader>
            <CardTitle>Upload Your Notes</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <button
              className="bg-primary text-white px-6 py-3 rounded-lg font-semibold shadow hover:bg-primary/90 transition mb-4"
              onClick={() => setModalOpen(true)}
            >
              Upload Notes
            </button>
            <p className="text-gray-600 text-sm text-center">
              Share your study materials with the community. Supported formats: PDF, JPG, PNG, TXT, DOC (Max 10MB each)
            </p>
          </CardContent>
        </Card>
        <Card className="w-full max-w-xl">
          <CardHeader>
            <CardTitle>Upload Tips</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-2">
              <li>📝 Good Titles: Be specific and descriptive. "Calculus Integration Techniques" is better than "Math Notes"</li>
              <li>📚 File Quality: Upload clear, readable files. PDF format is preferred for text-heavy notes</li>
              <li>🏷️ Tags Help: Use relevant tags to make your notes discoverable by others</li>
              <li>⭐ Get Featured: High-quality notes with good descriptions get featured and more downloads</li>
            </ul>
          </CardContent>
        </Card>
        <UploadModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      </main>
      <footer className="bg-gray-900 dark:bg-gray-950 text-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="text-primary text-2xl">✒️</div>
                <span className="text-2xl font-bold">Quill</span>
              </div>
              <p className="text-gray-400 mb-4">
                Empowering students worldwide through collaborative note sharing and knowledge exchange.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Upload Notes</a></li>
                <li><a href="#" className="hover:text-white">My Library</a></li>
                <li><a href="#" className="hover:text-white">Popular Subjects</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><a href="#" className="hover:text-white">Community Guidelines</a></li>
                <li><a href="#" className="hover:text-white">Contact Us</a></li>
                <li><a href="#" className="hover:text-white">Report Content</a></li>
              </ul>
            </div>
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
    </div>
  );
}