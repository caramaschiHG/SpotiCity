import type {
    SpotifyArtist,
    SpotifyTrack,
    BuildingData,
} from "@/lib/types";
import { DISTRICTS } from "@/lib/city/constants";

/* ===== Genre → Color Map ===== */
const GENRE_COLORS: Record<string, string> = {
    pop: "#FF1493",
    rock: "#FF4500",
    "hip hop": "#8B00FF",
    rap: "#8B00FF",
    electronic: "#00FFFF",
    edm: "#00FFFF",
    dance: "#00FFFF",
    "r&b": "#FFD700",
    soul: "#FFD700",
    jazz: "#DAA520",
    classical: "#F5F5DC",
    latin: "#FF6347",
    reggaeton: "#FF6347",
    sertanejo: "#DEB887",
    metal: "#2F4F4F",
    punk: "#DC143C",
    indie: "#98FB98",
    alternative: "#90EE90",
    "k-pop": "#FF69B4",
    country: "#DEB887",
    folk: "#8FBC8F",
    blues: "#4169E1",
    funk: "#FF8C00",
    mpb: "#FFB347",
    pagode: "#FFA07A",
    samba: "#FF7F50",
};

const DEFAULT_COLOR = "#6366f1"; // indigo fallback

/* ===== Helpers ===== */
function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function getDistrictPosition(genre: string): { x: number; z: number } {
    const normalized = genre.toLowerCase();
    const district =
        DISTRICTS.find(
            (d) => normalized.includes(d.genre) || d.genre.includes(normalized)
        ) ?? DISTRICTS[0]; // fallback: POP

    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * (district.radius - 20);
    return {
        x: district.x + Math.cos(angle) * r,
        z: district.z + Math.sin(angle) * r,
    };
}

function getDominantGenre(artists: SpotifyArtist[]): string {
    const genreCount: Record<string, number> = {};
    for (const artist of artists) {
        if (!artist.genres || !Array.isArray(artist.genres)) continue;
        for (const genre of artist.genres) {
            const normalized = genre.toLowerCase();
            genreCount[normalized] = (genreCount[normalized] || 0) + 1;
        }
    }

    let topGenre = "pop";
    let topCount = 0;
    for (const [genre, count] of Object.entries(genreCount)) {
        if (count > topCount) {
            topGenre = genre;
            topCount = count;
        }
    }

    // Deterministic fallback if API returned 0 genres for all top artists
    if (topCount === 0 && artists.length > 0) {
        const seed = artists[0].name;
        let hash = 0;
        for (let i = 0; i < seed.length; i++) {
            hash = seed.charCodeAt(i) + ((hash << 5) - hash);
        }
        hash = Math.abs(hash);
        const fallbackGenres = ["rock", "hip hop", "electronic", "indie", "r&b", "lo-fi", "jazz", "house"];
        topGenre = fallbackGenres[hash % fallbackGenres.length];
    }

    return topGenre;
}

function getColorForGenre(genre: string): string {
    // Try exact match first
    if (GENRE_COLORS[genre]) return GENRE_COLORS[genre];

    // Try partial match
    for (const [key, color] of Object.entries(GENRE_COLORS)) {
        if (genre.includes(key) || key.includes(genre)) return color;
    }

    return DEFAULT_COLOR;
}

/* ===== Main Mapper ===== */
export function mapSpotifyToBuilding(
    userId: string,
    displayName: string,
    avatarUrl: string,
    topTracks: SpotifyTrack[],
    topArtists: SpotifyArtist[],
    playlistCount = 0
): BuildingData {
    // Height from popularity sum
    const popularitySum = topTracks.reduce((acc, t) => acc + t.popularity, 0);
    const height = clamp(Math.floor(popularitySum / 50), 8, 80);

    // Genre analysis
    const dominantGenre = getDominantGenre(topArtists);
    const width = clamp(Math.ceil(playlistCount * 0.5), 1, 5);

    // Color from genre
    const color = getColorForGenre(dominantGenre);

    // Window density from unique artists
    const uniqueArtists = new Set(topTracks.flatMap((t) => t.artists.map((a) => a.id)));
    const windowDensity = clamp(uniqueArtists.size / 10, 0.3, 1.0);

    // Average energy from popularity (proxy without audio features)
    const avgPopularity = topTracks.length > 0
        ? topTracks.reduce((acc, t) => acc + t.popularity, 0) / topTracks.length
        : 50;
    const emissiveIntensity = clamp(avgPopularity / 100, 0.2, 0.9);

    // Top 3 artists
    const neonLabels = topArtists.slice(0, 3).map((a) => a.name);

    // Position within genre district
    const { x: positionX, z: positionZ } = getDistrictPosition(dominantGenre);

    return {
        userId,
        displayName,
        avatarUrl,
        height,
        width,
        color,
        genre: dominantGenre,
        windowDensity,
        emissiveIntensity,
        neonLabels,
        positionX,
        positionZ,
    };
}

export { GENRE_COLORS, getColorForGenre, getDominantGenre };
