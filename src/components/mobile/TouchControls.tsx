"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import nipplejs from "nipplejs";

interface TouchControlsProps {
    moveInput: React.MutableRefObject<{ x: number; y?: number; z: number }>;
    lookInput: React.MutableRefObject<{ x: number; y: number }>;
}

export default function TouchControls({
    moveInput,
    lookInput,
}: TouchControlsProps) {
    const joystickRef = useRef<HTMLDivElement>(null);
    const lookAreaRef = useRef<HTMLDivElement>(null);
    const [joystickActive, setJoystickActive] = useState(false);

    // Movement joystick (left side)
    useEffect(() => {
        if (!joystickRef.current) return;

        const manager = nipplejs.create({
            zone: joystickRef.current,
            mode: "static",
            position: { left: "60px", bottom: "80px" },
            color: "rgba(255, 0, 255, 0.8)",
            size: 100,
        });

        manager.on("move", (_e, data) => {
            if (data.vector) {
                moveInput.current.x = data.vector.x;
                moveInput.current.z = -data.vector.y; // Invert for forward
            }
        });

        manager.on("start", () => {
            setJoystickActive(true);
        });

        manager.on("end", () => {
            moveInput.current.x = 0;
            moveInput.current.z = 0;
            setJoystickActive(false);
        });

        return () => manager.destroy();
    }, [moveInput]);

    // Look area (right side) — swipe to look
    const lastTouch = useRef<{ x: number; y: number } | null>(null);
    const [looking, setLooking] = useState(false);

    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        const touch = e.touches[0];
        lastTouch.current = { x: touch.clientX, y: touch.clientY };
        setLooking(true);
    }, []);

    const handleTouchMove = useCallback(
        (e: React.TouchEvent) => {
            if (!lastTouch.current) return;
            const touch = e.touches[0];
            const dx = touch.clientX - lastTouch.current.x;
            const dy = touch.clientY - lastTouch.current.y;
            lookInput.current.x += dx * 0.8;
            lookInput.current.y += dy * 0.8;
            lastTouch.current = { x: touch.clientX, y: touch.clientY };
        },
        [lookInput]
    );

    const handleTouchEnd = useCallback(() => {
        lastTouch.current = null;
        setLooking(false);
    }, []);

    return (
        <>
            {/* Movement joystick zone (left) */}
            <div
                ref={joystickRef}
                className="fixed bottom-0 left-0 z-50"
                style={{ width: "40vw", height: "40vh" }}
            >
                {/* Joystick decoration */}
                <div
                    className="absolute left-[35px] bottom-[55px] w-[50px] h-[50px] rounded-full pointer-events-none transition-all duration-200"
                    style={{
                        border: "2px solid rgba(255, 0, 255, 0.5)",
                        boxShadow: joystickActive
                            ? "0 0 20px rgba(255, 0, 255, 0.6), inset 0 0 10px rgba(255, 0, 255, 0.3)"
                            : "none",
                    }}
                />
                <div
                    className="absolute left-[35px] bottom-[55px] pointer-events-none text-[10px] font-bold tracking-wider"
                    style={{
                        color: "rgba(255, 0, 255, 0.6)",
                        transform: "translateY(60px)",
                    }}
                >
                    MOVER
                </div>
            </div>

            {/* Look area (right) */}
            <div
                ref={lookAreaRef}
                className="fixed bottom-0 right-0 z-50"
                style={{ width: "60vw", height: "100vh" }}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {/* Look hint */}
                <div
                    className="absolute bottom-20 right-8 text-xs pointer-events-none transition-opacity duration-200"
                    style={{
                        color: looking ? "rgba(0, 255, 255, 0.8)" : "rgba(255, 255, 255, 0.3)",
                        textShadow: looking ? "0 0 10px rgba(0, 255, 255, 0.8)" : "none",
                    }}
                >
                    <span className="text-[10px] tracking-wider">↔ ARRASTE PARA OLHAR</span>
                </div>
            </div>

            {/* Cyberpunk crosshair */}
            <div
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none"
                style={{
                    filter: looking ? "drop-shadow(0 0 5px rgba(0, 255, 255, 0.8))" : "none",
                    transition: "filter 0.2s",
                }}
            >
                {/* Outer ring */}
                <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full"
                    style={{
                        border: "1px solid rgba(255, 255, 255, 0.3)",
                    }}
                />
                {/* Inner dot */}
                <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full"
                    style={{
                        background: looking ? "rgba(0, 255, 255, 0.9)" : "rgba(255, 255, 255, 0.5)",
                        boxShadow: looking ? "0 0 5px rgba(0, 255, 255, 1)" : "none",
                        transition: "all 0.2s",
                    }}
                />
                {/* Crosshair lines */}
                <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-[1px]"
                    style={{ background: "rgba(255, 255, 255, 0.3)" }}
                />
                <div
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-[1px] h-4"
                    style={{ background: "rgba(255, 255, 255, 0.3)" }}
                />
            </div>

            {/* Mobile HUD elements */}
            <div className="fixed top-4 right-4 z-40 pointer-events-none">
                <div
                    className="px-2 py-1 rounded text-[10px] font-bold"
                    style={{
                        background: "rgba(10, 10, 20, 0.8)",
                        border: "1px solid rgba(255, 0, 255, 0.3)",
                        color: "rgba(255, 0, 255, 0.8)",
                    }}
                >
                    MOBILE
                </div>
            </div>

            {/* Height controls (middle right) */}
            <div className="fixed right-4 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-4 pointer-events-auto">
                <button
                    className="w-12 h-12 rounded-full flex items-center justify-center glass active:bg-white/20 transition-colors border border-white/20 text-white/70 touch-none select-none"
                    onTouchStart={(e) => { e.preventDefault(); moveInput.current.y = 1; }}
                    onTouchEnd={(e) => { e.preventDefault(); moveInput.current.y = 0; }}
                    onMouseDown={() => moveInput.current.y = 1}
                    onMouseUp={() => moveInput.current.y = 0}
                    onMouseLeave={() => moveInput.current.y = 0}
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 4L4 12H9V20H15V12H20L12 4Z" fill="currentColor" />
                    </svg>
                </button>
                <button
                    className="w-12 h-12 rounded-full flex items-center justify-center glass active:bg-white/20 transition-colors border border-white/20 text-white/70 touch-none select-none"
                    onTouchStart={(e) => { e.preventDefault(); moveInput.current.y = -1; }}
                    onTouchEnd={(e) => { e.preventDefault(); moveInput.current.y = 0; }}
                    onMouseDown={() => moveInput.current.y = -1}
                    onMouseUp={() => moveInput.current.y = 0}
                    onMouseLeave={() => moveInput.current.y = 0}
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 20L20 12H15V4H9V12H4L12 20Z" fill="currentColor" />
                    </svg>
                </button>
            </div>
        </>
    );
}
