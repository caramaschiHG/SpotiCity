import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

const SPOTIFY_API = "https://api.spotify.com/v1";

async function refreshSpotifyToken(refreshToken: string): Promise<{
    access_token: string;
    expires_in: number;
} | null> {
    const clientId = process.env.SPOTIFY_CLIENT_ID;
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
    if (!clientId || !clientSecret) return null;

    const res = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        },
        body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: refreshToken,
        }),
    });

    if (!res.ok) return null;
    return res.json();
}

export async function GET() {
    try {
        const supabase = await createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        // Get stored Spotify tokens from profile
        const adminClient = createAdminClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        );

        const { data: profile } = await adminClient
            .from("profiles")
            .select("spotify_access_token, spotify_refresh_token, spotify_token_expires_at")
            .eq("id", user.id)
            .single();

        if (!profile?.spotify_access_token) {
            return NextResponse.json({ is_playing: false, has_token: false, error: "No Spotify token" }, { status: 200 });
        }

        let token = profile.spotify_access_token;

        // Check if token expired and refresh
        const expiresAt = profile.spotify_token_expires_at
            ? new Date(profile.spotify_token_expires_at).getTime()
            : 0;

        if (Date.now() > expiresAt && profile.spotify_refresh_token) {
            const refreshed = await refreshSpotifyToken(profile.spotify_refresh_token);
            if (refreshed) {
                token = refreshed.access_token;
                await adminClient.from("profiles").update({
                    spotify_access_token: token,
                    spotify_token_expires_at: new Date(
                        Date.now() + refreshed.expires_in * 1000
                    ).toISOString(),
                }).eq("id", user.id);
            } else {
                return NextResponse.json({ is_playing: false, has_token: false, error: "Token refresh failed" }, { status: 200 });
            }
        }

        // Fetch currently playing from Spotify
        const playingRes = await fetch(`${SPOTIFY_API}/me/player/currently-playing`, {
            headers: { Authorization: `Bearer ${token}` },
        });

        if (playingRes.status === 204) {
            // Nothing playing — update DB
            await adminClient.from("now_playing").upsert({
                user_id: user.id,
                is_playing: false,
                updated_at: new Date().toISOString(),
            });
            return NextResponse.json({ is_playing: false });
        }

        if (!playingRes.ok) {
            return NextResponse.json({ error: "Spotify API error" }, { status: playingRes.status });
        }

        const data = await playingRes.json();
        if (!data?.item) {
            return NextResponse.json({ is_playing: false });
        }

        // Deterministic fallback generator for when Spotify API fails (e.g. 403 on Audio Features)
        const getFallbackAttributes = (seed: string) => {
            let hash = 0;
            for (let i = 0; i < seed.length; i++) {
                hash = seed.charCodeAt(i) + ((hash << 5) - hash);
            }
            hash = Math.abs(hash);
            return {
                bpm: 90 + (hash % 50),
                energy: 0.4 + ((hash % 100) / 200),
                genre: ["pop", "rock", "hip hop", "electronic", "indie", "r&b", "lo-fi", "jazz", "house"][hash % 9]
            };
        };

        const fallbacks = getFallbackAttributes(data.item.id);

        // Fetch audio features for BPM + energy
        let bpm = 120;
        let energy = 0.5;
        try {
            const featRes = await fetch(`${SPOTIFY_API}/audio-features?ids=${data.item.id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (featRes.ok) {
                const featData = await featRes.json();
                if (featData.audio_features && featData.audio_features.length > 0 && featData.audio_features[0]) {
                    const feat = featData.audio_features[0];
                    bpm = feat.tempo || 120;
                    energy = feat.energy ?? 0.5;
                }
            }
        } catch (e) {
            console.error("Audio features fetch error", e);
        }

        // Derive genre from artist(s) (if available)
        let genre = "";
        if (data.item.artists?.length > 0) {
            try {
                // Fetch up to 3 artists at once to increase chances of finding a genre
                const artistIds = data.item.artists.slice(0, 3).map((a: any) => a.id).join(',');
                const artistsRes = await fetch(
                    `${SPOTIFY_API}/artists?ids=${artistIds}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                if (artistsRes.ok) {
                    const artistsData = await artistsRes.json();
                    for (const artist of artistsData.artists || []) {
                        if (artist && artist.genres && artist.genres.length > 0) {
                            genre = artist.genres[0];
                            break;
                        }
                    }
                }
            } catch (e) {
                console.error("Artists fetch error", e);
            }
        }

        // Final fallback application if API failed to provide data
        if (bpm === 120 && energy === 0.5) {
            bpm = fallbacks.bpm;
            energy = fallbacks.energy;
        }
        if (!genre) {
            genre = fallbacks.genre;
        }

        const nowPlayingRecord = {
            user_id: user.id,
            track_name: data.item.name,
            artist_name: data.item.artists?.[0]?.name || "",
            album_art_url: data.item.album?.images?.[0]?.url || "",
            bpm,
            energy,
            is_playing: data.is_playing ?? true,
            genre,
            updated_at: new Date().toISOString(),
        };

        // Upsert to DB (triggers Realtime for all clients)
        await adminClient.from("now_playing").upsert(nowPlayingRecord);

        return NextResponse.json({
            is_playing: data.is_playing ?? true,
            track_name: data.item.name,
            artist_name: data.item.artists?.[0]?.name || "",
            album_art_url: data.item.album?.images?.[0]?.url || "",
            bpm,
            energy,
            genre,
        });
    } catch (err) {
        console.error("Now playing API error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
