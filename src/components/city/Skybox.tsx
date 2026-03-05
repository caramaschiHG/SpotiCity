"use client";

import React, { useMemo, memo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DEFAULT_THEME } from "@/lib/city/constants";

// Twinkling stars component
function TwinklingStars() {
    const pointsRef = useRef<THREE.Points>(null);
    const starCount = 3000;
    
    const { positions, sizes, phases } = useMemo(() => {
        const positions = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);
        const phases = new Float32Array(starCount);
        
        for (let i = 0; i < starCount; i++) {
            // Spherical distribution
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const r = 800 + Math.random() * 400;
            
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = Math.abs(r * Math.sin(phi) * Math.sin(theta)) + 100;
            positions[i * 3 + 2] = r * Math.cos(phi);
            
            sizes[i] = Math.random() * 2 + 0.5;
            phases[i] = Math.random() * Math.PI * 2;
        }
        
        return { positions, sizes, phases };
    }, []);
    
    useFrame((state) => {
        if (!pointsRef.current) return;
        
        const sizeAttr = pointsRef.current.geometry.attributes.size;
        const time = state.clock.elapsedTime;
        
        for (let i = 0; i < starCount; i++) {
            const phase = phases[i];
            const twinkle = Math.sin(time * 2 + phase) * 0.5 + 0.5;
            sizeAttr.array[i] = sizes[i] * (0.5 + twinkle * 0.5);
        }
        
        sizeAttr.needsUpdate = true;
    });
    
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
        return geo;
    }, [positions, sizes]);
    
    return (
        <points ref={pointsRef} geometry={geometry}>
            <pointsMaterial
                color="#ffffff"
                size={1.5}
                transparent
                opacity={0.8}
                sizeAttenuation
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
}

// Volumetric fog planes
function VolumetricFog() {
    const fogRef = useRef<THREE.Group>(null);
    
    useFrame((state) => {
        if (!fogRef.current) return;
        
        // Slowly drift fog
        fogRef.current.position.x = Math.sin(state.clock.elapsedTime * 0.05) * 50;
        fogRef.current.position.z = Math.cos(state.clock.elapsedTime * 0.03) * 30;
    });
    
    const fogPlanes = useMemo(() => {
        const planes: React.ReactElement[] = [];
        
        for (let i = 0; i < 8; i++) {
            const y = 20 + i * 30;
            const opacity = 0.02 + (i / 8) * 0.03;
            
            planes.push(
                <mesh
                    key={`fog-${i}`}
                    position={[(i % 2 === 0 ? 1 : -1) * 200, y, 0]}
                    rotation={[-Math.PI/2, 0, 0]}
                >
                    <planeGeometry args={[1500, 1500]} />
                    <meshBasicMaterial
                        color={DEFAULT_THEME.fogColor}
                        transparent
                        opacity={opacity}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                    />
                </mesh>
            );
        }
        
        return planes;
    }, []);
    
    return <group ref={fogRef}>{fogPlanes}</group>;
}

// Distant city lights on horizon — memo + useMemo to avoid regenerating random values
const HorizonGlow = memo(function HorizonGlow() {
    const distantBuildings = useMemo(() =>
        Array.from({ length: 50 }, (_, i) => ({
            x: (Math.random() - 0.5) * 2000,
            height: 30 + Math.random() * 100,
            z: Math.random() * 100,
            w: 10 + Math.random() * 20,
            color: Math.random() > 0.5 ? DEFAULT_THEME.grid2 : DEFAULT_THEME.grid1,
            key: i,
        })),
    []);

    return (
        <group position={[0, 0, -1800]}>
            {[0.15, 0.1, 0.05].map((opacity, i) => (
                <mesh key={i} position={[0, 50 + i * 20, 0]}>
                    <boxGeometry args={[3000, 150 - i * 30, 20]} />
                    <meshBasicMaterial
                        color={i % 2 === 0 ? DEFAULT_THEME.grid2 : DEFAULT_THEME.grid1}
                        transparent
                        opacity={opacity}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>
            ))}
            {distantBuildings.map((b) => (
                <mesh key={b.key} position={[b.x, b.height / 2, b.z]}>
                    <boxGeometry args={[b.w, b.height, 10]} />
                    <meshBasicMaterial
                        color={b.color}
                        transparent
                        opacity={0.3}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>
            ))}
        </group>
    );
});

// Hologram billboards floating in sky
function FloatingHolograms() {
    const holograms = useMemo(() => {
        const items: React.ReactElement[] = [];
        
        for (let i = 0; i < 12; i++) {
            const x = (Math.random() - 0.5) * 1000;
            const y = 80 + Math.random() * 150;
            const z = -500 - Math.random() * 800;
            const scale = 5 + Math.random() * 10;
            
            items.push(
                <group key={`holo-${i}`} position={[x, y, z]}>
                    {/* Hologram plane */}
                    <mesh rotation={[0, Math.random() * Math.PI, 0]}>
                        <planeGeometry args={[scale * 2, scale]} />
                        <meshBasicMaterial
                            color={i % 2 === 0 ? "#00ffff" : "#ff00ff"}
                            transparent
                            opacity={0.15}
                            side={THREE.DoubleSide}
                            blending={THREE.AdditiveBlending}
                        />
                    </mesh>
                    
                    {/* Scanlines */}
                    <mesh position={[0, 0, 0.1]} rotation={[0, Math.random() * Math.PI, 0]}>
                        <planeGeometry args={[scale * 2, scale]} />
                        <meshBasicMaterial
                            color="#ffffff"
                            transparent
                            opacity={0.3}
                            blending={THREE.AdditiveBlending}
                        />
                    </mesh>
                    
                    {/* Glow underneath */}
                    <mesh position={[0, -scale/2 - 2, 0]} rotation={[-Math.PI/2, 0, 0]}>
                        <circleGeometry args={[scale, 16]} />
                        <meshBasicMaterial
                            color={i % 2 === 0 ? "#00ffff" : "#ff00ff"}
                            transparent
                            opacity={0.2}
                            blending={THREE.AdditiveBlending}
                        />
                    </mesh>
                </group>
            );
        }
        
        return items;
    }, []);
    
    return <group>{holograms}</group>;
}

// Main Skybox
export default function Skybox() {
    const skyRef = useRef<THREE.Mesh>(null);
    
    // Procedural gradient sky texture
    const skyMaterial = useMemo(() => {
        const canvas = document.createElement("canvas");
        canvas.width = 2;
        canvas.height = 512;
        const ctx = canvas.getContext("2d")!;
        
        // Create vertical gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, 512);
        DEFAULT_THEME.sky.forEach(([stop, color]) => {
            gradient.addColorStop(stop as number, color as string);
        });
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 2, 512);
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        
        return new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.BackSide,
            fog: false,
            depthWrite: false,
        });
    }, []);
    
    // Keep sky centered on camera
    useFrame(({ camera }) => {
        if (skyRef.current) {
            skyRef.current.position.copy(camera.position);
        }
    });
    
    return (
        <>
            {/* Sky dome */}
            <mesh ref={skyRef} material={skyMaterial}>
                <sphereGeometry args={[3000, 32, 32]} />
            </mesh>
            
            {/* Stars */}
            <TwinklingStars />
            
            {/* Volumetric fog */}
            <VolumetricFog />
            
            {/* Horizon glow */}
            <HorizonGlow />
            
            {/* Floating holograms */}
            <FloatingHolograms />
        </>
    );
}
