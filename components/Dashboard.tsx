
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { User, VideoItem } from '../types';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';

interface DashboardProps {
  user: User;
  videos: VideoItem[];
  setVideos: React.Dispatch<React.SetStateAction<VideoItem[]>>;
  onLogout: () => void;
  onSelectVideo: (video: VideoItem) => void;
}

const CATEGORIES = ["All", "Trailers", "Movies", "Tech", "Fashion", "Gaming", "Music", "Live", "Animated", "Recent"];

const Dashboard: React.FC<DashboardProps> = ({ user, videos, setVideos, onLogout, onSelectVideo }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const filteredVideos = useMemo(() => {
    return videos.filter(video => {
      const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          video.author.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === 'All' || video.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, activeCategory, videos]);

  const stopVoiceSearch = () => {
    if (sessionRef.current) {
      sessionRef.current = null; // The actual close happens via session logic or component unmount
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setIsListening(false);
  };

  const startVoiceSearch = async () => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = inputAudioContext;
      setIsListening(true);

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          systemInstruction: 'You are a voice search assistant for Movie Tube. Listen to the user and help them find videos. Transcribe their query clearly.',
        },
        callbacks: {
          onopen: () => {
            const source = inputAudioContext.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const uint8 = new Uint8Array(int16.buffer);
              let binary = '';
              for (let i = 0; i < uint8.byteLength; i++) {
                binary += String.fromCharCode(uint8[i]);
              }
              const base64 = btoa(binary);

              sessionPromise.then((session) => {
                session.sendRealtimeInput({ 
                  media: { data: base64, mimeType: 'audio/pcm;rate=16000' } 
                });
              });
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              if (text) {
                setSearchQuery(prev => text);
              }
            }
            if (message.serverContent?.turnComplete) {
              // Optionally stop after one successful transcription turn
              // stopVoiceSearch(); 
            }
          },
          onclose: () => setIsListening(false),
          onerror: (e) => {
            console.error("Voice search error:", e);
            stopVoiceSearch();
          }
        }
      });

      sessionRef.current = sessionPromise;

    } catch (err) {
      console.error("Could not start voice search:", err);
      setIsListening(false);
    }
  };

  const handleMicClick = () => {
    if (isListening) {
      stopVoiceSearch();
    } else {
      startVoiceSearch();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      const newVideo: VideoItem = {
        id: `local-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ""),
        author: user.name,
        views: '0 views',
        timestamp: 'Just now',
        channelAvatar: user.channelAvatar || `https://i.pravatar.cc/150?u=${user.id}`,
        thumbnail: 'https://picsum.photos/seed/' + Math.random() + '/800/450',
        url: url,
        category: 'Recent',
        duration: '0:00'
      };
      setVideos(prev => [newVideo, ...prev]);
    }
  };

  useEffect(() => {
    return () => stopVoiceSearch();
  }, []);

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-white overflow-hidden font-inter">
      {/* YouTube Style Header */}
      <header className="flex items-center justify-between px-4 py-2 h-14 shrink-0 bg-[#0f0f0f] z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="flex items-center gap-1 cursor-pointer" onClick={onLogout}>
             <div className="w-8 h-8 brand-gradient rounded-lg flex items-center justify-center shadow-lg shadow-red-500/10">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
             </div>
             <span className="text-xl font-bold tracking-tighter">MOVIE TUBE</span>
          </div>
        </div>

        <div className="flex-1 max-w-2xl flex items-center px-4">
          <div className="flex flex-1 items-center bg-[#121212] border border-[#303030] rounded-full overflow-hidden group focus-within:border-red-600 transition-all">
            <input 
              type="text" 
              placeholder="Search" 
              className="w-full bg-transparent px-5 py-2 text-base outline-none placeholder:text-zinc-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button className="bg-[#222222] px-5 py-2 border-l border-[#303030] hover:bg-[#333333] transition-colors">
              <svg className="w-5 h-5 text-zinc-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </button>
          </div>
          <button 
            onClick={handleMicClick}
            className={`p-2.5 ml-3 transition-all rounded-full group relative ${isListening ? 'bg-red-600 animate-pulse' : 'bg-[#181818] hover:bg-white/10'}`}
          >
            <svg className={`w-5 h-5 ${isListening ? 'text-white' : 'text-zinc-100'}`} fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
              <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
            </svg>
            {isListening && (
              <span className="absolute -bottom-10 left-1/2 -translate-x-1/2 bg-red-600 text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded whitespace-nowrap shadow-xl">Listening...</span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={() => fileInputRef.current?.click()} className="p-2 hover:bg-white/10 rounded-full transition-colors" title="Create">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
          </button>
          <button className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
          </button>
          <div className="w-8 h-8 ml-2 rounded-full overflow-hidden cursor-pointer border border-zinc-700 hover:border-white transition-all">
            <img src={user.channelAvatar || `https://i.pravatar.cc/150?u=${user.id}`} className="w-full h-full object-cover" alt="User" />
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* YouTube Style Sidebar */}
        <aside className={`${isSidebarOpen ? 'w-60' : 'w-20'} transition-all shrink-0 bg-[#0f0f0f] py-3 overflow-y-auto no-scrollbar hidden md:block`}>
          <div className="px-3 space-y-1">
            <NavBtn active icon={<path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />} label="Home" full={isSidebarOpen} />
            <NavBtn icon={<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />} label="Shorts" full={isSidebarOpen} />
            <NavBtn icon={<path d="M4 6h16v2H4zm2 11h12v-2H6zm-2-4h16v-2H4z" />} label="Subscriptions" full={isSidebarOpen} />
            <hr className="my-3 border-zinc-800" />
            <NavBtn icon={<path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0020 12c0-4.42-3.58-8-8-8zm-1 11.2a2.003 2.003 0 00-1.4 3.4l-1.4 1.4c-.7-.7-1.1-1.7-1.1-2.8 0-2.21 1.79-4 4-4v2.8z" />} label="History" full={isSidebarOpen} />
            <NavBtn icon={<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5z" />} label="Your videos" full={isSidebarOpen} />
            <NavBtn icon={<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" />} label="Watch later" full={isSidebarOpen} />
          </div>
        </aside>

        {/* Main Feed Content */}
        <main className="flex-1 overflow-y-auto no-scrollbar bg-[#0f0f0f]">
          {/* Categories Bar */}
          <div className="sticky top-0 bg-[#0f0f0f] z-10 px-4 py-3 flex gap-3 overflow-x-auto no-scrollbar">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                  activeCategory === cat 
                  ? 'bg-white text-black' 
                  : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* YouTube Video Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10 p-4">
            {filteredVideos.map((video) => (
              <div 
                key={video.id} 
                className="flex flex-col cursor-pointer group animate-in fade-in duration-500"
                onClick={() => onSelectVideo(video)}
              >
                {/* Thumbnail */}
                <div className="relative aspect-video rounded-xl overflow-hidden bg-[#222]">
                  <img 
                    src={video.thumbnail} 
                    alt={video.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                  />
                  <div className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-xs font-bold">
                    {video.duration}
                  </div>
                </div>

                {/* Meta Information */}
                <div className="flex gap-3 mt-3">
                  <div className="w-9 h-9 shrink-0 rounded-full overflow-hidden bg-[#333]">
                    <img src={video.channelAvatar} className="w-full h-full object-cover" alt="" />
                  </div>
                  <div className="flex flex-col overflow-hidden">
                    <h3 className="text-[16px] font-bold leading-tight line-clamp-2 text-zinc-100 group-hover:text-red-600 transition-colors">
                      {video.title}
                    </h3>
                    <p className="text-sm text-zinc-400 mt-1 hover:text-white transition-colors">
                      {video.author}
                    </p>
                    <div className="text-sm text-zinc-400 flex items-center">
                      <span>{video.views}</span>
                      <span className="mx-1">•</span>
                      <span>{video.timestamp}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>

      <input type="file" ref={fileInputRef} className="hidden" accept="video/*" onChange={handleFileUpload} />
      
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

const NavBtn = ({ icon, label, active = false, full = true }: { icon: React.ReactNode, label: string, active?: boolean, full?: boolean }) => (
  <button 
    className={`w-full flex ${full ? 'flex-row items-center gap-6 px-3' : 'flex-col items-center gap-1.5 px-1 py-3'} rounded-xl hover:bg-white/10 transition-colors ${
      active ? 'bg-white/10 font-bold' : 'text-zinc-100'
    }`}
  >
    <svg className="w-6 h-6 shrink-0" fill="currentColor" viewBox="0 0 24 24">
      {icon}
    </svg>
    <span className={`${full ? 'text-sm' : 'text-[10px]'} whitespace-nowrap`}>{label}</span>
  </button>
);

export default Dashboard;
