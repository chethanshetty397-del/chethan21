
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { VideoItem, Product } from '../types';
import { identifyProductsInFrame } from '../services/geminiService';

interface VideoPlayerProps {
  video: VideoItem;
  onBack: () => void;
  onNext: () => void;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ video, onBack, onNext }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [wasPlayingBeforeDrag, setWasPlayingBeforeDrag] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [showShopResults, setShowShopResults] = useState(false);
  const [videoRect, setVideoRect] = useState({ left: 0, top: 0, width: 0, height: 0 });

  const calculateVideoRect = useCallback(() => {
    if (!videoRef.current) return;
    const v = videoRef.current;
    const container = v.parentElement;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const videoRatio = v.videoWidth / v.videoHeight;
    if (!videoRatio) return;
    
    const containerRatio = containerRect.width / containerRect.height;
    let width, height, left, top;
    
    if (videoRatio > containerRatio) {
      width = containerRect.width;
      height = width / videoRatio;
      left = 0;
      top = (containerRect.height - height) / 2;
    } else {
      height = containerRect.height;
      width = height * videoRatio;
      top = 0;
      left = (containerRect.width - width) / 2;
    }
    
    setVideoRect({ left, top, width, height });
  }, []);

  useEffect(() => {
    window.addEventListener('resize', calculateVideoRect);
    const v = videoRef.current;
    if (v) {
      v.addEventListener('loadedmetadata', calculateVideoRect);
    }
    return () => {
      window.removeEventListener('resize', calculateVideoRect);
      v?.removeEventListener('loadedmetadata', calculateVideoRect);
    };
  }, [calculateVideoRect]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
        // Hide results when playing to focus on the video
        setShowShopResults(false);
        setProducts([]);
        setSelectedProductId(null);
      }
    }
  };

  const scanFrame = async () => {
    // Only scan if video is actually paused and not already scanning
    if (!videoRef.current || !canvasRef.current || isScanning || isPlaying) return;

    setIsScanning(true);
    try {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
      const results = await identifyProductsInFrame(base64);
      
      setProducts(results);
      setShowShopResults(true);
      setTimeout(calculateVideoRect, 50);
    } catch (err) {
      console.error("Auto-Scan failed", err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && !isDragging) {
      setProgress((videoRef.current.currentTime / videoRef.current.duration) * 100);
    }
  };

  const handleScrub = (e: React.MouseEvent | MouseEvent) => {
    if (!progressBarRef.current || !videoRef.current) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const clientX = 'clientX' in e ? e.clientX : (e as any).clientX;
    const p = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    videoRef.current.currentTime = p * videoRef.current.duration;
    setProgress(p * 100);
  };

  const onProgressBarMouseDown = (e: React.MouseEvent) => {
    if (!videoRef.current) return;
    setWasPlayingBeforeDrag(isPlaying);
    setIsDragging(true);
    videoRef.current.pause();
    handleScrub(e);
  };

  useEffect(() => {
    const handleUp = () => {
      if (isDragging) {
        setIsDragging(false);
        if (wasPlayingBeforeDrag) videoRef.current?.play().then(() => setIsPlaying(true));
      }
    };
    window.addEventListener('mouseup', handleUp);
    return () => window.removeEventListener('mouseup', handleUp);
  }, [isDragging, wasPlayingBeforeDrag]);

  const scrollCardIntoView = (productId: string) => {
    const el = document.getElementById(`card-${productId}`);
    if (el && scrollContainerRef.current) {
        const container = scrollContainerRef.current;
        const scrollLeft = el.offsetLeft - container.offsetLeft - 24;
        container.scrollTo({ left: scrollLeft, behavior: 'smooth' });
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-black text-white font-inter overflow-x-hidden">
      {/* Immersive Header */}
      <header className="flex items-center justify-between px-8 h-16 shrink-0 bg-black z-50">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-all active:scale-90">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          </button>
          <div className="flex items-center gap-2">
             <div className="w-8 h-8 brand-gradient rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
             </div>
             <span className="text-sm font-black tracking-tight uppercase">MOVIE TUBE</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-800 border border-white/10">
             <img src={video.channelAvatar} className="w-full h-full object-cover" alt="" />
           </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto no-scrollbar pb-24">
        <div className="max-w-4xl mx-auto px-6">
          
          {/* Focused Video Section */}
          <div className="relative aspect-video w-full bg-zinc-900 rounded-3xl overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] group border border-white/5 mx-auto">
            <video
              ref={videoRef}
              src={video.url}
              className="w-full h-full object-contain cursor-pointer"
              onTimeUpdate={handleTimeUpdate}
              onClick={togglePlay}
              onPause={scanFrame}
              crossOrigin="anonymous"
              playsInline
            />

            {/* Auto-Discovery Badge */}
            <div className="absolute top-4 left-4 z-40 flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
              <div className={`w-1.5 h-1.5 rounded-full ${isScanning ? 'bg-red-600 animate-pulse' : 'bg-green-500'}`}></div>
              <span className="text-[7px] font-black uppercase tracking-widest text-white/70">AI Discovery {isScanning ? 'Working' : 'Ready'}</span>
            </div>

            {/* Custom Immersive Controls */}
            <div className={`absolute bottom-0 left-0 right-0 p-6 pt-16 bg-gradient-to-t from-black via-black/40 to-transparent transition-opacity duration-500 ${isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'}`}>
              <div 
                ref={progressBarRef} 
                onMouseDown={onProgressBarMouseDown} 
                className="h-1 bg-white/10 w-full mb-4 cursor-pointer relative group/bar rounded-full"
              >
                <div className="absolute h-full bg-red-600 rounded-full" style={{ width: `${progress}%` }}>
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full scale-0 group-hover/bar:scale-100 transition-transform shadow-2xl"></div>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <button onClick={togglePlay} className="hover:scale-110 transition-transform active:scale-90 text-white">
                    {isPlaying ? (
                      <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                    ) : (
                      <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    )}
                  </button>
                  <div className="text-sm font-black tracking-widest tabular-nums text-white/70">
                    {Math.floor(videoRef.current?.currentTime || 0)}:00 <span className="text-white/20">/</span> {video.duration}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                   <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[7px] font-black uppercase tracking-widest text-zinc-500">
                     Paused to Scan
                   </div>
                   <button className="hover:text-red-600 transition-colors p-1.5"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg></button>
                </div>
              </div>
            </div>

            {/* AI Bounding Boxes */}
            {showShopResults && !isPlaying && (
              <div 
                className="absolute pointer-events-none z-30"
                style={{ left: videoRect.left, top: videoRect.top, width: videoRect.width, height: videoRect.height }}
              >
                {products.map((p) => (
                  <div
                    key={p.id}
                    className={`absolute border-2 rounded-xl cursor-pointer pointer-events-auto transition-all duration-500 ${
                      selectedProductId === p.id 
                      ? 'border-red-600 bg-red-600/10 shadow-[0_0_20px_rgba(255,0,0,0.3)]' 
                      : 'border-white/10 bg-white/5 hover:border-white/40'
                    }`}
                    style={{ 
                      left: `${p.boundingBox?.x}%`, 
                      top: `${p.boundingBox?.y}%`, 
                      width: `${p.boundingBox?.width}%`, 
                      height: `${p.boundingBox?.height}%` 
                    }}
                    onClick={() => {
                      setSelectedProductId(p.id);
                      scrollCardIntoView(p.id);
                    }}
                  />
                ))}
              </div>
            )}

            {/* Scanning Overlay */}
            {isScanning && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-[100] backdrop-blur-sm transition-all animate-in fade-in">
                 <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                    <div className="text-center">
                      <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-red-600 mb-1">AI Detecting Scene...</h4>
                    </div>
                 </div>
              </div>
            )}
          </div>

          {/* Metadata Section */}
          <div className="mt-8 mb-10">
            <h1 className="text-2xl font-black leading-tight tracking-tight mb-2">{video.title}</h1>
            <div className="flex items-center gap-4 text-zinc-500 font-black uppercase text-[8px] tracking-widest">
              <span>{video.views}</span>
              <span className="w-0.5 h-0.5 bg-zinc-800 rounded-full"></span>
              <span>{video.timestamp}</span>
              <span className="w-0.5 h-0.5 bg-zinc-800 rounded-full"></span>
              <span className="text-zinc-400">@{video.author}</span>
            </div>
          </div>

          {/* Detected Products Section */}
          {showShopResults && products.length > 0 && (
            <div className="animate-in fade-in slide-in-from-bottom-6 duration-500 overflow-visible">
              <div className="flex items-center justify-between mb-6 border-b border-white/5 pb-5">
                <div className="flex items-center gap-3">
                  <div className="w-1 h-5 brand-gradient rounded-full"></div>
                  <h3 className="text-sm font-black uppercase tracking-[0.2em] text-white">Discovery Results</h3>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[7px] font-black text-zinc-500 uppercase tracking-widest">{products.length} Items found</span>
                </div>
              </div>

              {/* Horizontal Product List */}
              <div 
                ref={scrollContainerRef}
                className="flex gap-4 overflow-x-auto no-scrollbar pb-6 -mx-6 px-6 snap-x"
              >
                {products.map((p) => (
                  <div 
                    key={p.id} 
                    id={`card-${p.id}`}
                    className={`snap-start shrink-0 w-72 group p-5 rounded-[1.5rem] border transition-all duration-300 cursor-pointer ${
                      selectedProductId === p.id 
                      ? 'bg-red-600/10 border-red-600 shadow-xl scale-[1.02]' 
                      : 'bg-zinc-900/40 border-white/5 hover:border-zinc-800 hover:bg-zinc-900/60'
                    }`}
                    onClick={() => setSelectedProductId(p.id)}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="max-w-[70%]">
                        <h4 className="font-black text-base tracking-tight mb-1 group-hover:text-red-600 transition-colors line-clamp-1">{p.name}</h4>
                        <div className="flex gap-2 items-center">
                            <span className={`text-[6px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md ${
                            p.qualityRating?.includes('Premium') || p.qualityRating?.includes('Must Visit') ? 'bg-amber-500 text-black' : 'bg-red-600 text-white'
                            }`}>
                            {p.qualityRating}
                            </span>
                            <span className="text-[7px] text-zinc-600 font-bold uppercase tracking-widest">{p.category}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-base font-black text-white">{p.price}</span>
                      </div>
                    </div>

                    <p className="text-[10px] text-zinc-500 mb-5 font-medium leading-relaxed line-clamp-2">{p.description}</p>
                    
                    <div className="space-y-1.5">
                      {p.options.slice(0, 3).map((opt, i) => (
                        <a 
                          key={i} 
                          href={opt.url} 
                          target="_blank" 
                          rel="noreferrer" 
                          className={`flex items-center justify-between p-3 rounded-xl text-[9px] transition-all ${
                            opt.isBestValue 
                            ? 'bg-red-600 text-white font-black shadow-md hover:bg-red-500' 
                            : 'bg-black/30 hover:bg-white/5 text-zinc-400 font-bold border border-white/5'
                          }`}
                          onClick={e => e.stopPropagation()}
                        >
                          <span className="uppercase tracking-[0.1em]">{opt.storeName}</span>
                          <div className="flex items-center gap-2">
                            {opt.isBestValue && <span className="text-[6px] bg-white text-red-600 px-1 py-0.2 rounded font-black uppercase tracking-tighter">Best Deal</span>}
                            <span className="font-black tabular-nums">{opt.price}</span>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="w-6 shrink-0" />
              </div>
            </div>
          )}

          {/* Placeholder/Instructional View */}
          {!showShopResults && !isScanning && (
            <div className="mt-12 py-12 text-center border border-dashed border-white/5 rounded-[2.5rem] opacity-30 flex flex-col items-center animate-in fade-in duration-700">
               <svg className="w-10 h-10 mb-3 text-zinc-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
               <h3 className="text-xs font-black uppercase tracking-[0.3em] mb-2">Discovery Passive</h3>
               <p className="text-[8px] font-bold uppercase tracking-widest">Pause the video at any moment to automatically detect items & places</p>
            </div>
          )}
        </div>
      </main>

      <canvas ref={canvasRef} className="hidden" />
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default VideoPlayer;
