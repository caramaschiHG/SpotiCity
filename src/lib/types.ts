/* ===== Spotify Types ===== */

export interface SpotifyTrack {
    id: string;
    name: string;
    popularity: number;
    artists: { id: string; name: string }[];
    album: {
        name: string;
        images: { url: string; width: number; height: number }[];
    };
    duration_ms: number;
}

export interface SpotifyArtist {
    id: string;
    name: string;
    genres: string[];
    popularity: number;
    images: { url: string; width: number; height: number }[];
    followers: { total: number };
}

export interface SpotifyCurrentlyPlaying {
    is_playing: boolean;
    item: SpotifyTrack | null;
    progress_ms: number;
}

export interface SpotifyAudioFeatures {
    id: string;
    tempo: number; // BPM
    energy: number; // 0-1
    danceability: number; // 0-1
    valence: number; // 0-1, happiness
    loudness: number;
}

export interface SpotifyProfile {
    id: string;
    display_name: string;
    email: string;
    images: { url: string }[];
    followers: { total: number };
    country: string;
}

/* ===== City / Building Types ===== */

export interface BuildingData {
    userId: string;
    displayName: string;
    avatarUrl: string;
    height: number; // 5-80
    width: number; // 1-5
    color: string; // hex from genre
    genre: string;
    windowDensity: number;
    emissiveIntensity: number;
    neonLabels: string[]; // top 3 artist names
    positionX: number;
    positionZ: number;
}

export interface NowPlayingData {
    userId: string;
    trackName: string;
    artistName: string;
    albumArtUrl: string;
    bpm: number;
    energy: number;
    isPlaying: boolean;
    genre: string;
}

export type DeviceType = "mobile" | "tablet" | "desktop";

export interface CityState {
    buildings: BuildingData[];
    selectedBuilding: BuildingData | null;
    myBuilding: BuildingData | null;
    nowPlaying: Map<string, NowPlayingData>;
    setBuildings: (b: BuildingData[]) => void;
    selectBuilding: (b: BuildingData | null) => void;
    setMyBuilding: (b: BuildingData) => void;
    updateNowPlaying: (userId: string, data: NowPlayingData) => void;
}
