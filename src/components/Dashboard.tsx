import React, { useState, useEffect } from 'react';
import { db, collection, query, where, orderBy, onSnapshot } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { Note } from '../types';
import { motion } from 'motion/react';
import { Mic, FileText, Clock, PlayCircle, BarChart3, TrendingUp } from 'lucide-react';
import { formatDate } from '../lib/utils';

export const Dashboard: React.FC<{ onSelectNote: (note: Note) => void }> = ({ onSelectNote }) => {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'notes'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Note[];
      setNotes(notesData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const stats = [
    { label: 'Total Notes', value: notes.length, icon: FileText, color: 'text-blue-500' },
    { label: 'Total Hours', value: '12.5h', icon: Clock, color: 'text-orange-500' },
    { label: 'Speakers Detected', value: '43', icon: BarChart3, color: 'text-green-500' },
  ];

  if (loading) {
    return <div className="flex items-center justify-center p-20">Loading...</div>;
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 bg-surface rounded-xl border border-border-theme shadow-sm hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2.5 rounded-lg bg-accent-soft text-accent-theme group-hover:bg-accent-theme group-hover:text-white transition-all`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <TrendingUp className="w-4 h-4 text-text-secondary" />
            </div>
            <p className="text-text-secondary text-[11px] font-bold uppercase tracking-wider">{stat.label}</p>
            <h3 className="text-2xl font-bold mt-1 tracking-tight">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      {/* Recent Notes */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold">Recent Notes</h3>
          <button className="text-xs font-bold text-accent-theme hover:underline underline-offset-4">View All Library</button>
        </div>

        {notes.length === 0 ? (
          <div className="p-16 text-center bg-surface rounded-xl border-1 border-dashed border-border-theme flex flex-col items-center">
            <div className="w-16 h-16 bg-bg-main rounded-full flex items-center justify-center mb-4">
              <Mic className="w-8 h-8 text-text-secondary" />
            </div>
            <h4 className="text-lg font-bold">Your library is empty</h4>
            <p className="text-sm text-text-secondary max-w-xs mx-auto mt-2">Start your first recording or upload an audio file to begin AI analysis.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {notes.map((note) => (
              <motion.div
                key={note.id}
                whileHover={{ y: -4 }}
                onClick={() => onSelectNote(note)}
                className="p-5 bg-surface rounded-xl border border-border-theme shadow-sm cursor-pointer group hover:border-accent-theme/40 transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 bg-bg-main rounded-lg flex items-center justify-center group-hover:bg-accent-theme group-hover:text-white transition-all">
                    <PlayCircle className="w-5 h-5" />
                  </div>
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${
                    note.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                  }`}>
                    {note.status}
                  </span>
                </div>
                <h4 className="font-bold text-base mb-1 truncate leading-tight">{note.title}</h4>
                <p className="text-text-secondary text-xs line-clamp-2 min-h-[2.5rem] leading-relaxed">
                  {note.summary || 'Initial processing in progress...'}
                </p>
                <div className="flex items-center gap-2 text-text-secondary text-[10px] pt-4 mt-4 border-t border-border-theme/50 font-medium">
                  <Clock className="w-3 h-3" />
                  <span>{formatDate(note.createdAt)}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
