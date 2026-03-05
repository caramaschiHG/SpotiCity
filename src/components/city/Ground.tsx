"use client";

import React, { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DEFAULT_THEME } from "@/lib/city/constants";
import { createStreetTexture } from "@/lib/city/textures";

// Traffic particles component
function TrafficParticles() {
    const pointsRef = useRef<THREE.Points>(null);
    const particleCount = 200;
    
    const { positions, velocities, colors } = useMemo(() => {
        const positions = new Float32Array(particleCount * 3);
        const velocities: number[] = [];
        const colors = new Float32Array(particleCount * 3);
        
        for (let i = 0; i < particleCount; i++) {
            // Place on grid streets
            const isXStreet = Math.random() > 0.5;
            const streetOffset = (Math.floor(Math.random() * 40) - 20) * 50;
            
            if (isXStreet) {
                positions[i * 3] = (Math.random() - 0.5) * 2000;
                positions[i * 3 + 1] = 2 + Math.random() * 3;
                positions[i * 3 + 2] = streetOffset;
            } else {
                positions[i * 3] = streetOffset;
                positions[i * 3 + 1] = 2 + Math.random() * 3;
                positions[i * 3 + 2] = (Math.random() - 0.5) * 2000;
            }
            
            velocities.push((Math.random() - 0.5) * 2); // Speed
            
            // Magenta or cyan traffic
            const isMagenta = Math.random() > 0.5;
            colors[i * 3] = isMagenta ? 1 : 0;
            colors[i * 3 + 1] = 0;
            colors[i * 3 + 2] = isMagenta ? 0.6 : 1;
        }
        
        return { positions, velocities, colors };
    }, []);
    
    useFrame(() => {
        if (!pointsRef.current) return;
        
        const pos = pointsRef.current.geometry.attributes.position.array as Float32Array;
        
        for (let i = 0; i < particleCount; i++) {
            const idx = i * 3;
            const speed = velocities[i] * 0.5;
            
            // Move particles along streets
            if (Math.abs(velocities[i]) > 0) {
                if (Math.abs(pos[idx + 2]) < 25) {
                    // X street
                    pos[idx] += speed;
                } else {
                    // Z street
                    pos[idx + 2] += speed;
                }
            }
            
            // Reset if out of bounds
            if (Math.abs(pos[idx]) > 1000 || Math.abs(pos[idx + 2]) > 1000) {
                pos[idx] = (Math.random() - 0.5) * 1000;
                pos[idx + 2] = (Math.random() - 0.5) * 1000;
            }
        }
        
        pointsRef.current.geometry.attributes.position.needsUpdate = true;
    });
    
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        return geo;
    }, [positions, colors]);
    
    return (
        <points ref={pointsRef} geometry={geometry}>
            <pointsMaterial
                size={3}
                vertexColors
                transparent
                opacity={0.8}
                blending={THREE.AdditiveBlending}
                sizeAttenuation
            />
        </points>
    );
}

// Street grid with proper cyberpunk aesthetic
function StreetGrid() {
    const gridRef = useRef<THREE.Group>(null);
    
    // Create horizontal and vertical street lines
    const streets = useMemo(() => {
        const lines: React.ReactElement[] = [];
        const streetCount = 40; // -20 to 20
        const spacing = 50;
        
        // Street glow material
        const glowMaterial = (
            <meshBasicMaterial
                color={DEFAULT_THEME.grid2}
                transparent
                opacity={0.6}
                blending={THREE.AdditiveBlending}
            />
        );
        
        // Horizontal streets (along X)
        for (let i = -streetCount/2; i < streetCount/2; i++) {
            const z = i * spacing;
            lines.push(
                <mesh key={`h-${i}`} position={[0, 0.02, z]} rotation={[-Math.PI/2, 0, 0]}>
                    <planeGeometry args={[2000, 4]} />
                    {glowMaterial}
                </mesh>
            );
        }
        
        // Vertical streets (along Z)
        for (let i = -streetCount/2; i < streetCount/2; i++) {
            const x = i * spacing;
            lines.push(
                <mesh key={`v-${i}`} position={[x, 0.02, 0]} rotation={[-Math.PI/2, 0, 0]}>
                    <planeGeometry args={[4, 2000]} />
                    {glowMaterial}
                </mesh>
            );
        }
        
        return lines;
    }, []);
    
    return (
        <group ref={gridRef}>
            {streets}
        </group>
    );
}

// Building block markers (sidewalks)
function Sidewalks() {
    const sidewalks = useMemo(() => {
        const blocks: React.ReactElement[] = [];
        const blockSize = 40;
        const spacing = 50;
        const count = 20;
        
        for (let x = -count/2; x < count/2; x++) {
            for (let z = -count/2; z < count/2; z++) {
                const posX = x * spacing;
                const posZ = z * spacing;
                
                blocks.push(
                    <mesh 
                        key={`sw-${x}-${z}`} 
                        position={[posX, 0.01, posZ]} 
                        rotation={[-Math.PI/2, 0, 0]}
                    >
                        <planeGeometry args={[blockSize, blockSize]} />
                        <meshStandardMaterial
                            color={DEFAULT_THEME.sidewalkColor}
                            roughness={0.9}
                            metalness={0.1}
                        />
                    </mesh>
                );
            }
        }
        
        return blocks;
    }, []);
    
    return <group>{sidewalks}</group>;
}

// Main Ground component
export default function Ground() {
    const streetTexture = useMemo(() => createStreetTexture(), []);
    
    return (
        <group>
            {/* Base asphalt with texture */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
                <planeGeometry args={[4000, 4000]} />
                <meshStandardMaterial
                    map={streetTexture}
                    color={DEFAULT_THEME.groundColor}
                    roughness={0.7}
                    metalness={0.2}
                />
            </mesh>
            
            {/* Street grid neon lines */}
            <StreetGrid />
            
            {/* Building blocks/sidewalks */}
            <Sidewalks />
            
            {/* Traffic particles */}
            <TrafficParticles />
            
            {/* Horizon glow effect */}
            <mesh position={[0, 0, -1900]} rotation={[-Math.PI/2, 0, 0]}>
                <planeGeometry args={[4000, 100]} />
                <meshBasicMaterial
                    color={DEFAULT_THEME.grid2}
                    transparent
                    opacity={0.1}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
            
            {/* Distant city glow */}
            <mesh position={[0, 50, -1500]}>
                <boxGeometry args={[3000, 200, 10]} />
                <meshBasicMaterial
                    color={DEFAULT_THEME.grid2}
                    transparent
                    opacity={0.05}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
        </group>
    );
}
