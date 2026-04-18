export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'user';
  createdAt: string;
}

export interface TranscriptEntry {
  speaker: string;
  text: string;
  timestamp: number;
}

export interface Note {
  id: string;
  userId: string;
  title: string;
  description?: string;
  transcript: TranscriptEntry[];
  summary?: string;
  keyPoints?: string[];
  actionItems?: string[];
  patterns?: string;
  status: 'recording' | 'processing' | 'completed' | 'error';
  audioUrl?: string; // In a real app this would point to storage, here we might use base64 or a mock URL
  createdAt: string;
  updatedAt: string;
  speakersCount?: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}
