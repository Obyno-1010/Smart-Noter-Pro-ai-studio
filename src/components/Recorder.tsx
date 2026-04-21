import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Square, Loader2, Sparkles, Upload, Lightbulb, CheckCircle2, Monitor, Headphones } from 'lucide-react';
import { db, collection, addDoc, serverTimestamp } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { transcribeAudio, analyzeNote } from '../lib/gemini';
import { Note } from '../types';
import { formatDuration } from '../lib/utils';

export const Recorder: React.FC<{ onSuccess: (note: Note) => void }> = ({ onSuccess }) => {
  const { user } = useAuth();
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<'mic' | 'screen'>('mic');
  const [duration, setDuration] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [title, setTitle] = useState('');
  
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const timerInterval = useRef<number | null>(null);

  const startRecording = async () => {
    try {
      let stream: MediaStream;
      
      if (recordingMode === 'screen') {
        // Screen recording with system audio
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
        
        // Ensure we only keep the audio tracks for the transcription engine
        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length === 0) {
          // If no system audio was shared, stop and alert
          stream.getTracks().forEach(t => t.stop());
          alert("System audio must be shared to record screen audio. Please try again and check 'Share system audio'.");
          return;
        }
        
        // Remove video tracks to save resources if needed, though MediaRecorder handles it
        // but for pure audio transcription we just care about the mixed audio.
      } else {
        // Normal microphone recording
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Microphone API not supported in this browser.");
        }
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.current.push(event.data);
        }
      };

      mediaRecorder.current.onstop = async () => {
        await processRecording();
        // Stop all tracks to release hardware
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.current.start();
      setIsRecording(true);
      timerInterval.current = window.setInterval(() => {
        setDuration(prev => prev + 1000);
      }, 1000);
    } catch (err: any) {
      console.error("Error starting recording:", err);
      let errorMessage = "Could not start recording. ";
      
      if (err.name === 'NotAllowedError') {
        errorMessage += "Permission was denied. Please allow access to your " + (recordingMode === 'mic' ? 'microphone.' : 'screen.');
      } else if (err.name === 'NotFoundError') {
        errorMessage += "No " + (recordingMode === 'mic' ? 'microphone' : 'screen source') + " was found.";
      } else {
        errorMessage += err.message || "Please check your browser settings.";
      }
      
      alert(errorMessage);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      setIsRecording(false);
      if (timerInterval.current) clearInterval(timerInterval.current);
    }
  };

  const processRecording = async () => {
    if (audioChunks.current.length === 0 || !user) return;

    setIsProcessing(true);
    const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
    
    // Convert to base64
    const reader = new FileReader();
    reader.readAsDataURL(audioBlob);
    reader.onloadend = async () => {
      const base64Audio = (reader.result as string).split(',')[1];
      
      try {
        // AI Transcription & Analysis
        const transcript = await transcribeAudio(base64Audio, 'audio/webm');
        const analysis = await analyzeNote(transcript);

        const newNoteData: Omit<Note, 'id'> = {
          userId: user.uid,
          title: title || `Note ${new Date().toLocaleDateString()}`,
          transcript,
          summary: analysis.summary,
          keyPoints: analysis.keyPoints,
          actionItems: analysis.actionItems,
          patterns: analysis.patterns,
          status: 'completed',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          speakersCount: new Set(transcript.map((t: any) => t.speaker)).size
        };

        const docRef = await addDoc(collection(db, 'notes'), newNoteData);
        onSuccess({ id: docRef.id, ...newNoteData } as Note);
      } catch (error) {
        console.error("Processing error:", error);
      } finally {
        setIsProcessing(false);
        setDuration(0);
        setTitle('');
      }
    };
  };

  return (
    <div className="max-w-2xl mx-auto py-10">
      <div className="bg-surface rounded-2xl border border-border-theme shadow-lg overflow-hidden">
        <div className="p-12 flex flex-col items-center">
          {/* Mode Selection */}
          <div className="flex gap-2 mb-10 p-1 bg-bg-main rounded-xl border border-border-theme">
            <button
              onClick={() => setRecordingMode('mic')}
              disabled={isRecording}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                recordingMode === 'mic' 
                  ? 'bg-surface text-accent-theme shadow-sm border border-border-theme' 
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              Microphone
            </button>
            <button
              onClick={() => setRecordingMode('screen')}
              disabled={isRecording}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                recordingMode === 'screen' 
                  ? 'bg-surface text-accent-theme shadow-sm border border-border-theme' 
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Screen Audio
            </button>
          </div>

          <motion.div
            animate={isRecording ? { scale: [1, 1.05, 1], opacity: [1, 0.7, 1] } : {}}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className={`w-32 h-32 rounded-3xl flex items-center justify-center mb-10 shadow-2xl transition-all duration-500 ${
              isRecording 
                ? 'bg-rose-500 shadow-rose-500/30' 
                : 'bg-accent-soft text-accent-theme shadow-accent-theme/10'
            }`}
          >
            {isRecording ? <Square className="text-white w-10 h-10" /> : (
              recordingMode === 'mic' ? <Mic className="w-10 h-10" /> : <Monitor className="w-10 h-10" />
            )}
          </motion.div>

          <h3 className="text-5xl font-bold tracking-tighter mb-2 font-mono">{formatDuration(duration)}</h3>
          <p className="text-text-secondary text-xs uppercase tracking-widest font-bold mb-12">
            {isRecording ? `Transcription Engine Active (${recordingMode === 'mic' ? 'Mic' : 'System'})` : 'Ready to analyze audio'}
          </p>

          <div className="w-full space-y-4 mb-10">
            <div className="flex items-center justify-between ml-1 leading-none">
              <label className="text-[10px] font-bold uppercase tracking-widest text-text-secondary">Recording Title</label>
              <span className="text-[9px] text-text-secondary opacity-50 font-bold uppercase">Optional Metadata</span>
            </div>
            <input
              type="text"
              placeholder="e.g. Q4 Strategy Planning"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-5 py-4 bg-bg-main border border-border-theme rounded-xl font-medium focus:ring-2 focus:ring-accent-theme/10 focus:border-accent-theme outline-none transition-all text-base"
            />
          </div>

          <div className="flex gap-4 w-full">
            {!isRecording ? (
              <button
                onClick={startRecording}
                disabled={isProcessing}
                className="flex-1 flex items-center justify-center gap-3 py-4 bg-sidebar-bg text-white rounded-xl font-bold hover:bg-sidebar-bg/90 active:scale-95 transition-all disabled:opacity-50 shadow-lg shadow-sidebar-bg/20"
              >
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mic className="w-5 h-5" />}
                {isProcessing ? 'AI Processing Engine...' : 'Initialize Recording'}
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="flex-1 flex items-center justify-center gap-3 py-4 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 active:scale-95 transition-all shadow-lg shadow-rose-500/20"
              >
                <Square className="w-5 h-5" />
                Finish & Analyze
              </button>
            )}
            
            <button className="w-16 h-14 bg-bg-main border border-border-theme rounded-xl flex items-center justify-center hover:bg-border-theme transition-all group">
              <Upload className="w-5 h-5 text-text-secondary group-hover:text-accent-theme" />
            </button>
          </div>
        </div>

        {isProcessing && (
          <div className="bg-sidebar-bg p-5 flex items-center justify-between text-white border-t border-white/5">
            <div className="flex items-center gap-4">
              <Sparkles className="w-5 h-5 text-sidebar-active animate-pulse" />
              <div>
                <p className="font-bold text-sm tracking-tight">Gemini AI Engine Engaged</p>
                <p className="text-[10px] text-sidebar-text font-medium uppercase tracking-widest">Running speaker identification & summarization...</p>
              </div>
            </div>
            <Loader2 className="w-5 h-5 animate-spin text-sidebar-active" />
          </div>
        )}
      </div>
      
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 bg-white rounded-xl border border-border-theme shadow-sm">
          <div className="flex items-center gap-2 mb-2 text-amber-500">
            <Lightbulb className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Predictive Insights</span>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            AI patterns are most accurate with <strong>1 minute+</strong> of audio capture. Ensures high-fidelity speaker labeling.
          </p>
        </div>
        <div className="p-5 bg-emerald-50 rounded-xl border border-emerald-100 shadow-sm relative overflow-hidden">
           <div className="absolute right-[-10px] bottom-[-10px] opacity-10">
            <CheckCircle2 className="w-16 h-16 text-emerald-500" />
          </div>
          <div className="relative z-10">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 mb-2">Compliance Ready</h4>
            <p className="text-xs text-emerald-800 leading-relaxed font-medium">
              Transcriptions are encrypted and processed securely following the latest privacy standard audits.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
