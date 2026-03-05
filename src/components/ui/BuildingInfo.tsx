"use client";

import { useMemo } from "react";
import type { BuildingData, NowPlayingData } from "@/lib/types";
import { DISTRICTS, getDistrictAtPosition } from "@/lib/city/constants";
import { getColorForGenre } from "@/lib/spotify/buildingMapper";

interface BuildingInfoProps {
    building: BuildingData;
    nowPlaying: NowPlayingData | null;
    onClose: () => void;
    onFlyTo: () => void;
}

export default function BuildingInfo({
    building,
    nowPlaying,
    onClose,
    onFlyTo,
}: BuildingInfoProps) {
    const district = useMemo(() =>
        getDistrictAtPosition(building.positionX, building.positionZ),
        [building.positionX, building.positionZ]
    );

    // Format listening hours
    const listeningHours = Math.floor((building.height / 2) * 10);

    // Determine building tier based on height
    const getTier = (height: number): { name: string; icon: string } => {
        if (height > 80) return { name: "MEGASTRUCTURE", icon: "🏙️" };
        if (height > 50) return { name: "TOWER", icon: "🏢" };
        if (height > 30) return { name: "BUILDING", icon: "🏠" };
        return { name: "STUDIO", icon: "🎵" };
    };

    const tier = getTier(building.height);
    const isPlaying = nowPlaying?.isPlaying ?? false;

    // Dynamically change UI color AND genre to match currently playing track!
    const displayGenre = (isPlaying && nowPlaying?.genre) ? nowPlaying.genre : building.genre;
    const displayColor = (isPlaying && nowPlaying?.genre) ? getColorForGenre(nowPlaying.genre) : building.color;

    return (
        <div
            className="hud-overlay top-4 right-4 w-80 animate-slide-in"
            style={{
                zIndex: 100,
            }}
        >
            <div
                className="rounded-xl overflow-hidden border transition-colors duration-500"
                style={{
                    background: `linear-gradient(135deg, ${displayColor}11 0%, #0a0a10 50%, #050508 100%)`,
                    borderColor: `${displayColor}44`,
                    boxShadow: `0 0 30px ${displayColor}22`,
                }}
            >
                {/* Header */}
                <div
                    className="px-4 py-3 border-b flex items-center justify-between transition-colors duration-500"
                    style={{ borderColor: `${displayColor}33` }}
                >
                    <div className="flex items-center gap-2">
                        <span className="text-xl">{tier.icon}</span>
                        <div>
                            <div className="text-xs font-bold tracking-wider transition-colors duration-500" style={{ color: displayColor }}>
                                {tier.name}
                            </div>
                            <div className="text-white font-bold">
                                @{building.displayName.split(" ")[0].toLowerCase()}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors text-white/60 hover:text-white"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="p-4 space-y-4">
                    {/* Now Playing */}
                    {nowPlaying && (
                        <div
                            className="rounded-lg p-3 border transition-colors duration-500"
                            style={{
                                background: isPlaying ? `${displayColor}15` : "#ffffff08",
                                borderColor: isPlaying ? `${displayColor}44` : "#ffffff15",
                            }}
                        >
                            <div className="flex items-start gap-3">
                                {nowPlaying.albumArtUrl ? (
                                    <img
                                        src={nowPlaying.albumArtUrl}
                                        alt={nowPlaying.trackName}
                                        className="w-14 h-14 rounded-lg object-cover transition-shadow duration-500"
                                        style={{
                                            boxShadow: isPlaying ? `0 0 15px ${displayColor}66` : "none",
                                        }}
                                    />
                                ) : (
                                    <div
                                        className="w-14 h-14 rounded-lg flex items-center justify-center transition-colors duration-500"
                                        style={{ backgroundColor: `${displayColor}33` }}
                                    >
                                        <span className="text-2xl">🎵</span>
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        {isPlaying && (
                                            <span className="flex items-center gap-1">
                                                <span
                                                    className="w-2 h-2 rounded-full animate-pulse"
                                                    style={{ backgroundColor: "#00ff00" }}
                                                />
                                                <span className="text-xs text-green-400 font-medium">AO VIVO</span>
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-white font-medium truncate">
                                        {nowPlaying.trackName || "Desconhecida"}
                                    </div>
                                    <div className="text-white/60 text-sm truncate">
                                        {nowPlaying.artistName || "Artista desconhecido"}
                                    </div>
                                </div>
                            </div>

                            {/* BPM indicator */}
                            {isPlaying && nowPlaying.bpm > 0 && (
                                <div className="mt-3 flex items-center gap-3">
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-xs text-white/40">BPM</span>
                                        <span className="text-sm font-bold transition-colors duration-500" style={{ color: displayColor }}>
                                            {Math.round(nowPlaying.bpm)}
                                        </span>
                                    </div>
                                    <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all duration-300"
                                            style={{
                                                width: `${Math.min(100, (nowPlaying.bpm / 200) * 100)}%`,
                                                backgroundColor: displayColor,
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Building Stats */}
                    <div className="grid grid-cols-2 gap-3">
                        <div
                            className="rounded-lg p-3 border"
                            style={{
                                background: "#ffffff08",
                                borderColor: "#ffffff15",
                            }}
                        >
                            <div className="text-xs text-white/40 mb-1">ALTURA</div>
                            <div className="text-xl font-bold transition-colors duration-500" style={{ color: displayColor }}>
                                {Math.round(building.height)}m
                            </div>
                            <div className="text-xs text-white/50">{listeningHours}h ouvidas</div>
                        </div>

                        <div
                            className="rounded-lg p-3 border"
                            style={{
                                background: "#ffffff08",
                                borderColor: "#ffffff15",
                            }}
                        >
                            <div className="text-xs text-white/40 mb-1">LARGURA</div>
                            <div className="text-xl font-bold transition-colors duration-500" style={{ color: displayColor }}>
                                {Math.round(building.width * 3)}m
                            </div>
                            <div className="text-xs text-white/50">{Math.round(building.width * 5)} playlists</div>
                        </div>
                    </div>

                    {/* Genre */}
                    <div className="flex items-center gap-3">
                        <div className="text-xs text-white/40">GÊNERO</div>
                        <div
                            className="px-3 py-1 rounded-full text-xs font-medium transition-colors duration-500"
                            style={{
                                backgroundColor: `${displayColor}33`,
                                color: displayColor,
                                border: `1px solid ${displayColor}55`,
                            }}
                        >
                            {displayGenre?.toUpperCase() || "MIX"}
                        </div>
                    </div>

                    {/* District */}
                    {district && (
                        <div
                            className="flex items-center gap-3 p-3 rounded-lg"
                            style={{
                                background: `${district.color}15`,
                            }}
                        >
                            <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: district.color }}
                            />
                            <div>
                                <div className="text-xs font-medium" style={{ color: district.color }}>
                                    {district.name}
                                </div>
                                <div className="text-xs text-white/50">{district.description}</div>
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                        <button
                            onClick={onFlyTo}
                            className="flex-1 py-2.5 rounded-lg font-medium text-sm transition-all duration-500 hover:scale-105 active:scale-95"
                            style={{
                                backgroundColor: displayColor,
                                color: "#000",
                            }}
                        >
                            ✈️ VOAR ATÉ AQUI
                        </button>
                    </div>
                </div>
            </div>

        </div>
    );
}
