export interface Coordinates {
  lat: number;
  lng: number;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
      reviewSnippets?: {
        content: string;
        author?: string;
      }[];
    };
  };
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  isLoading?: boolean;
  groundingChunks?: GroundingChunk[];
}

export enum ChatMode {
  GEO_EXPERT = 'geo_expert',
  PRO_CHAT = 'pro_chat'
}

export interface RouteStep {
  instruction: string;
  distance: number; // meters
  duration: number; // seconds
}

export interface RouteData {
  coordinates: [number, number][]; // Array of [lat, lng]
  duration: number; // in seconds
  distance: number; // in meters
  summary: string;
  steps: RouteStep[];
}

export type PlaceCategory = 'All' | 'Restaurant' | 'Cafe' | 'Park' | 'Hotel' | 'Attraction';
export type MinRating = 'Any' | '4.0' | '4.5';

export interface SearchFilters {
  category: PlaceCategory;
  rating: MinRating;
}
