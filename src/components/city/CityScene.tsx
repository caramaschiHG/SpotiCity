"use client";

import { useRef, useCallback, Suspense, useEffect, useState, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sky, Stars, AdaptiveDpr, AdaptiveEvents, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import Building from "./Building";
import Ground from "./Ground";
import Skybox from "./Skybox";
import CameraController from "./CameraController";
import TouchControls from "../mobile/TouchControls";
import BuildingInfo from "../ui/BuildingInfo";
import LevelBadge from "../ui/LevelBadge";
import AtmosphericEffects from "./AtmosphericEffects";
import { useCityStore } from "@/lib/store";
import { calculateUserLevel } from "@/lib/xpSystem";
import { useDeviceType } from "@/hooks/useDeviceType";
import type { BuildingData } from "@/lib/types";
import { DEFAULT_THEME, DISTRICTS } from "@/lib/city/constants";
import { EffectComposer, Bloom, Noise, Vignette, Scanline, ChromaticAberration } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";

// Scene fog wrapper - properly handles scene-level fog
function SceneFog() {
    const { scene } = useThree();

    useEffect(() => {
        // Use exponential fog for volumetric effect
        scene.fog = new THREE.FogExp2(
            DEFAULT_THEME.fogColor,
            0.0015 // Density
        );

        return () => {
            scene.fog = null;
        };
    }, [scene]);

    return null;
}

// Center screen raycast selector - press E or click to select building under crosshair
function CenterSelector() {
    const { camera, scene } = useThree();
    const selectBuilding = useCityStore((s) => s.selectBuilding);
    const buildings = useCityStore((s) => s.buildings);
    const raycaster = useMemo(() => new THREE.Raycaster(), []);
    const buildingMeshesRef = useRef<THREE.Object3D[]>([]);
    const isHoveringRef = useRef(false);
    const frameCountRef = useRef(0);

    // Rebuild mesh cache only when buildings list changes (not every frame)
    useEffect(() => {
        const meshes: THREE.Object3D[] = [];
        scene.traverse((obj) => {
            if (obj.userData?.isBuilding) meshes.push(obj);
        });
        buildingMeshesRef.current = meshes;
    }, [scene, buildings]);

    const selectUnderCrosshair = useCallback(() => {
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const intersects = raycaster.intersectObjects(buildingMeshesRef.current, false);
        if (intersects.length > 0) {
            const buildingData = intersects[0].object.userData?.buildingData as BuildingData;
            if (buildingData) selectBuilding(buildingData);
        }
    }, [camera, raycaster, selectBuilding]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "e" || e.key === "E" || e.key === "Enter") selectUnderCrosshair();
        };
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("click", selectUnderCrosshair);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("click", selectUnderCrosshair);
        };
    }, [selectUnderCrosshair]);

    // Hover check every 3 frames — use ref to avoid state-triggered re-renders
    useFrame(() => {
        if (++frameCountRef.current % 3 !== 0) return;
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const intersects = raycaster.intersectObjects(buildingMeshesRef.current, false);
        const hovering = intersects.length > 0 && intersects[0].distance < 500;
        if (hovering !== isHoveringRef.current) {
            isHoveringRef.current = hovering;
            document.body.style.cursor = hovering ? "pointer" : "auto";
        }
    });

    return null;
}

// Dynamic lighting that responds to music
function DynamicLighting() {
    const lightRef = useRef<THREE.DirectionalLight>(null);
    const nowPlaying = useCityStore((s) => s.nowPlaying);

    useFrame((state) => {
        if (!lightRef.current) return;

        // Calculate global event (e.g., if multiple people are listening to the same track)
        const tracks = new Map<string, number>();
        let topTrackCount = 0;

        nowPlaying.forEach(np => {
            if (np.isPlaying && np.trackName) {
                const count = (tracks.get(np.trackName) || 0) + 1;
                tracks.set(np.trackName, count);
                if (count > topTrackCount) {
                    topTrackCount = count;
                }
            }
        });

        const isGlobalEvent = topTrackCount >= 2; // In prod: 100+
        const isAnyPlaying = Array.from(nowPlaying.values()).some(np => np.isPlaying);

        if (isGlobalEvent) {
            // Global Event: pulsating colored light
            const eventPulse = Math.sin(state.clock.elapsedTime * 4) * 0.5 + 1.5;
            lightRef.current.intensity = DEFAULT_THEME.sunIntensity * eventPulse * 2;
            lightRef.current.color.setHex(0xff00ff); // Magenta sky glow for global event
        } else if (isAnyPlaying) {
            const pulse = Math.sin(state.clock.elapsedTime * 2) * 0.3 + 1;
            lightRef.current.intensity = DEFAULT_THEME.sunIntensity * pulse;
            lightRef.current.color.set(DEFAULT_THEME.sunColor);
        } else {
            lightRef.current.intensity = DEFAULT_THEME.sunIntensity;
            lightRef.current.color.set(DEFAULT_THEME.sunColor);
        }
    });

    return (
        <>
            {/* Main directional light (moon/city glow) */}
            <directionalLight
                ref={lightRef}
                position={DEFAULT_THEME.sunPos}
                intensity={DEFAULT_THEME.sunIntensity}
                color={DEFAULT_THEME.sunColor}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-near={0.5}
                shadow-camera-far={2000}
                shadow-camera-left={-500}
                shadow-camera-right={500}
                shadow-camera-top={500}
                shadow-camera-bottom={-500}
            />

            {/* Fill light from opposite side */}
            <directionalLight
                position={[-300, 100, 200]}
                intensity={DEFAULT_THEME.sunIntensity * 0.3}
                color={DEFAULT_THEME.grid1}
            />

            {/* Ambient light - very low for night atmosphere */}
            <ambientLight
                intensity={DEFAULT_THEME.ambientIntensity}
                color={DEFAULT_THEME.ambientColor}
            />

            {/* Hemisphere light for sky/ground gradient */}
            <hemisphereLight
                args={[DEFAULT_THEME.hemiSky, DEFAULT_THEME.hemiGround, DEFAULT_THEME.hemiIntensity]}
            />

            {/* Point lights scattered around for city glow */}
            <pointLight
                position={[0, 50, 0]}
                intensity={100}
                color={DEFAULT_THEME.grid2}
                distance={300}
                decay={2}
            />

            <pointLight
                position={[200, 30, 200]}
                intensity={80}
                color={DEFAULT_THEME.grid1}
                distance={250}
                decay={2}
            />

            <pointLight
                position={[-200, 30, -200]}
                intensity={80}
                color={DEFAULT_THEME.grid2}
                distance={250}
                decay={2}
            />
        </>
    );
}

// Intro camera animation - fly to user's building
function IntroAnimation({
    target,
    onComplete
}: {
    target: THREE.Vector3 | null;
    onComplete: () => void;
}) {
    const { camera } = useThree();
    const [started, setStarted] = useState(false);

    useEffect(() => {
        if (target && !started) {
            setStarted(true);
            // Start from far away and high up
            camera.position.set(target.x + 200, target.y + 150, target.z + 200);
        }
    }, [target, camera, started]);

    useFrame(() => {
        if (!target || !started) return;

        const targetPos = target.clone().add(new THREE.Vector3(0, 30, 60));
        const dist = camera.position.distanceTo(targetPos);

        if (dist > 5) {
            camera.position.lerp(targetPos, 0.02);
            camera.lookAt(target);
        } else {
            onComplete();
        }
    });

    return null;
}

// District zones - visual markers for different music genres
function DistrictZones() {
    const zones = useMemo(() => {
        return DISTRICTS.map((d, i) => (
            <group key={i}>
                {/* Ground glow ring */}
                <mesh position={[d.x, 0.1, d.z]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[d.radius - 10, d.radius, 64]} />
                    <meshBasicMaterial
                        color={d.color}
                        transparent
                        opacity={0.2}
                        blending={THREE.AdditiveBlending}
                        side={THREE.DoubleSide}
                    />
                </mesh>

                {/* Label plane */}
                <mesh position={[d.x, 20, d.z - d.radius - 30]}>
                    <planeGeometry args={[80, 15]} />
                    <meshBasicMaterial
                        color={d.color}
                        transparent
                        opacity={0.3}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>
            </group>
        ));
    }, []);

    return <group>{zones}</group>;
}

// Flying cars/traffic
function FlyingTraffic() {
    const carsRef = useRef<THREE.Group>(null);
    const carCount = 30;

    const cars = useMemo(() => {
        const items: { x: number; y: number; z: number; speed: number; color: string }[] = [];

        for (let i = 0; i < carCount; i++) {
            items.push({
                x: (Math.random() - 0.5) * 1000,
                y: 30 + Math.random() * 50,
                z: (Math.random() - 0.5) * 1000,
                speed: 2 + Math.random() * 3,
                color: Math.random() > 0.5 ? "#ff00ff" : "#00ffff",
            });
        }

        return items;
    }, []);

    useFrame(() => {
        if (!carsRef.current) return;

        carsRef.current.children.forEach((child, i) => {
            const car = cars[i];
            child.position.x += car.speed;

            if (child.position.x > 500) {
                child.position.x = -500;
                child.position.z = (Math.random() - 0.5) * 1000;
            }
        });
    });

    return (
        <group ref={carsRef}>
            {cars.map((car, i) => (
                <group key={i} position={[car.x, car.y, car.z]}>
                    {/* Car body */}
                    <mesh>
                        <boxGeometry args={[3, 1, 1.5]} />
                        <meshBasicMaterial color={car.color} />
                    </mesh>
                    {/* Engine glow */}
                    <mesh position={[-2, 0, 0]}>
                        <sphereGeometry args={[0.5, 8, 8]} />
                        <meshBasicMaterial
                            color={car.color}
                            transparent
                            opacity={0.5}
                            blending={THREE.AdditiveBlending}
                        />
                    </mesh>
                    {/* Light trail */}
                    <mesh position={[-4, 0, 0]}>
                        <boxGeometry args={[4, 0.2, 0.5]} />
                        <meshBasicMaterial
                            color={car.color}
                            transparent
                            opacity={0.3}
                            blending={THREE.AdditiveBlending}
                        />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

// Main CityScene component
export default function CityScene() {
    const device = useDeviceType();
    const isMobile = device === "mobile" || device === "tablet";
    const buildings = useCityStore((s) => s.buildings);
    const selectedBuilding = useCityStore((s) => s.selectedBuilding);
    const selectBuilding = useCityStore((s) => s.selectBuilding);
    const myBuilding = useCityStore((s) => s.myBuilding);
    const nowPlaying = useCityStore((s) => s.nowPlaying);

    const moveInput = useRef({ x: 0, y: 0, z: 0 });
    const lookInput = useRef({ x: 0, y: 0 });
    const [flyTarget, setFlyTarget] = useState<THREE.Vector3 | null>(null);
    const [introComplete, setIntroComplete] = useState(false);
    const [userLevel, setUserLevel] = useState<{ level: number; xp: number; totalHours: number; title: string; xpToNext: number; xpProgress: number } | null>(null);

    // Set fly target to my building on load
    useEffect(() => {
        if (myBuilding && !introComplete) {
            setFlyTarget(
                new THREE.Vector3(myBuilding.positionX, myBuilding.height, myBuilding.positionZ)
            );
        }
    }, [myBuilding, introComplete]);

    // Check for global event to show UI notification
    const [globalEventTrack, setGlobalEventTrack] = useState<string | null>(null);
    useEffect(() => {
        const tracks = new Map<string, number>();
        let topTrack = null;
        let topCount = 0;

        nowPlaying.forEach(np => {
            if (np.isPlaying && np.trackName) {
                const count = (tracks.get(np.trackName) || 0) + 1;
                tracks.set(np.trackName, count);
                if (count > topCount) {
                    topCount = count;
                    topTrack = np.trackName;
                }
            }
        });

        if (topCount >= 2) { // Display event banner if 2+ people listen to same track
            setGlobalEventTrack(topTrack);
        } else {
            setGlobalEventTrack(null);
        }
    }, [nowPlaying]);

    // Load user XP/Level data
    useEffect(() => {
        async function loadUserLevel() {
            const { createClient } = await import("@/lib/supabase/client");
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();

            if (user) {
                const { data: profile } = await supabase
                    .from("profiles")
                    .select("xp, level, total_listening_hours")
                    .eq("id", user.id)
                    .single();

                if (profile) {
                    const levelData = calculateUserLevel(profile.xp || 0, profile.total_listening_hours || 0);
                    setUserLevel(levelData);
                }
            }
        }
        loadUserLevel();
    }, []);

    // WASD keyboard controls (desktop)
    useEffect(() => {
        if (isMobile) return;
        const keys = new Set<string>();

        const onKeyDown = (e: KeyboardEvent) => {
            keys.add(e.key.toLowerCase());
            updateMove();
        };
        const onKeyUp = (e: KeyboardEvent) => {
            keys.delete(e.key.toLowerCase());
            updateMove();
        };

        function updateMove() {
            moveInput.current = {
                x: (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0),
                y: (keys.has(" ") ? 1 : 0) - (keys.has("shift") ? 1 : 0),
                z: (keys.has("w") ? 1 : 0) - (keys.has("s") ? 1 : 0),
            };
        }

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
        };
    }, [isMobile]);

    // Mouse look (desktop) — pointer lock
    useEffect(() => {
        if (isMobile) return;

        const canvas = document.querySelector("canvas");
        if (!canvas) return;

        const onClick = () => canvas.requestPointerLock();
        const onMove = (e: MouseEvent) => {
            if (document.pointerLockElement === canvas) {
                lookInput.current.x += e.movementX;
                lookInput.current.y += e.movementY;
            }
        };

        canvas.addEventListener("click", onClick);
        document.addEventListener("mousemove", onMove);

        return () => {
            canvas.removeEventListener("click", onClick);
            document.removeEventListener("mousemove", onMove);
        };
    }, [isMobile]);

    const handleFlyTo = useCallback((building: BuildingData) => {
        setFlyTarget(
            new THREE.Vector3(building.positionX, building.height, building.positionZ)
        );
    }, []);

    const handleIntroComplete = () => {
        setIntroComplete(true);
        setFlyTarget(null);
    };

    return (
        <div className="w-full h-full relative touch-control">
            <Canvas
                shadows={{ type: THREE.PCFShadowMap }}
                dpr={[1, isMobile ? 1.5 : 2]}
                camera={{ position: [0, 30, 60], fov: 65, near: 0.5, far: 3000 }}
                gl={{
                    antialias: !isMobile,
                    toneMapping: THREE.ACESFilmicToneMapping,
                    toneMappingExposure: 0.8,
                    alpha: false,
                }}
                frameloop="always"
                raycaster={{
                    params: {
                        Mesh: { threshold: 0 },
                        Line: { threshold: 0 },
                        Points: { threshold: 0 },
                    } as any,
                }}
                onCreated={({ gl }) => {
                    gl.shadowMap.enabled = !isMobile;
                    // Enable sRGB output for better colors
                    gl.outputColorSpace = THREE.SRGBColorSpace;
                }}
            >
                <AdaptiveDpr pixelated={isMobile} />
                <AdaptiveEvents />

                {/* Fog */}
                <SceneFog />

                {/* Sky & Atmosphere */}
                <Suspense fallback={null}>
                    <Skybox />
                </Suspense>

                <Stars
                    radius={500}
                    depth={100}
                    count={isMobile ? 1000 : 8000}
                    factor={6}
                    saturation={0.8}
                />

                {/* Center screen selector */}
                <CenterSelector />

                {/* Lighting */}
                <DynamicLighting />

                {/* Ground */}
                <Suspense fallback={null}>
                    <Ground />
                </Suspense>

                {/* District zones */}
                <DistrictZones />

                {/* Flying traffic */}
                <FlyingTraffic />

                {/* Atmospheric effects */}
                {!isMobile && <AtmosphericEffects />}

                {/* Buildings */}
                <Suspense fallback={null}>
                    {buildings.map((b) => (
                        <Building
                            key={b.userId}
                            data={b}
                            bpm={nowPlaying.get(b.userId)?.bpm ?? 0}
                            isPlaying={nowPlaying.get(b.userId)?.isPlaying ?? false}
                            energy={nowPlaying.get(b.userId)?.energy ?? 0.5}
                            nowPlaying={nowPlaying.get(b.userId) ?? null}
                        />
                    ))}
                </Suspense>

                {/* Camera */}
                <CameraController
                    isMobile={isMobile}
                    moveInput={moveInput}
                    lookInput={lookInput}
                    flyTarget={introComplete ? flyTarget : null}
                    onFlyComplete={() => setFlyTarget(null)}
                />

                {/* Intro animation */}
                {!introComplete && flyTarget && (
                    <IntroAnimation
                        target={flyTarget}
                        onComplete={handleIntroComplete}
                    />
                )}

                {/* Post-Processing - The Git City secret sauce */}
                <EffectComposer>
                    <Bloom
                        luminanceThreshold={0.1}
                        luminanceSmoothing={0.9}
                        mipmapBlur
                        intensity={2.5}
                        radius={0.8}
                    />
                    <ChromaticAberration
                        offset={[0.001, 0.001]}
                        blendFunction={BlendFunction.NORMAL}
                    />
                    <Scanline opacity={0.05} density={1.5} />
                    <Noise opacity={0.03} />
                    <Vignette eskil={false} offset={0.1} darkness={1.5} />
                </EffectComposer>
            </Canvas>

            {/* Mobile touch controls */}
            {isMobile && (
                <TouchControls moveInput={moveInput} lookInput={lookInput} />
            )}

            {/* HUD */}
            <div className="hud-overlay top-4 left-4 flex items-center gap-3">
                <div className="glass px-4 py-2 text-sm text-white/70 rounded-lg border border-white/10">
                    <span className="text-spotify-green font-bold">SpotiCity</span>
                    <span className="mx-2">·</span>
                    <span>{buildings.length} {buildings.length === 1 ? "prédio" : "prédios"}</span>
                    {!isMobile && (
                        <span className="ml-2 text-white/40">WASD + Espaço/Shift | Clique: selecionar</span>
                    )}
                    {introComplete && (
                        <span className="ml-2 text-spotify-green animate-pulse">● AO VIVO</span>
                    )}
                </div>

                {/* User Level Badge */}
                {userLevel && (
                    <LevelBadge
                        level={userLevel.level}
                        xp={userLevel.xp}
                        xpToNext={userLevel.xpToNext}
                        xpProgress={userLevel.xpProgress}
                        title={userLevel.title}
                        size="md"
                    />
                )}
            </div>

            {/* Global Event Banner */}
            {globalEventTrack && (
                <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none fade-in">
                    <div className="glass px-6 py-2 rounded-full border border-[magenta]/50 flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full bg-[magenta] animate-ping" />
                        <span className="text-white font-bold text-sm">EVENTO GLOBAL</span>
                        <span className="text-white/60 text-xs">— A cidade está ouvindo {globalEventTrack}!</span>
                    </div>
                </div>
            )}

            {/* V2.1 UI - Right Side Panel (Shop, Leaderboard, etc) */}
            <div className="fixed right-4 top-20 z-40 flex flex-col gap-3">
                <button className="glass px-3 py-2 rounded-lg flex items-center gap-2 border border-white/10 hover:border-white/30 transition-all hover:scale-105 active:scale-95 group">
                    <span className="text-xl">🛒</span>
                    {!isMobile && <span className="text-xs text-white/70 font-bold group-hover:text-white">LOJA VIP</span>}
                </button>
                <button className="glass px-3 py-2 rounded-lg flex items-center gap-2 border border-white/10 hover:border-[#ffcc00]/50 transition-all hover:scale-105 active:scale-95 group">
                    <span className="text-xl">🏆</span>
                    {!isMobile && <span className="text-xs text-white/70 font-bold group-hover:text-white">RANKING</span>}
                </button>
                <button className="glass px-3 py-2 rounded-lg flex items-center gap-2 border border-white/10 hover:border-spotify-green/50 transition-all hover:scale-105 active:scale-95 group">
                    <span className="text-xl">📱</span>
                    {!isMobile && <span className="text-xs text-white/70 font-bold group-hover:text-white">SOCIAL FEED</span>}
                </button>
            </div>

            {/* Controls hint */}
            <div className="hud-overlay bottom-8 left-4">
                <div className="glass px-3 py-1.5 text-xs text-white/40 rounded">
                    {isMobile ? "Joystick: mover | Arrastar: olhar" : "ESC: liberar mouse | E/Click: selecionar prédio"}
                </div>
            </div>

            {/* Building info panel */}
            {selectedBuilding && (
                <BuildingInfo
                    building={selectedBuilding}
                    nowPlaying={nowPlaying.get(selectedBuilding.userId) ?? null}
                    onClose={() => {
                        console.log("Closing BuildingInfo");
                        selectBuilding(null);
                    }}
                    onFlyTo={() => handleFlyTo(selectedBuilding)}
                />
            )}

            {/* Logout button */}
            <div className="hud-overlay bottom-8 right-4 flex items-center gap-2">
                {selectedBuilding && (
                    <span className="text-xs text-white/30">
                        {selectedBuilding.displayName}
                    </span>
                )}
                <button
                    onClick={async () => {
                        const { createClient } = await import("@/lib/supabase/client");
                        const supabase = createClient();
                        await supabase.auth.signOut();
                        window.location.href = "/";
                    }}
                    className="glass px-3 py-1.5 rounded-lg text-xs text-white/60 hover:text-white border border-white/10 hover:border-white/30 transition-colors"
                >
                    Sair
                </button>
            </div>
        </div>
    );
}
