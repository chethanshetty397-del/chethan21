
export interface User {
  id: string;
  email: string;
  name: string;
}

export interface ShopOption {
  storeName: string;
  price: string;
  url: string;
  isBestValue?: boolean;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  price: string; // Base/Reference price
  qualityRating: 'Premium' | 'High Quality' | 'Budget Friendly' | 'Best Value';
  options: ShopOption[];
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface VideoItem {
  id: string;
  title: string;
  thumbnail: string;
  url: string;
  author: string;
  views: string;
  timestamp: string;
  channelAvatar: string;
  category: string;
  duration: string;
}

export enum View {
  LOGIN,
  DASHBOARD,
  PLAYER
}
