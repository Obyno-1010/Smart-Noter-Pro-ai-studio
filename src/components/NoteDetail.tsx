import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowLeft, 
  Download, 
  MessageSquare, 
  Send, 
  User, 
  Bot, 
  CheckCircle2, 
  Target, 
  Lightbulb,
  Clock,
  Sparkles,
  FileText,
  FileDown,
  Search,
  X
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Note, ChatMessage, TranscriptEntry } from '../types';
import { formatDate } from '../lib/utils';
import { GoogleGenAI } from "@google/genai";
import { jsPDF } from 'jspdf';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export const NoteDetail: React.FC<{ note: Note; onBack: () => void }> = ({ note, onBack }) => {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: input,
      timestamp: new Date().toISOString()
    };

    setChatMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const transcriptText = note.transcript.map(t => `${t.speaker}: ${t.text}`).join('\n');
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `You are an assistant for Smart Noter Pro. Use the transcript below to answer the user's question. Be helpful and concise.
        
        Transcript:
        ${transcriptText}
        
        Summary: ${note.summary}
        
        User Question: ${input}`,
      });

      const aiMsg: ChatMessage = {
        role: 'model',
        content: response.text || 'I apologize, I could not generate a response.',
        timestamp: new Date().toISOString()
      };

      setChatMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setIsTyping(false);
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text(note.title, 20, 20);
    doc.setFontSize(10);
    doc.text(`Created: ${formatDate(note.createdAt)}`, 20, 30);
    
    doc.setFontSize(14);
    doc.text("Summary", 20, 45);
    doc.setFontSize(10);
    const splitSummary = doc.splitTextToSize(note.summary || "", 170);
    doc.text(splitSummary, 20, 55);

    doc.save(`${note.title.replace(/\s+/g, '_')}_Summary.pdf`);
  };

  const exportToWord = async () => {
    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({ text: note.title, heading: HeadingLevel.TITLE }),
          new Paragraph({ text: `Created: ${formatDate(note.createdAt)}`, spacing: { after: 400 } }),
          new Paragraph({ text: "Summary", heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ text: note.summary || "" }),
          new Paragraph({ text: "Key Points", heading: HeadingLevel.HEADING_1 }),
          ...(note.keyPoints || []).map(p => new Paragraph({ text: `• ${p}` })),
          new Paragraph({ text: "Transcript", heading: HeadingLevel.HEADING_1 }),
          ...note.transcript.map(t => new Paragraph({
            children: [
              new TextRun({ text: `${t.speaker}: `, bold: true }),
              new TextRun({ text: t.text })
            ]
          }))
        ]
      }]
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${note.title.replace(/\s+/g, '_')}.docx`;
    link.click();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      {/* Header Actions */}
      <div className="flex items-center justify-between mb-6 shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-text-secondary hover:text-accent-theme transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-bold">Back to library</span>
        </button>
        <div className="flex gap-2">
          <button 
            onClick={exportToPDF}
            className="flex items-center gap-2 px-4 py-2 bg-surface border border-border-theme rounded-lg text-xs font-bold hover:bg-bg-main transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Share PDF
          </button>
          <button 
            onClick={exportToWord}
            className="flex items-center gap-2 px-4 py-2 bg-sidebar-active text-white rounded-lg text-xs font-bold hover:bg-sidebar-active/90 transition-all shadow-md shadow-sidebar-active/20"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export Docx
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 min-h-0">
        {/* Main Content: Transcript and Analysis */}
        <div className="flex flex-col gap-6 min-h-0 overflow-hidden">
          <div className="bg-surface rounded-xl border border-border-theme shadow-sm p-6 shrink-0">
            <h1 className="text-2xl font-bold tracking-tight mb-2">{note.title}</h1>
            <div className="flex items-center gap-4 text-text-secondary text-xs">
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDate(note.createdAt)}</span>
              <span className="px-2 py-0.5 bg-accent-soft text-accent-theme rounded font-bold uppercase tracking-wider text-[10px]">
                {note.speakersCount} Speakers Identified
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-6 pr-2">
            <div className="bg-surface rounded-xl border border-border-theme shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2 text-accent-theme">
                  <Sparkles className="w-4 h-4" />
                  <h3 className="font-bold text-sm uppercase tracking-widest">AI executive Summary</h3>
                </div>
                <div className="flex items-center gap-2 text-emerald-500 font-bold text-xs uppercase tracking-widest">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  Analysis Verified
                </div>
              </div>
              <div className="text-text-primary leading-relaxed text-sm">
                <ReactMarkdown>{note.summary || "Generating deep summary..."}</ReactMarkdown>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="bg-surface p-6 rounded-xl border border-border-theme shadow-sm">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-4">Direct Key Points</h3>
                <ul className="space-y-2">
                  {note.keyPoints?.map((p, i) => (
                    <li key={i} className="flex gap-3 text-xs leading-relaxed p-2.5 bg-bg-main rounded-lg border border-border-theme/30">
                      <div className="w-1.5 h-1.5 rounded-full bg-accent-theme mt-1.5 shrink-0" />
                      {p}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="bg-surface p-6 rounded-xl border border-border-theme shadow-sm">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-4">Critical Action Items</h3>
                <ul className="space-y-2">
                  {note.actionItems?.map((p, i) => (
                    <li key={i} className="flex gap-3 text-xs leading-relaxed p-2.5 bg-emerald-50 text-emerald-900 rounded-lg border border-emerald-100">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                      {p}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="bg-surface rounded-xl border border-border-theme shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-border-theme flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h3 className="font-bold text-sm uppercase tracking-widest text-text-secondary leading-none">Full Transcript</h3>
                  <span className="text-[10px] font-bold text-text-secondary bg-bg-main px-2 py-1 rounded">Real-time Audio Log</span>
                </div>
                
                <div className="relative group max-w-xs w-full">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary group-focus-within:text-accent-theme transition-colors" />
                  <input
                    type="text"
                    placeholder="Search transcript..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-bg-main border border-border-theme rounded-lg text-xs outline-none focus:ring-2 focus:ring-accent-theme/10 focus:border-accent-theme transition-all"
                  />
                  {searchTerm && (
                    <button 
                      onClick={() => setSearchTerm('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-border-theme rounded-full transition-colors"
                    >
                      <X className="w-3 h-3 text-text-secondary" />
                    </button>
                  )}
                </div>
              </div>
              <div className="p-6 space-y-6">
                {note.transcript.map((entry, i) => {
                  const isMatch = searchTerm && entry.text.toLowerCase().includes(searchTerm.toLowerCase());
                  
                  // Simple highlighting logic
                  const highlightText = (text: string, highlight: string) => {
                    if (!highlight.trim()) return text;
                    const regex = new RegExp(`(${highlight})`, 'gi');
                    const parts = text.split(regex);
                    return parts.map((part, index) => 
                      part.toLowerCase() === highlight.toLowerCase() ? (
                        <mark key={index} className="bg-amber-200 text-amber-900 px-0.5 rounded-sm font-medium">
                          {part}
                        </mark>
                      ) : part
                    );
                  };

                  return (
                    <div key={i} className={`group ${isMatch ? 'bg-amber-50/50 -mx-6 px-6 py-4 transition-colors' : ''}`}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-[10px] font-black uppercase text-accent-theme tracking-wider">{entry.speaker}</span>
                        <span className="text-[10px] text-text-secondary font-medium px-1.5 py-0.5 bg-bg-main rounded">{Math.floor(entry.timestamp / 60)}:{(entry.timestamp % 60).toString().padStart(2, '0')}</span>
                      </div>
                      <p className="text-text-primary text-[13px] leading-relaxed group-hover:text-black transition-colors">
                        {highlightText(entry.text, searchTerm)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar: AI Chatbot */}
        <aside className="flex flex-col gap-6 h-full">
          {note.patterns && (
            <div className="p-5 bg-sidebar-bg rounded-xl text-white shadow-xl relative overflow-hidden shrink-0">
               <div className="absolute top-0 right-0 p-2 opacity-10">
                <Lightbulb className="w-12 h-12" />
              </div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3 text-sidebar-active">
                  <Lightbulb className="w-4 h-4" />
                  <h3 className="text-[10px] font-bold uppercase tracking-widest">Predictive Logic</h3>
                </div>
                <p className="text-[11px] text-sidebar-text leading-relaxed">
                  {note.patterns}
                </p>
              </div>
            </div>
          )}

          <div className="bg-surface rounded-xl border border-border-theme shadow-sm flex flex-col min-h-0 flex-1 relative overflow-hidden">
            <div className="p-5 border-b border-border-theme flex items-center gap-3 shrink-0">
              <div className="w-8 h-8 bg-sidebar-active rounded-lg flex items-center justify-center text-white">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-text-secondary">AI Assistant</h3>
                <p className="text-[9px] text-emerald-500 font-bold uppercase tracking-tighter">Connected to Note context</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
              {chatMessages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center py-10 opacity-60">
                  <Sparkles className="text-sidebar-active w-8 h-8 mb-4 animate-pulse" />
                  <h4 className="text-xs font-bold mb-1">Deep Context Query</h4>
                  <p className="text-[10px] text-text-secondary px-4">Ask about deadlines, speaker intent, or summarized conclusions.</p>
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[90%] p-3 rounded-lg text-xs leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-sidebar-active text-white' 
                      : 'bg-bg-main border border-border-theme text-text-primary'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-bg-main border border-border-theme p-3 rounded-lg flex gap-1 items-center">
                    <div className="w-1 h-1 bg-sidebar-active rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <div className="w-1 h-1 bg-sidebar-active rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <div className="w-1 h-1 bg-sidebar-active rounded-full animate-bounce" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-5 bg-bg-main border-t border-border-theme">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ask note context..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 bg-surface border border-border-theme rounded-lg text-xs outline-none focus:border-sidebar-active transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-sidebar-active hover:text-sidebar-active/80 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
};
