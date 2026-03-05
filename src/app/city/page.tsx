"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import { useCityStore } from "@/lib/store";
import type { BuildingData } from "@/lib/types";

// Dynamic import for CityScene — R3F must load client-side only
const CityScene = dynamic(() => import("@/components/city/CityScene"), {
    ssr: false,
    loading: () => (
        <div className="w-full h-full flex items-center justify-center bg-city-bg">
            <div className="text-center">
                <div className="text-4xl mb-4 animate-pulse">🏙️</div>
                <div className="text-white/60 text-sm">Construindo a cidade...</div>
                <div className="w-48 h-1 bg-white/10 rounded-full mt-4 overflow-hidden">
                    <div className="h-full w-1/2 bg-spotify-green rounded-full skeleton" />
                </div>
            </div>
        </div>
    ),
});

export default function CityPage() {
    const setBuildings = useCityStore((s) => s.setBuildings);
    const setMyBuilding = useCityStore((s) => s.setMyBuilding);
    const updateNowPlaying = useCityStore((s) => s.updateNowPlaying);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadCity() {
            const supabase = createClient();

            // Get current user
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                // Not logged in — redirect to home
                window.location.href = "/";
                return;
            }

            // Fetch all profiles with building data
            const { data: profiles } = await supabase
                .from("profiles")
                .select("*")
                .not("building_data", "is", null);

            if (profiles) {
                const buildings: BuildingData[] = profiles.map((p) => {
                    const bd = p.building_data as BuildingData;
                    return {
                        ...bd,
                        userId: p.id,
                        displayName: p.display_name || "Anonymous",
                        avatarUrl: p.avatar_url || "",
                        positionX: p.position_x ?? bd.positionX,
                        positionZ: p.position_z ?? bd.positionZ,
                    };
                });

                setBuildings(buildings);

                const mine = buildings.find((b) => b.userId === user.id);
                if (mine) setMyBuilding(mine);
            }

            // Load initial now_playing state (users already playing before we connected)
            const { data: initialNowPlaying } = await supabase
                .from("now_playing")
                .select("*")
                .eq("is_playing", true);

            if (initialNowPlaying) {
                for (const row of initialNowPlaying) {
                    updateNowPlaying(row.user_id, {
                        userId: row.user_id,
                        trackName: row.track_name || "",
                        artistName: row.artist_name || "",
                        albumArtUrl: row.album_art_url || "",
                        bpm: row.bpm || 120,
                        energy: row.energy || 0.5,
                        isPlaying: row.is_playing || false,
                        genre: row.genre || "",
                    });
                }
            }

            // Subscribe to now_playing realtime
            const channel = supabase
                .channel("now_playing")
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "now_playing",
                    },
                    (payload) => {
                        const row = payload.new as Record<string, unknown>;
                        if (row && row.user_id) {
                            updateNowPlaying(row.user_id as string, {
                                userId: row.user_id as string,
                                trackName: (row.track_name as string) || "",
                                artistName: (row.artist_name as string) || "",
                                albumArtUrl: (row.album_art_url as string) || "",
                                bpm: (row.bpm as number) || 120,
                                energy: (row.energy as number) || 0.5,
                                isPlaying: (row.is_playing as boolean) || false,
                                genre: (row.genre as string) || "",
                            });
                        }
                    }
                )
                .subscribe();

            setLoading(false);

            // Poll currently playing every 15s via server-side API route
            // (handles token persistence + refresh, not dependent on provider_token in cookie)
            const pollInterval = setInterval(async () => {
                try {
                    const res = await fetch("/api/spotify/now-playing");
                    if (!res.ok) {
                        if (res.status === 401 || res.status === 404) {
                            clearInterval(pollInterval);
                        }
                        return;
                    }
                    const data = await res.json();
                    if (data.has_token === false) {
                        clearInterval(pollInterval);
                    }
                    // The API route upserts to DB which triggers Realtime
                    // — we don't need to do anything else here
                } catch {
                    // Polling error — ignore
                }
            }, 15000);

            // Also poll immediately on load
            fetch("/api/spotify/now-playing").then(async (res) => {
                if (!res.ok && (res.status === 401 || res.status === 404)) {
                    clearInterval(pollInterval);
                } else if (res.ok) {
                    const data = await res.json();
                    if (data.has_token === false) {
                        clearInterval(pollInterval);
                    }
                }
            }).catch(() => { });

            return () => {
                channel.unsubscribe();
                clearInterval(pollInterval);
            };
        }

        loadCity();
    }, [setBuildings, setMyBuilding, updateNowPlaying]);

    if (loading) {
        return (
            <div className="w-full h-screen flex items-center justify-center bg-city-bg">
                <div className="text-center">
                    <div className="text-5xl mb-4 animate-pulse">🏙️</div>
                    <div className="text-white/60">Carregando a cidade...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-screen relative">
            <CityScene />

            {/* Crosshair - Center of screen for aiming */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
                <div className="relative w-12 h-12">
                    <div className="absolute top-1/2 left-1/2 w-1.5 h-1.5 bg-white/80 rounded-full transform -translate-x-1/2 -translate-y-1/2 shadow-[0_0_4px_rgba(0,0,0,0.8)]" />
                    <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white/40 transform -translate-y-1/2" />
                    <div className="absolute top-0 left-1/2 w-[1px] h-full bg-white/40 transform -translate-x-1/2" />
                    <div className="absolute inset-0 border border-white/30 rounded-full" />
                </div>
            </div>

            {/* Click helper text */}
            <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 pointer-events-none z-10">
                <div className="text-white/60 text-xs bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-sm">
                    Clique nos prédios para ver detalhes
                </div>
            </div>
        </div>
    );
}
