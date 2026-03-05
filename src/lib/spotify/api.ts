import type {
    SpotifyTrack,
    SpotifyArtist,
    SpotifyCurrentlyPlaying,
    SpotifyAudioFeatures,
    SpotifyProfile,
} from "@/lib/types";

const SPOTIFY_API = "https://api.spotify.com/v1";

async function spotifyFetch<T>(endpoint: string, token: string): Promise<T> {
    const res = await fetch(`${SPOTIFY_API}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
        throw new Error(`Spotify API error: ${res.status} ${res.statusText}`);
    }
    return res.json();
}

/* ===== User Profile ===== */
export async function getProfile(token: string): Promise<SpotifyProfile> {
    return spotifyFetch<SpotifyProfile>("/me", token);
}

/* ===== Top Tracks ===== */
export async function getTopTracks(
    token: string,
    timeRange: "short_term" | "medium_term" | "long_term" = "medium_term",
    limit = 50
): Promise<SpotifyTrack[]> {
    const data = await spotifyFetch<{ items: SpotifyTrack[] }>(
        `/me/top/tracks?time_range=${timeRange}&limit=${limit}`,
        token
    );
    return data.items;
}

/* ===== Top Artists ===== */
export async function getTopArtists(
    token: string,
    timeRange: "short_term" | "medium_term" | "long_term" = "medium_term",
    limit = 50
): Promise<SpotifyArtist[]> {
    const data = await spotifyFetch<{ items: SpotifyArtist[] }>(
        `/me/top/artists?time_range=${timeRange}&limit=${limit}`,
        token
    );
    return data.items;
}

/* ===== Currently Playing ===== */
export async function getCurrentlyPlaying(
    token: string
): Promise<SpotifyCurrentlyPlaying | null> {
    try {
        const res = await fetch(`${SPOTIFY_API}/me/player/currently-playing`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 204) return null; // Nothing playing
        if (!res.ok) return null;
        return res.json();
    } catch {
        return null;
    }
}

/* ===== Playlist Count ===== */
export async function getPlaylistCount(token: string): Promise<number> {
    const data = await spotifyFetch<{ total: number }>(
        "/me/playlists?limit=1",
        token
    );
    return data.total ?? 0;
}

/* ===== Audio Features (BPM, Energy, etc.) ===== */
export async function getAudioFeatures(
    token: string,
    trackIds: string[]
): Promise<SpotifyAudioFeatures[]> {
    if (trackIds.length === 0) return [];
    const ids = trackIds.slice(0, 100).join(",");
    const data = await spotifyFetch<{ audio_features: SpotifyAudioFeatures[] }>(
        `/audio-features?ids=${ids}`,
        token
    );
    return data.audio_features.filter(Boolean);
}
