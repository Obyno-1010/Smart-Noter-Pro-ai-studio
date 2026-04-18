import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Auth } from './components/Auth';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { Recorder } from './components/Recorder';
import { NoteDetail } from './components/NoteDetail';
import { Note } from './types';
import { useState } from 'react';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFCFB]">
        <div className="w-10 h-10 border-4 border-[#E6E1DC] border-t-[#E64D3D] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  const handleSelectNote = (note: Note) => {
    setSelectedNote(note);
    setActiveTab('view_note');
  };

  const renderContent = () => {
    if (selectedNote && activeTab === 'view_note') {
      return (
        <NoteDetail 
          note={selectedNote} 
          onBack={() => {
            setSelectedNote(null);
            setActiveTab('dashboard');
          }} 
        />
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard onSelectNote={handleSelectNote} />;
      case 'recording':
        return <Recorder onSuccess={handleSelectNote} />;
      case 'notes':
        return <Dashboard onSelectNote={handleSelectNote} />; // Same view for now, could be a list
      case 'settings':
        return (
          <div className="bg-white p-10 rounded-[32px] border border-[#E6E1DC]">
            <h3 className="text-xl font-bold mb-6">Settings</h3>
            <p className="text-[#5E5955]">Transcription engine: Gemini 1.5 Flash (Latest)</p>
            <div className="mt-8 space-y-4">
              <div className="flex items-center justify-between p-4 bg-[#F5F3F1] rounded-2xl">
                <div>
                  <p className="font-bold">Real-time Analysis</p>
                  <p className="text-sm text-[#A19A94]">Analyze while recording is still active</p>
                </div>
                <div className="w-12 h-6 bg-[#E64D3D] rounded-full relative">
                  <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return <Dashboard onSelectNote={handleSelectNote} />;
    }
  };

  return (
    <Layout activeTab={activeTab === 'view_note' ? 'notes' : activeTab} setActiveTab={setActiveTab}>
      {renderContent()}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
