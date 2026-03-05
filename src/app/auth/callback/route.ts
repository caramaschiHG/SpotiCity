import { NextResponse, NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { getTopTracks, getTopArtists, getProfile, getPlaylistCount } from "@/lib/spotify/api";
import { mapSpotifyToBuilding } from "@/lib/spotify/buildingMapper";
import { estimateListeningHours, calculateXPFromHours } from "@/lib/xpSystem";

function getOrigin(request: NextRequest): string {
    if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "localhost:3000";
    const proto = request.headers.get("x-forwarded-proto") ?? "https";
    return `${proto}://${host}`;
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const next = searchParams.get("next") ?? "/city";
    const origin = getOrigin(request);

    try {
    if (code) {
        const redirectSuccess = NextResponse.redirect(new URL(next, origin));

        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() { return request.cookies.getAll(); },
                    setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
                        cookiesToSet.forEach(({ name, value, options }) => {
                            redirectSuccess.cookies.set(name, value, options);
                        });
                    },
                },
            }
        );

        let data;
        let error;

        try {
            const result = await supabase.auth.exchangeCodeForSession(code);
            data = result.data;
            error = result.error;
        } catch (exchangeErr) {
            console.error("Error exchanging code for session:", exchangeErr);
            return NextResponse.redirect(new URL("/?error=exchange_failed", origin));
        }

        if (!error && data?.session) {
            console.log("Session created successfully for user:", data.session.user.id);
            console.log("Provider token present:", !!data.session.provider_token);
            const token = data.session.provider_token;
            let profileName = data.session.user.user_metadata?.full_name || "Misterioso";
            let profileAvatar = data.session.user.user_metadata?.avatar_url || "";
            let building = null;

            if (token) {
                try {
                    // Fetch Spotify data
                    const [profile, topTracks, topArtists, playlistCount] = await Promise.all([
                        getProfile(token),
                        getTopTracks(token),
                        getTopArtists(token),
                        getPlaylistCount(token),
                    ]);

                    profileName = profile.display_name || profileName;
                    profileAvatar = profile.images?.[0]?.url || profileAvatar;

                    // Map to building
                    building = mapSpotifyToBuilding(
                        data.session.user.id,
                        profileName,
                        profileAvatar,
                        topTracks,
                        topArtists,
                        playlistCount
                    );

                    // Calculate listening hours and XP
                    const estimatedHours = estimateListeningHours(
                      topTracks.map(t => ({ duration_ms: t.duration_ms, popularity: t.popularity })),
                      []
                    );
                    const estimatedMinutes = Math.floor(estimatedHours * 60);
                    const initialXP = calculateXPFromHours(estimatedHours);
                    const initialLevel = Math.floor(Math.sqrt(initialXP / 100)) + 1;
                    
                    console.log(`User ${profileName}: ${estimatedHours}h estimated, ${initialXP} XP, Level ${initialLevel}`);

                    // Upsert listening stats using Admin Client to bypass RLS
                    const allGenres = [
                        ...new Set(topArtists.flatMap((a) => a.genres || [])),
                    ];

                    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
                        console.error("SUPABASE_SERVICE_ROLE_KEY is not set!");
                        throw new Error("Server configuration error: Missing service role key");
                    }

                    const adminClient = createAdminClient(
                        process.env.NEXT_PUBLIC_SUPABASE_URL!,
                        process.env.SUPABASE_SERVICE_ROLE_KEY
                    );

                    await adminClient.from("listening_stats").upsert({
                        user_id: data.session.user.id,
                        total_minutes: estimatedMinutes,
                        top_genres: allGenres.slice(0, 20),
                        top_artists: topArtists.slice(0, 10).map((a) => ({
                            id: a.id,
                            name: a.name,
                            genres: a.genres,
                            image: a.images?.[0]?.url,
                        })),
                        top_tracks: topTracks.slice(0, 10).map((t) => ({
                            id: t.id,
                            name: t.name,
                            artist: t.artists[0]?.name,
                            album_art: t.album.images?.[0]?.url,
                            popularity: t.popularity,
                        })),
                        unique_artists: new Set(
                            topTracks.flatMap((t) => t.artists.map((a) => a.id))
                        ).size,
                        updated_at: new Date().toISOString(),
                    });
                } catch (err) {
                    console.error("Error fetching Spotify data:", err);
                    // Building will be set to fallback down below
                }
            } else {
                console.warn("NO PROVIDER TOKEN received from Supabase. Cannot fetch Spotify Top Tracks.");
            }

            // Fallback building if Spotify API failed or token missing
            if (!building) {
                console.log("Creating fallback building for user:", data.session.user.id);
                try {
                    building = mapSpotifyToBuilding(
                        data.session.user.id,
                        profileName,
                        profileAvatar,
                        [],
                        []
                    );
                } catch (fallbackErr) {
                    console.error("Error creating fallback building:", fallbackErr);
                    // Create minimal building manually
                    building = {
                        userId: data.session.user.id,
                        displayName: profileName,
                        avatarUrl: profileAvatar,
                        height: 20,
                        width: 2,
                        color: "#6366f1",
                        genre: "pop",
                        windowDensity: 0.5,
                        emissiveIntensity: 0.5,
                        neonLabels: [],
                        positionX: (Math.random() - 0.5) * 200,
                        positionZ: (Math.random() - 0.5) * 200,
                    };
                }
            }

            // ALWAYS Upsert profile using Admin Client (bypasses missing INSERT RLS policy)
            const adminClient = createAdminClient(
                process.env.NEXT_PUBLIC_SUPABASE_URL!,
                process.env.SUPABASE_SERVICE_ROLE_KEY!
            );

            const { error: profileError } = await adminClient.from("profiles").upsert({
                id: data.session.user.id,
                spotify_id: data.session.user.identities?.[0]?.id || data.session.user.id,
                display_name: profileName,
                avatar_url: profileAvatar,
                position_x: building.positionX,
                position_z: building.positionZ,
                building_data: building,
                spotify_access_token: data.session.provider_token || null,
                spotify_refresh_token: data.session.provider_refresh_token || null,
                spotify_token_expires_at: data.session.provider_token
                    ? new Date(Date.now() + 3600 * 1000).toISOString()
                    : null,
                updated_at: new Date().toISOString(),
            });

            if (profileError) {
                console.error("Error upserting profile:", profileError);
            }

            return redirectSuccess;
        } else if (error) {
            console.error("Auth Exception:", error);
            return NextResponse.redirect(new URL("/?error=exchange_failed", origin));
        }
    }

    // OAuth error — redirect to home
    return NextResponse.redirect(new URL("/?error=auth_failed", origin));
    } catch (globalErr) {
        console.error("Global error in auth callback:", globalErr);
        return NextResponse.redirect(new URL("/?error=server_error", origin));
    }
}
