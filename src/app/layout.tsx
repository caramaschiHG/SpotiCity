import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "SpotiCity — Sua música vira um arranha-céu",
    description:
        "Seu Spotify vira um arranha-céu cyberpunk que pulsa no ritmo da sua música. Voe pela cidade 3D e descubra os prédios dos seus amigos em tempo real.",
    keywords: ["spotify", "3d", "city", "music", "visualization", "pwa", "cyberpunk", "neon", "git city"],
    openGraph: {
        title: "SpotiCity — Sua música vira um arranha-céu",
        description:
            "Seu Spotify vira um arranha-céu cyberpunk que pulsa no ritmo da sua música.",
        type: "website",
        locale: "pt_BR",
        siteName: "SpotiCity",
    },
    twitter: {
        card: "summary_large_image",
        title: "SpotiCity — Sua música vira um arranha-céu",
        description:
            "Seu Spotify vira um arranha-céu cyberpunk que pulsa no ritmo da sua música.",
    },
    manifest: "/manifest.json",
    appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "SpotiCity",
    },
};

export const viewport: Viewport = {
    themeColor: "#050008",
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="pt-BR">
            <head>
                <link
                    href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800;900&display=swap"
                    rel="stylesheet"
                />
                <link rel="icon" href="/icons/icon-192.png" type="image/png" />
                <link rel="apple-touch-icon" href="/icons/icon-192.png" />
                
                {/* Preload critical assets */}
                <link rel="preconnect" href="https://api.spotify.com" />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            </head>
            <body className="antialiased" style={{ fontFamily: "'JetBrains Mono', 'Inter', monospace" }}>
                {children}
            </body>
        </html>
    );
}
