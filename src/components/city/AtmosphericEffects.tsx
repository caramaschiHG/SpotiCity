"use client";

import React, { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DEFAULT_THEME } from "@/lib/city/constants";

// Rain effect
export function CyberpunkRain() {
    const rainRef = useRef<THREE.Points>(null);
    const dropCount = 2000;
    
    const [positions, velocities] = useMemo(() => {
        const positions = new Float32Array(dropCount * 3);
        const velocities: number[] = [];
        
        for (let i = 0; i < dropCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 2000;
            positions[i * 3 + 1] = Math.random() * 500;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 2000;
            velocities.push(2 + Math.random() * 3);
        }
        
        return [positions, velocities];
    }, []);
    
    useFrame(() => {
        if (!rainRef.current) return;
        
        const pos = rainRef.current.geometry.attributes.position.array as Float32Array;
        
        for (let i = 0; i < dropCount; i++) {
            const idx = i * 3;
            pos[idx + 1] -= velocities[i];
            
            if (pos[idx + 1] < 0) {
                pos[idx + 1] = 400;
                pos[idx] = (Math.random() - 0.5) * 2000;
                pos[idx + 2] = (Math.random() - 0.5) * 2000;
            }
        }
        
        rainRef.current.geometry.attributes.position.needsUpdate = true;
    });
    
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        return geo;
    }, [positions]);
    
    return (
        <points ref={rainRef} geometry={geometry}>
            <pointsMaterial
                color="#88ccff"
                size={0.5}
                transparent
                opacity={0.4}
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
}

// Floating dust/spores
export function AmbientDust() {
    const dustRef = useRef<THREE.Points>(null);
    const particleCount = 500;
    
    const [positions, phases] = useMemo(() => {
        const positions = new Float32Array(particleCount * 3);
        const phases: number[] = [];
        
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 1000;
            positions[i * 3 + 1] = Math.random() * 100;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 1000;
            phases.push(Math.random() * Math.PI * 2);
        }
        
        return [positions, phases];
    }, []);
    
    useFrame((state) => {
        if (!dustRef.current) return;
        
        const pos = dustRef.current.geometry.attributes.position.array as Float32Array;
        const time = state.clock.elapsedTime;
        
        for (let i = 0; i < particleCount; i++) {
            const idx = i * 3;
            const phase = phases[i];
            
            pos[idx] += Math.sin(time * 0.5 + phase) * 0.1;
            pos[idx + 1] += Math.cos(time * 0.3 + phase) * 0.05;
            pos[idx + 2] += Math.sin(time * 0.4 + phase) * 0.1;
            
            // Wrap around
            if (Math.abs(pos[idx]) > 500) pos[idx] *= -0.9;
            if (pos[idx + 1] > 100) pos[idx + 1] = 0;
            if (Math.abs(pos[idx + 2]) > 500) pos[idx + 2] *= -0.9;
        }
        
        dustRef.current.geometry.attributes.position.needsUpdate = true;
    });
    
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        return geo;
    }, [positions]);
    
    return (
        <points ref={dustRef} geometry={geometry}>
            <pointsMaterial
                color={DEFAULT_THEME.grid2}
                size={2}
                transparent
                opacity={0.3}
                blending={THREE.AdditiveBlending}
                sizeAttenuation
            />
        </points>
    );
}

// Light beams from buildings
export function LightBeams() {
    const beamsRef = useRef<THREE.Group>(null);
    
    const beams = useMemo(() => {
        const items: React.ReactElement[] = [];
        
        for (let i = 0; i < 20; i++) {
            const x = (Math.random() - 0.5) * 800;
            const z = (Math.random() - 0.5) * 800;
            const height = 50 + Math.random() * 100;
            const color = Math.random() > 0.5 ? DEFAULT_THEME.grid2 : DEFAULT_THEME.grid1;
            
            items.push(
                <mesh key={i} position={[x, height / 2, z]}>
                    <cylinderGeometry args={[0.5, 3, height, 8, 1, true]} />
                    <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={0.05}
                        side={THREE.DoubleSide}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                    />
                </mesh>
            );
        }
        
        return items;
    }, []);
    
    return <group ref={beamsRef}>{beams}</group>;
}

// Nebula/cloud formations
export function NebulaClouds() {
    const cloudsRef = useRef<THREE.Group>(null);
    
    useFrame((state) => {
        if (!cloudsRef.current) return;
        cloudsRef.current.rotation.y = state.clock.elapsedTime * 0.01;
    });
    
    const clouds = useMemo(() => {
        const items: React.ReactElement[] = [];
        
        for (let i = 0; i < 8; i++) {
            const x = (Math.random() - 0.5) * 1500;
            const y = 150 + Math.random() * 100;
            const z = -500 - Math.random() * 800;
            const scale = 50 + Math.random() * 100;
            
            items.push(
                <mesh key={i} position={[x, y, z]}>
                    <sphereGeometry args={[scale, 16, 16]} />
                    <meshBasicMaterial
                        color={i % 2 === 0 ? "#ff00ff" : "#00ffff"}
                        transparent
                        opacity={0.03}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                    />
                </mesh>
            );
        }
        
        return items;
    }, []);
    
    return <group ref={cloudsRef}>{clouds}</group>;
}

// Combined atmospheric effects
export default function AtmosphericEffects() {
    return (
        <>
            <CyberpunkRain />
            <AmbientDust />
            <LightBeams />
            <NebulaClouds />
        </>
    );
}
