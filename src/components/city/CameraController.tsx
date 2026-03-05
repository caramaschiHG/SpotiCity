"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CameraControllerProps {
    isMobile: boolean;
    /** Movement input from joystick or WASD: {x, y, z} normalized -1 to 1 */
    moveInput: React.MutableRefObject<{ x: number; y?: number; z: number }>;
    /** Look input from swipe or mouse */
    lookInput: React.MutableRefObject<{ x: number; y: number }>;
    /** Target position to fly to (or null) */
    flyTarget: THREE.Vector3 | null;
    onFlyComplete?: () => void;
}

const MOVE_SPEED_DESKTOP = 0.8;
const MOVE_SPEED_MOBILE = 0.5;
const LOOK_SPEED = 0.003;
const FLY_SPEED = 0.03;
const MIN_HEIGHT = 5;
const MAX_HEIGHT = 150;

export default function CameraController({
    isMobile,
    moveInput,
    lookInput,
    flyTarget,
    onFlyComplete,
}: CameraControllerProps) {
    const { camera } = useThree();
    const euler = useRef(new THREE.Euler(0, 0, 0, "YXZ"));
    const isFlying = useRef(false);

    useFrame(() => {
        // ===== Fly-to animation =====
        if (flyTarget) {
            const target = flyTarget.clone();
            target.y = Math.max(target.y + 30, 40); // Hover above
            const dist = camera.position.distanceTo(target);
            if (dist > 5) {
                camera.position.lerp(target, FLY_SPEED);
                camera.lookAt(flyTarget);
                isFlying.current = true;
                return;
            } else {
                isFlying.current = false;
                onFlyComplete?.();
            }
        }

        // ===== Look rotation =====
        const lx = lookInput.current.x;
        const ly = lookInput.current.y;
        if (Math.abs(lx) > 0.001 || Math.abs(ly) > 0.001) {
            euler.current.setFromQuaternion(camera.quaternion);
            euler.current.y -= lx * LOOK_SPEED;
            euler.current.x -= ly * LOOK_SPEED;
            euler.current.x = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, euler.current.x));
            camera.quaternion.setFromEuler(euler.current);
        }

        // ===== Movement =====
        const mx = moveInput.current.x;
        const my = moveInput.current.y || 0;
        const mz = moveInput.current.z;
        if (Math.abs(mx) > 0.01 || Math.abs(my) > 0.01 || Math.abs(mz) > 0.01) {
            const speed = isMobile ? MOVE_SPEED_MOBILE : MOVE_SPEED_DESKTOP;
            const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
            const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
            const up = new THREE.Vector3(0, 1, 0);

            // Flatten to XZ plane
            forward.y = 0;
            forward.normalize();
            right.y = 0;
            right.normalize();

            camera.position.add(forward.multiplyScalar(mz * speed));
            camera.position.add(right.multiplyScalar(mx * speed));
            camera.position.add(up.multiplyScalar(my * speed)); // Apply height control

            // Clamp height
            camera.position.y = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, camera.position.y));
        }

        // Reset look input (consumed)
        lookInput.current.x = 0;
        lookInput.current.y = 0;
    });

    return null; // Imperative controller — no JSX output
}
