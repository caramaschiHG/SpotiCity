"use client";

import { useState, useEffect } from "react";
import type { DeviceType } from "@/lib/types";

export function useDeviceType(): DeviceType {
    const [device, setDevice] = useState<DeviceType>("desktop");

    useEffect(() => {
        function detect() {
            const w = window.innerWidth;
            const hasTouch = navigator.maxTouchPoints > 0;
            if (w <= 768 && hasTouch) setDevice("mobile");
            else if (w <= 1024 && hasTouch) setDevice("tablet");
            else setDevice("desktop");
        }
        detect();
        window.addEventListener("resize", detect);
        return () => window.removeEventListener("resize", detect);
    }, []);

    return device;
}
