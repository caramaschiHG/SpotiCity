"use client";

import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";

export default function HomePage() {
    const [particles, setParticles] = useState<Array<{ left: string, top: string, bg: string, opacity: number, animDur: string, animDel: string }>>([]);

    useEffect(() => {
        setParticles(Array.from({ length: 20 }).map((_, i) => ({
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            bg: ["#FF1493", "#00FFFF", "#8B00FF", "#1db954"][i % 4] as string,
            opacity: 0.3 + Math.random() * 0.4,
            animDur: `${2 + Math.random() * 4}s`,
            animDel: `${Math.random() * 3}s`,
        })));
    }, []);

    const handleLogin = async () => {
        const supabase = createClient();
        await supabase.auth.signInWithOAuth({
            provider: "spotify",
            options: {
                scopes:
                    "user-read-email user-read-private user-read-currently-playing user-top-read user-read-playback-state user-read-recently-played streaming",
                queryParams: {
                    show_dialog: "true",
                },
                redirectTo: `${window.location.origin}/auth/callback`,
            },
        });
    };

    return (
        <div className="min-h-screen bg-city-bg flex flex-col items-center justify-center px-6 relative overflow-hidden">
            {/* Animated background gradient */}
            <div
                className="absolute inset-0 opacity-30"
                style={{
                    background:
                        "radial-gradient(ellipse at 20% 50%, #8B00FF15 0%, transparent 50%), radial-gradient(ellipse at 80% 50%, #1db95415 0%, transparent 50%), radial-gradient(ellipse at 50% 100%, #FF149315 0%, transparent 40%)",
                }}
            />

            {/* Floating particles effect */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {particles.map((p, i) => (
                    <div
                        key={i}
                        className="absolute w-1 h-1 rounded-full"
                        style={{
                            left: p.left,
                            top: p.top,
                            background: p.bg,
                            opacity: p.opacity,
                            animation: `city-breathe ${p.animDur} ease-in-out infinite`,
                            animationDelay: p.animDel,
                        }}
                    />
                ))}
            </div>

            {/* Content */}
            <div className="relative z-10 text-center max-w-lg">
                {/* Logo */}
                <div className="mb-8">
                    <h1 className="text-5xl md:text-7xl font-black tracking-tight">
                        <span className="text-white">Spoti</span>
                        <span className="text-spotify-green neon-text" style={{ color: "#1db954" }}>
                            City
                        </span>
                    </h1>
                    <div className="h-1 w-20 mx-auto mt-3 rounded-full bg-gradient-to-r from-city-neon-pink via-city-neon-violet to-city-neon-cyan" />
                </div>

                {/* Tagline */}
                <p className="text-xl md:text-2xl text-white/80 font-medium mb-3 leading-relaxed">
                    Sua música vira um{" "}
                    <span className="text-city-neon-cyan font-bold">arranha-céu</span>{" "}
                    que pulsa no ritmo.
                </p>
                <p className="text-sm md:text-base text-white/40 mb-10">
                    Voe pela cidade 3D · Descubra os prédios dos seus amigos · Agora no bolso
                </p>

                {/* Login button */}
                <button
                    onClick={handleLogin}
                    className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-2xl font-bold text-lg transition-all duration-300 hover:scale-105 active:scale-95"
                    style={{
                        background: "#1db954",
                        color: "#000",
                        boxShadow: "0 0 30px #1db95440, 0 8px 32px rgba(0,0,0,0.4)",
                    }}
                >
                    <svg
                        viewBox="0 0 24 24"
                        className="w-6 h-6"
                        fill="currentColor"
                    >
                        <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
                    </svg>
                    Entrar com Spotify
                    <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{ background: "linear-gradient(135deg, #1db954 0%, #1ed760 100%)", zIndex: -1 }}
                    />
                </button>

                {/* Features */}
                <div className="mt-16 grid grid-cols-3 gap-4 text-center">
                    {[
                        { icon: "🏙️", label: "Cidade 3D", desc: "Voáveis em tempo real" },
                        { icon: "💓", label: "Pulsa ao vivo", desc: "No ritmo do BPM" },
                        { icon: "📱", label: "No bolso", desc: "PWA instalável" },
                    ].map((f) => (
                        <div key={f.label} className="glass p-4 rounded-xl">
                            <div className="text-2xl mb-2">{f.icon}</div>
                            <div className="text-xs font-semibold text-white/80">{f.label}</div>
                            <div className="text-[10px] text-white/40 mt-1">{f.desc}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div className="absolute bottom-4 text-center text-[10px] text-white/20">
                SpotiCity 2026 · Não afiliado ao Spotify
            </div>
        </div>
    );
}
