
import React, { useState } from 'react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Landing: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginModal, setShowLoginModal] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin({
      id: 'user-1',
      email: email || 'guest@movietube.app',
      name: (email || 'Guest').split('@')[0]
    });
  };

  const skipToWatching = () => {
    onLogin({
      id: 'user-guest',
      email: 'guest@movietube.app',
      name: 'Guest User'
    });
  };

  return (
    <div className="relative min-h-screen bg-black text-white flex flex-col overflow-hidden font-inter select-none">
      {/* Background Cinematic Atmosphere */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-red-600/10 blur-[160px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-zinc-800/5 blur-[160px] rounded-full"></div>
        <div className="absolute inset-0 bg-black opacity-[0.98]"></div>
      </div>

      {/* Header Navigation */}
      <header className="relative z-50 flex items-center justify-between px-10 py-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 brand-gradient rounded-lg flex items-center justify-center shadow-2xl shadow-red-500/20">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
          <span className="text-sm font-black tracking-tight uppercase">MOVIE TUBE</span>
        </div>

        <nav className="hidden lg:flex items-center gap-10 text-[9px] font-black uppercase tracking-[0.3em] text-zinc-400">
          <button className="hover:text-white transition-all flex items-center gap-2">
            Browse
          </button>
          <button className="hover:text-white transition-all flex items-center gap-2">
            Upload
          </button>
          <button className="hover:text-white transition-all flex items-center gap-2">
            Admin
          </button>
        </nav>

        <button 
          onClick={() => setShowLoginModal(true)}
          className="px-6 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-widest border border-white/20 hover:bg-white hover:text-black transition-all active:scale-95"
        >
          SIGN IN
        </button>
      </header>

      {/* Hero Content - YouTube Red Accents */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-12 duration-1000">
          <h1 className="text-4xl md:text-6xl font-black leading-[1.1] tracking-tight mb-8">
            Watch Trailers. <br />
            <span className="text-red-600">Discover</span> <br />
            Products. Shop <br />
            Instantly.
          </h1>
          
          <p className="text-zinc-500 text-xs md:text-sm max-w-lg mx-auto mb-12 font-medium leading-relaxed opacity-70 tracking-tight">
            The revolutionary platform that lets you discover and shop products you <br />
            see in movie trailers. Pause any scene and let AI find every item for you.
          </p>

          {/* Stats Section */}
          <div className="flex items-center justify-center gap-16 mb-12 opacity-50">
            <div className="text-center">
              <p className="text-2xl font-black tracking-tighter">3+</p>
              <p className="text-[7px] uppercase tracking-[0.4em] font-black mt-1">Trailers Today</p>
            </div>
            <div className="w-px h-8 bg-white/20"></div>
            <div className="text-center">
              <p className="text-2xl font-black tracking-tighter">AI</p>
              <p className="text-[7px] uppercase tracking-[0.4em] font-black mt-1">Vision Engine</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
            <button 
              onClick={skipToWatching}
              className="px-10 py-4 bg-white text-black rounded-xl font-black text-[10px] uppercase tracking-[0.3em] transition-all hover:bg-zinc-200 active:scale-95 shadow-2xl flex items-center gap-3"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              START WATCHING
            </button>

            <button 
              onClick={() => setShowLoginModal(true)}
              className="px-10 py-4 bg-white/5 border border-white/10 text-white rounded-xl font-black text-[10px] uppercase tracking-[0.3em] hover:bg-white/10 transition-all flex items-center gap-3"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
              UPLOAD TRAILER
            </button>
          </div>
        </div>
      </main>

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-3xl animate-in fade-in duration-300">
          <div className="max-w-md w-full glass p-10 rounded-[2.5rem] border-white/10 shadow-2xl relative">
            <button 
              onClick={() => setShowLoginModal(false)}
              className="absolute top-6 right-6 text-zinc-600 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            <div className="text-center mb-8">
              <h3 className="text-lg font-black uppercase tracking-[0.3em] mb-2">MEMBER ACCESS</h3>
              <p className="text-zinc-500 text-[9px] font-bold uppercase tracking-widest leading-loose">Enter identity to sync preferences</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[8px] font-black text-zinc-700 uppercase tracking-[0.3em] mb-2 ml-1">Identity (Email)</label>
                <input
                  type="email"
                  required
                  className="w-full bg-white/5 border border-white/5 rounded-xl px-5 py-4 text-xs text-white focus:outline-none focus:ring-1 focus:ring-red-600 transition-all placeholder:text-zinc-800"
                  placeholder="agent@movietube.app"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[8px] font-black text-zinc-700 uppercase tracking-[0.3em] mb-2 ml-1">Secure Code</label>
                <input
                  type="password"
                  required
                  className="w-full bg-white/5 border border-white/5 rounded-xl px-5 py-4 text-xs text-white focus:outline-none focus:ring-1 focus:ring-red-600 transition-all placeholder:text-zinc-800"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              
              <button
                type="submit"
                className="w-full bg-white text-black font-black uppercase tracking-[0.3em] text-[9px] py-5 rounded-xl transition-all hover:bg-zinc-200 active:scale-95 shadow-2xl mt-4"
              >
                AUTHENTICATE
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <footer className="relative z-10 px-10 py-8 flex justify-between items-center opacity-20">
        <span className="text-[8px] font-black uppercase tracking-[0.3em]">© 2025 MOVIE TUBE</span>
        <div className="flex gap-8 text-[8px] font-black uppercase tracking-[0.3em]">
          <span className="cursor-pointer hover:text-white transition-colors">Privacy</span>
          <span className="cursor-pointer hover:text-white transition-colors">Terms</span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
