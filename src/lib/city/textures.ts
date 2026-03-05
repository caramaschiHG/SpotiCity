/**
 * Advanced texture generation for cyberpunk buildings
 * Creates pixel-art style window atlases with animated effects
 */
import * as THREE from "three";

export interface WindowAtlasConfig {
    litColors: string[];
    offColor: string;
    faceColor: string;
    glowIntensity: number;
}

/**
 * Create a window atlas texture with pixel-art style
 * This creates a texture atlas with multiple window patterns
 * for efficient GPU rendering
 */
export function createWindowAtlas(config: WindowAtlasConfig): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    const ATLAS_SIZE = 2048;
    const WINDOW_SIZE = 16;
    const GAP = 2;
    const TOTAL_SIZE = WINDOW_SIZE + GAP;
    
    canvas.width = ATLAS_SIZE;
    canvas.height = ATLAS_SIZE;
    const ctx = canvas.getContext("2d")!;
    
    // Fill background with building face color
    ctx.fillStyle = config.faceColor;
    ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);
    
    const cols = Math.floor(ATLAS_SIZE / TOTAL_SIZE);
    const rows = Math.floor(ATLAS_SIZE / TOTAL_SIZE);
    
    // Generate different window patterns
    for (let row = 0; row < rows; row++) {
        // Each row has a different "lit ratio" (how many windows are on)
        const litRatio = 0.1 + (row / rows) * 0.8;
        
        for (let col = 0; col < cols; col++) {
            const x = col * TOTAL_SIZE + GAP/2;
            const y = row * TOTAL_SIZE + GAP/2;
            
            // Determine if window is lit based on pattern
            const isLit = Math.random() < litRatio;
            
            if (isLit) {
                // Pick a color from the lit colors
                const colorIndex = Math.floor(Math.random() * config.litColors.length);
                const baseColor = config.litColors[colorIndex];
                
                // Draw window with inner glow effect
                const gradient = ctx.createRadialGradient(
                    x + WINDOW_SIZE/2, y + WINDOW_SIZE/2, 1,
                    x + WINDOW_SIZE/2, y + WINDOW_SIZE/2, WINDOW_SIZE/2
                );
                gradient.addColorStop(0, baseColor);
                gradient.addColorStop(0.7, baseColor + "cc");
                gradient.addColorStop(1, baseColor + "66");
                
                ctx.fillStyle = gradient;
                ctx.fillRect(x, y, WINDOW_SIZE, WINDOW_SIZE);
                
                // Add pixel-art cross detail
                ctx.fillStyle = baseColor + "44";
                ctx.fillRect(x + WINDOW_SIZE/2 - 1, y, 2, WINDOW_SIZE);
                ctx.fillRect(x, y + WINDOW_SIZE/2 - 1, WINDOW_SIZE, 2);
            } else {
                // Dark/off window
                ctx.fillStyle = config.offColor;
                ctx.fillRect(x, y, WINDOW_SIZE, WINDOW_SIZE);
                
                // Subtle reflection
                ctx.fillStyle = config.offColor + "88";
                ctx.fillRect(x + 2, y + 2, WINDOW_SIZE - 4, 2);
            }
            
            // Window frame
            ctx.strokeStyle = "#00000044";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, WINDOW_SIZE, WINDOW_SIZE);
        }
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter; // Pixel art look
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    
    return texture;
}

/**
 * Create an emissive mask texture for window glow
 */
export function createEmissiveAtlas(config: WindowAtlasConfig): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    const ATLAS_SIZE = 2048;
    const WINDOW_SIZE = 16;
    const GAP = 2;
    const TOTAL_SIZE = WINDOW_SIZE + GAP;
    
    canvas.width = ATLAS_SIZE;
    canvas.height = ATLAS_SIZE;
    const ctx = canvas.getContext("2d")!;
    
    // Black background (no emission)
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);
    
    const cols = Math.floor(ATLAS_SIZE / TOTAL_SIZE);
    const rows = Math.floor(ATLAS_SIZE / TOTAL_SIZE);
    
    for (let row = 0; row < rows; row++) {
        const litRatio = 0.1 + (row / rows) * 0.8;
        
        for (let col = 0; col < cols; col++) {
            const x = col * TOTAL_SIZE + GAP/2;
            const y = row * TOTAL_SIZE + GAP/2;
            
            const isLit = Math.random() < litRatio;
            
            if (isLit) {
                // White = full emission
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(x, y, WINDOW_SIZE, WINDOW_SIZE);
            }
        }
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    
    return texture;
}

/**
 * Create cyberpunk street/asphalt texture
 */
export function createStreetTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    
    // Asphalt base
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, "#0a0a0a");
    gradient.addColorStop(0.5, "#080808");
    gradient.addColorStop(1, "#0a0a0a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
    
    // Add noise for wet asphalt effect
    for (let i = 0; i < 5000; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const size = Math.random() * 2 + 0.5;
        const alpha = Math.random() * 0.1;
        ctx.fillStyle = `rgba(100, 100, 100, ${alpha})`;
        ctx.fillRect(x, y, size, size);
    }
    
    // Road markings
    ctx.strokeStyle = "#00ffff22";
    ctx.lineWidth = 2;
    ctx.setLineDash([30, 30]);
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Neon reflections
    for (let i = 0; i < 20; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const w = Math.random() * 100 + 50;
        const h = 2;
        const hue = Math.random() > 0.5 ? 320 : 180; // Magenta or cyan
        ctx.fillStyle = `hsla(${hue}, 100%, 70%, 0.05)`;
        ctx.fillRect(x, y, w, h);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(100, 100);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    
    return texture;
}

/**
 * Create album art texture for billboards
 */
export function createAlbumArtTexture(albumArtUrl: string): Promise<THREE.Texture> {
    return new Promise((resolve, reject) => {
        const loader = new THREE.TextureLoader();
        loader.load(
            albumArtUrl,
            (texture) => {
                texture.colorSpace = THREE.SRGBColorSpace;
                resolve(texture);
            },
            undefined,
            reject
        );
    });
}

/**
 * Create a hologram scanline texture
 */
export function createHologramTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    
    // Transparent background
    ctx.clearRect(0, 0, 256, 256);
    
    // Scanlines
    for (let y = 0; y < 256; y += 4) {
        ctx.fillStyle = "rgba(0, 255, 255, 0.1)";
        ctx.fillRect(0, y, 256, 1);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    
    return texture;
}

// Shared texture cache
const textureCache = new Map<string, THREE.CanvasTexture>();

export function getCachedTexture(key: string, creator: () => THREE.CanvasTexture): THREE.CanvasTexture {
    if (!textureCache.has(key)) {
        textureCache.set(key, creator());
    }
    return textureCache.get(key)!;
}
