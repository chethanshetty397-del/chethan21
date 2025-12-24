
import React, { useState, useEffect } from 'react';
import { View, User, VideoItem } from './types';
import Login from './components/Auth';
import Dashboard from './components/Dashboard';
import VideoPlayer from './components/VideoPlayer';

const INITIAL_VIDEOS: VideoItem[] = [
  {
    id: 'v1',
    title: 'Modern Tech Workspace Tour 2024',
    author: 'TechVibe',
    views: '1.2M views',
    timestamp: '2 days ago',
    channelAvatar: 'https://i.pravatar.cc/150?u=techvibe',
    thumbnail: 'https://picsum.photos/seed/tech/800/450',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    category: 'Tech',
    duration: '12:45'
  },
  {
    id: 'v2',
    title: 'Minimalist Streetwear Trends - Summer Edition',
    author: 'StyleGuide',
    views: '850K views',
    timestamp: '5 hours ago',
    channelAvatar: 'https://i.pravatar.cc/150?u=styleguide',
    thumbnail: 'https://picsum.photos/seed/fashion/800/450',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    category: 'Fashion',
    duration: '08:12'
  },
  {
    id: 'v3',
    title: 'The Ultimate Gaming Setup - No Compromise',
    author: 'BattleStation',
    views: '3.4M views',
    timestamp: '1 month ago',
    channelAvatar: 'https://i.pravatar.cc/150?u=battle',
    thumbnail: 'https://picsum.photos/seed/gaming/800/450',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    category: 'Gaming',
    duration: '15:20'
  },
  {
    id: 'v4',
    title: 'Space Odyssey - Official 4K Trailer',
    author: 'CinemaUniverse',
    views: '12M views',
    timestamp: '3 weeks ago',
    channelAvatar: 'https://i.pravatar.cc/150?u=cinema',
    thumbnail: 'https://picsum.photos/seed/space/800/450',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    category: 'Trailers',
    duration: '02:30'
  },
  {
    id: 'v5',
    title: 'Top 10 Coding Tips for 2025',
    author: 'DevMaster',
    views: '45K views',
    timestamp: '1 day ago',
    channelAvatar: 'https://i.pravatar.cc/150?u=dev',
    thumbnail: 'https://picsum.photos/seed/code/800/450',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    category: 'Tech',
    duration: '10:05'
  },
  {
    id: 'v6',
    title: 'Cyberpunk 2077: Phantom Liberty Trailer',
    author: 'GameTrailers',
    views: '5.6M views',
    timestamp: '6 months ago',
    channelAvatar: 'https://i.pravatar.cc/150?u=gametrail',
    thumbnail: 'https://picsum.photos/seed/cyber/800/450',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    category: 'Trailers',
    duration: '03:15'
  }
];

const App: React.FC = () => {
  const [view, setView] = useState<View>(View.LOGIN);
  const [user, setUser] = useState<User | null>(null);
  const [videos, setVideos] = useState<VideoItem[]>(INITIAL_VIDEOS);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('shoplens_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      // We no longer auto-redirect to Dashboard here so the Landing page is always shown on refresh.
    }
  }, []);

  const handleLogin = (userData: User) => {
    setUser(userData);
    localStorage.setItem('shoplens_user', JSON.stringify(userData));
    setView(View.DASHBOARD);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('shoplens_user');
    setView(View.LOGIN);
  };

  const handleSelectVideo = (video: VideoItem) => {
    setSelectedVideo(video);
    setView(View.PLAYER);
  };

  const handleNextVideo = () => {
    if (!selectedVideo) return;
    const currentIndex = videos.findIndex(v => v.id === selectedVideo.id);
    const nextIndex = (currentIndex + 1) % videos.length;
    setSelectedVideo(videos[nextIndex]);
  };

  const handleBackToDashboard = () => {
    setView(View.DASHBOARD);
  };

  return (
    <div className="min-h-screen">
      {view === View.LOGIN && <Login onLogin={handleLogin} />}
      
      {view === View.DASHBOARD && user && (
        <Dashboard 
          user={user} 
          videos={videos}
          setVideos={setVideos}
          onLogout={handleLogout} 
          onSelectVideo={handleSelectVideo} 
        />
      )}

      {view === View.PLAYER && selectedVideo && (
        <VideoPlayer 
          video={selectedVideo} 
          onBack={handleBackToDashboard} 
          onNext={handleNextVideo}
        />
      )}
    </div>
  );
};

export default App;
