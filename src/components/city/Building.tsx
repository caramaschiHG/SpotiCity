"use client";

import { useRef, useMemo, useEffect, useState, useCallback } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { BuildingData, NowPlayingData } from "@/lib/types";
import { useCityStore } from "@/lib/store";
import { calcPulseScale, calcPulseEmissive } from "@/lib/city/bpmPulse";
import { DEFAULT_THEME } from "@/lib/city/constants";
import { createWindowAtlas, createEmissiveAtlas } from "@/lib/city/textures";
import { getColorForGenre } from "@/lib/spotify/buildingMapper";

interface BuildingProps {
    data: BuildingData;
    bpm?: number;
    isPlaying?: boolean;
    energy?: number;
    nowPlaying?: NowPlayingData | null;
}

// Particle effect when building is playing music
function BPMParticles({
    position,
    bpm = 120,
    energy = 0.5,
    color,
    isPlaying
}: {
    position: [number, number, number];
    bpm?: number;
    energy?: number;
    color: string;
    isPlaying: boolean;
}) {
    const pointsRef = useRef<THREE.Points>(null);
    const particleCount = 50;

    const { positions, initialPositions, velocities } = useMemo(() => {
        const positions = new Float32Array(particleCount * 3);
        const initialPositions = new Float32Array(particleCount * 3);
        const velocities: number[] = [];

        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const radius = 2 + Math.random() * 3;

            initialPositions[i * 3] = Math.cos(angle) * radius;
            initialPositions[i * 3 + 1] = Math.random() * 20;
            initialPositions[i * 3 + 2] = Math.sin(angle) * radius;

            positions[i * 3] = initialPositions[i * 3];
            positions[i * 3 + 1] = initialPositions[i * 3 + 1];
            positions[i * 3 + 2] = initialPositions[i * 3 + 2];

            velocities.push(0.1 + Math.random() * 0.2);
        }

        return { positions, initialPositions, velocities };
    }, []);

    useFrame((state) => {
        if (!pointsRef.current || !isPlaying) return;

        const pos = pointsRef.current.geometry.attributes.position.array as Float32Array;
        const time = state.clock.elapsedTime;
        const beatPhase = (time * (bpm / 60)) % 1;

        for (let i = 0; i < particleCount; i++) {
            const idx = i * 3;
            const speed = velocities[i] * (1 + energy);

            // Move particles upward
            pos[idx + 1] += speed;

            // Spiral motion
            const angle = time * 0.5 + i * 0.2;
            pos[idx] = initialPositions[idx] + Math.cos(angle) * 2;
            pos[idx + 2] = initialPositions[idx + 2] + Math.sin(angle) * 2;

            // Reset if too high
            if (pos[idx + 1] > 30) {
                pos[idx + 1] = 0;
                pos[idx] = initialPositions[idx];
                pos[idx + 2] = initialPositions[idx + 2];
            }
        }

        pointsRef.current.geometry.attributes.position.needsUpdate = true;
    });

    // Create geometry - must be before any conditional returns for hooks
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        return geo;
    }, [positions]);

    if (!isPlaying) return null;

    return (
        <points ref={pointsRef} position={position} geometry={geometry}>
            <pointsMaterial
                color={color}
                size={0.8}
                transparent
                opacity={0.7}
                blending={THREE.AdditiveBlending}
                sizeAttenuation
            />
        </points>
    );
}

// Spotlights rotating on building top
function Spotlights({ position, color, isPlaying }: { position: [number, number, number]; color: string; isPlaying: boolean }) {
    const groupRef = useRef<THREE.Group>(null);

    useFrame((state) => {
        if (!groupRef.current) return;

        const speed = isPlaying ? 2 : 0.3;
        groupRef.current.rotation.y = state.clock.elapsedTime * speed;
    });

    return (
        <group ref={groupRef} position={position}>
            {/* Two spotlights */}
            {[0, Math.PI].map((offset, i) => (
                <group key={i} rotation={[0, offset, 0]}>
                    <spotLight
                        position={[5, 0, 0]}
                        target-position={[15, -20, 0]}
                        angle={0.3}
                        penumbra={0.5}
                        intensity={isPlaying ? 100 : 30}
                        color={color}
                        distance={100}
                        decay={2}
                    />
                    {/* Visual cone */}
                    <mesh position={[8, -5, 0]} rotation={[0, 0, -Math.PI / 4]}>
                        <coneGeometry args={[1, 15, 8, 1, true]} />
                        <meshBasicMaterial
                            color={color}
                            transparent
                            opacity={0.1}
                            side={THREE.DoubleSide}
                            blending={THREE.AdditiveBlending}
                            depthWrite={false}
                        />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

// Speakers on building top
function Speakers({ position, color }: { position: [number, number, number]; color: string }) {
    return (
        <group position={position}>
            {/* Four corner speakers */}
            {[
                [-1, -1], [1, -1], [-1, 1], [1, 1]
            ].map(([x, z], i) => (
                <group key={i} position={[x * 3, 0, z * 3]}>
                    {/* Speaker box */}
                    <mesh>
                        <boxGeometry args={[2, 3, 2]} />
                        <meshStandardMaterial
                            color="#1a1a1a"
                            roughness={0.4}
                            metalness={0.6}
                        />
                    </mesh>
                    {/* Speaker cone */}
                    <mesh position={[0, 0, 1.1]}>
                        <cylinderGeometry args={[0.8, 0.8, 0.2, 16]} />
                        <meshStandardMaterial
                            color="#0a0a0a"
                            roughness={0.2}
                            metalness={0.8}
                        />
                    </mesh>
                    {/* Neon ring */}
                    <mesh position={[0, 0, 1.2]}>
                        <ringGeometry args={[0.6, 0.7, 16]} />
                        <meshBasicMaterial
                            color={color}
                            transparent
                            opacity={0.8}
                            blending={THREE.AdditiveBlending}
                        />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

// Billboard with album art
function AlbumBillboard({
    position,
    albumArtUrl,
    size
}: {
    position: [number, number, number];
    albumArtUrl?: string;
    size: number;
}) {
    const texture = useTexture(albumArtUrl || "/placeholder-album.png");

    return (
        <group position={position}>
            {/* Front Panel (Album Art) */}
            <mesh position={[0, 0, 0.06]}>
                <planeGeometry args={[size, size]} />
                <meshBasicMaterial map={texture} toneMapped={false} />
            </mesh>

            {/* Back Panel (Album Art - Mirrored) */}
            <mesh position={[0, 0, -0.06]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[size, size]} />
                <meshBasicMaterial map={texture} toneMapped={false} />
            </mesh>

            {/* Thin dark frame */}
            <mesh>
                <boxGeometry args={[size + 0.2, size + 0.2, 0.1]} />
                <meshBasicMaterial color="#000000" toneMapped={false} />
            </mesh>
        </group>
    );
}

// Building outline glow effect
function BuildingOutline({
    width,
    height,
    depth,
    heightOffset,
    color,
    pulseIntensity
}: {
    width: number;
    height: number;
    depth: number;
    heightOffset: number;
    color: string;
    pulseIntensity: number;
}) {
    const outlineRef = useRef<THREE.Mesh>(null);

    useFrame(() => {
        if (!outlineRef.current) return;
        const material = outlineRef.current.material as THREE.MeshBasicMaterial;
        material.opacity = 0.3 + pulseIntensity * 0.4;
    });

    return (
        <mesh
            ref={outlineRef}
            position={[0, heightOffset, 0]}
            scale={[width * 1.02, height * 1.01, depth * 1.02]}
            userData={{ excludeFromRaycast: true }}
        >
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial
                color={color}
                transparent
                opacity={0.3}
                blending={THREE.AdditiveBlending}
                side={THREE.BackSide}
                depthWrite={false}
            />
        </mesh>
    );
}

// LOD Building - Low poly version for distance
function LODBuilding({
    data,
    distance
}: {
    data: BuildingData;
    distance: number;
}) {
    const heightOffset = data.height / 2;
    const width = data.width * 3;
    const depth = data.width * 3;
    const selectBuilding = useCityStore((s) => s.selectBuilding);

    // Simpler materials for far buildings
    const material = useMemo(() => {
        return new THREE.MeshBasicMaterial({
            color: data.color,
            transparent: true,
            opacity: Math.max(0.3, 1 - distance / 1000),
        });
    }, [data.color, distance]);

    const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        console.log("LOD Building clicked:", data.displayName, data.userId);
        selectBuilding(data);
    }, [data, selectBuilding]);

    const handlePointerOver = useCallback(() => {
        document.body.style.cursor = "pointer";
    }, []);

    const handlePointerOut = useCallback(() => {
        document.body.style.cursor = "auto";
    }, []);

    return (
        <group
            position={[data.positionX, 0, data.positionZ]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
        >
            <mesh
                position={[0, heightOffset, 0]}
                material={material}
                userData={{ isBuilding: true, buildingData: data }}
            >
                <boxGeometry args={[width, data.height, depth]} />
            </mesh>
        </group>
    );
}

// Main Building component
export default function Building({
    data,
    bpm = 0,
    isPlaying = false,
    energy = 0.5,
    nowPlaying
}: BuildingProps) {
    const meshRef = useRef<THREE.Mesh>(null);
    const groupRef = useRef<THREE.Group>(null);
    const selectBuilding = useCityStore((s) => s.selectBuilding);
    const { camera } = useThree();
    const distRef = useRef(0);
    const lodTierRef = useRef(0);
    const [lodTier, setLodTier] = useState(0); // 0=full, 1=simple, 2=lod

    const width = data.width * 3;
    const depth = data.width * 3;
    const heightOffset = data.height / 2;

    // Check if music is playing and determine dynamic color
    const playing = nowPlaying?.isPlaying || false;
    const actualBpm = nowPlaying?.bpm || bpm;
    const actualEnergy = nowPlaying?.energy ?? energy;
    const currentColor = (playing && nowPlaying?.genre) ? getColorForGenre(nowPlaying.genre) : data.color;

    // Pre-compute building world position once
    const buildingPos = useMemo(
        () => new THREE.Vector3(data.positionX, 0, data.positionZ),
        [data.positionX, data.positionZ]
    );

    // Calculate distance for LOD — only trigger re-render when crossing thresholds
    useFrame(() => {
        distRef.current = camera.position.distanceTo(buildingPos);
        const newTier = distRef.current > 600 ? 2 : distRef.current > 300 ? 1 : 0;
        if (newTier !== lodTierRef.current) {
            lodTierRef.current = newTier;
            setLodTier(newTier);
        }
    });

    // Use LOD for distant buildings
    const useLOD = lodTier === 2;
    const useSimple = lodTier >= 1;

    // Window textures
    const atlasTexture = useMemo(() => createWindowAtlas({
        litColors: DEFAULT_THEME.building.windowLit,
        offColor: DEFAULT_THEME.building.windowOff,
        faceColor: DEFAULT_THEME.building.face,
        glowIntensity: 2,
    }), []);

    const emissiveTexture = useMemo(() => createEmissiveAtlas({
        litColors: DEFAULT_THEME.building.windowLit,
        offColor: DEFAULT_THEME.building.windowOff,
        faceColor: DEFAULT_THEME.building.face,
        glowIntensity: 2,
    }), []);

    // Materials based on distance — genre color tints the building body
    const materials = useMemo(() => {
        const genreColor = new THREE.Color(currentColor);
        // Darken genre color for the building face tint
        const faceTint = new THREE.Color(DEFAULT_THEME.building.face).lerp(genreColor, 0.15);

        if (useSimple) {
            return new THREE.MeshStandardMaterial({
                color: faceTint,
                emissive: currentColor,
                emissiveIntensity: 0.8,
            });
        }

        // Full detail materials — genre color visible in emissive glow
        const sideMat = new THREE.MeshStandardMaterial({
            color: faceTint,
            map: atlasTexture,
            emissive: genreColor,
            emissiveMap: emissiveTexture,
            emissiveIntensity: 2.5,
            roughness: 0.7,
        });

        const roofMat = new THREE.MeshStandardMaterial({
            color: DEFAULT_THEME.building.roof,
            emissive: currentColor,
            emissiveIntensity: 2,
            roughness: 0.5,
        });

        return [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat];
    }, [atlasTexture, emissiveTexture, currentColor, useSimple]);

    // BPM Pulse animation
    useFrame((state) => {
        if (!meshRef.current) return;

        if (playing && actualBpm > 0) {
            const t = state.clock.elapsedTime;
            const pulseScale = calcPulseScale(actualBpm, t, actualEnergy);
            const pulseEmissive = calcPulseEmissive(actualBpm, t, 2, actualEnergy);

            // Scale Y pulse
            meshRef.current.scale.set(width, data.height * pulseScale, depth);

            // Emissive pulse
            if (Array.isArray(materials)) {
                materials.forEach((mat) => {
                    if (mat.emissiveIntensity !== undefined) {
                        mat.emissiveIntensity = pulseEmissive;
                    }
                });
            }
        } else {
            // Reset to base
            meshRef.current.scale.set(width, data.height, depth);
            if (Array.isArray(materials)) {
                materials.forEach((mat) => {
                    mat.emissiveIntensity = 2;
                });
            }
        }
    });

    // Cleanup
    useEffect(() => {
        return () => {
            if (Array.isArray(materials)) {
                materials.forEach(m => m.dispose());
            } else {
                materials.dispose();
            }
        };
    }, [materials]);

    if (useLOD) {
        return <LODBuilding data={data} distance={distRef.current} />;
    }

    const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        console.log("Building clicked:", data.displayName, data.userId);
        selectBuilding(data);
    }, [data, selectBuilding]);

    const handlePointerOver = useCallback(() => {
        document.body.style.cursor = "pointer";
    }, []);

    const handlePointerOut = useCallback(() => {
        document.body.style.cursor = "auto";
    }, []);

    return (
        <group
            ref={groupRef}
            position={[data.positionX, 0, data.positionZ]}
            onClick={handleClick}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
        >
            {/* Building outline glow */}
            <BuildingOutline
                width={width}
                height={data.height}
                depth={depth}
                heightOffset={heightOffset}
                color={currentColor}
                pulseIntensity={playing ? 1 : 0}
            />

            {/* Main building */}
            <mesh
                ref={meshRef}
                position={[0, heightOffset, 0]}
                material={materials}
                userData={{ isBuilding: true, buildingData: data }}
            >
                <boxGeometry args={[1, 1, 1]} />
            </mesh>

            {/* Neon crown on top */}
            <mesh position={[0, data.height + 0.5, 0]}>
                <boxGeometry args={[width * 1.1, 1, depth * 1.1]} />
                <meshStandardMaterial
                    color={currentColor}
                    emissive={currentColor}
                    emissiveIntensity={playing ? 5 : 2}
                    toneMapped={false}
                />
            </mesh>

            {/* Speakers */}
            <Speakers
                position={[0, data.height + 2, 0]}
                color={currentColor}
            />

            {/* Spotlights */}
            <Spotlights
                position={[0, data.height + 4, 0]}
                color={currentColor}
                isPlaying={playing}
            />

            {/* Album art billboard if playing */}
            {nowPlaying?.albumArtUrl && (
                <AlbumBillboard
                    position={[0, data.height + 8, 0]}
                    albumArtUrl={nowPlaying.albumArtUrl}
                    size={Math.min(width * 1.5, 8)}
                />
            )}

            {/* BPM particles */}
            <BPMParticles
                position={[0, data.height, 0]}
                bpm={actualBpm}
                energy={actualEnergy}
                color={currentColor}
                isPlaying={playing}
            />

            {/* Name label */}
            <Html
                position={[0, data.height + 14, 0]}
                center
                distanceFactor={15}
                style={{ pointerEvents: "none", whiteSpace: "nowrap" }}
            >
                <div
                    className="px-4 py-2 rounded-lg border backdrop-blur-md transition-colors duration-500"
                    style={{
                        backgroundColor: `${currentColor}22`,
                        borderColor: `${currentColor}66`,
                        boxShadow: `0 0 20px ${currentColor}44`,
                    }}
                >
                    <div
                        className="text-sm font-bold transition-colors duration-500"
                        style={{
                            color: currentColor,
                            textShadow: `0 0 10px ${currentColor}`,
                        }}
                    >
                        @{data.displayName.split(" ")[0].toLowerCase()}
                    </div>
                    {nowPlaying?.trackName && (
                        <div className="text-xs text-white/70 mt-1 max-w-[200px] truncate">
                            {nowPlaying.isPlaying ? "▶ " : "⏸ "}
                            {nowPlaying.trackName}
                        </div>
                    )}
                </div>
            </Html>
        </group>
    );
}
