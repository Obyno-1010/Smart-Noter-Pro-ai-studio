import React, { useState } from 'react';
import { auth, googleProvider, signInWithPopup } from '../lib/firebase';
import { motion } from 'motion/react';
import { Mic, Chrome } from 'lucide-react';

export const Auth: React.FC = () => {
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Error signing in:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-main overflow-hidden relative font-sans">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-sidebar-active/20 blur-[200px] rounded-full" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-sidebar-active/10 blur-[200px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-12 bg-surface rounded-2xl shadow-xl relative z-10 border border-border-theme text-center"
      >
        <div className="flex flex-col items-center mb-12">
          <div className="w-16 h-16 bg-sidebar-active rounded-2xl flex items-center justify-center mb-6 shadow-xl shadow-sidebar-active/30">
            <Mic className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black tracking-tight mb-2 text-sidebar-bg">Smart Noter Pro</h1>
          <p className="text-text-secondary text-sm font-medium">Enterprise AI transcription & note intelligence.</p>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-surface border border-border-theme rounded-xl font-bold hover:bg-bg-main transition-all disabled:opacity-50 text-text-primary shadow-sm active:scale-95"
        >
          {loading ? (
            <div className="w-5 h-5 border-3 border-border-theme border-t-sidebar-active rounded-full animate-spin" />
          ) : (
            <>
              <Chrome className="w-5 h-5 text-sidebar-active" />
              Sign in with Google Workspace
            </>
          )}
        </button>

        <div className="mt-12 flex items-center gap-4 text-text-secondary opacity-30">
          <div className="flex-1 h-px bg-current" />
          <span className="text-[10px] font-black uppercase tracking-widest">Powered by Gemini AI</span>
          <div className="flex-1 h-px bg-current" />
        </div>

        <p className="mt-8 text-center text-[10px] text-text-secondary font-bold uppercase tracking-wider opacity-60">
          Secure Multi-Speaker Transcription
        </p>
      </motion.div>
    </div>
  );
};
