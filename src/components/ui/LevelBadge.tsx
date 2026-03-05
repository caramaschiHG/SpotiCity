"use client";

import { useMemo } from "react";
import { getLevelColor } from "@/lib/xpSystem";

interface LevelBadgeProps {
  level: number;
  xp?: number;
  xpToNext?: number;
  xpProgress?: number;
  title?: string;
  showDetails?: boolean;
  size?: "sm" | "md" | "lg";
}

export default function LevelBadge({
  level,
  xp = 0,
  xpToNext = 100,
  xpProgress = 0,
  title,
  showDetails = true,
  size = "md",
}: LevelBadgeProps) {
  const color = useMemo(() => getLevelColor(level), [level]);

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-2 text-base",
  };

  const levelSizeClasses = {
    sm: "w-5 h-5 text-[10px]",
    md: "w-6 h-6 text-xs",
    lg: "w-8 h-8 text-sm",
  };

  return (
    <div className={`glass rounded-lg border border-white/10 ${sizeClasses[size]}`}>
      <div className="flex items-center gap-2">
        {/* Level Circle */}
        <div
          className={`${levelSizeClasses[size]} rounded-full flex items-center justify-center font-bold text-black`}
          style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}40` }}
        >
          {level}
        </div>

        {/* Details */}
        {showDetails && (
          <div className="flex flex-col min-w-[80px]">
            {title && (
              <span className="text-white/80 font-medium truncate max-w-[180px]">
                {title}
              </span>
            )}
            <div className="flex items-center gap-1.5">
              {/* XP Progress Bar */}
              <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden min-w-[60px]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${xpProgress}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
              <span className="text-white/50 text-[10px]">
                {xp}/{xpToNext}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Compact version for minimal UI
export function LevelBadgeCompact({ level }: { level: number }) {
  const color = getLevelColor(level);

  return (
    <div
      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-black border border-white/20"
      style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}60` }}
      title={`Nível ${level}`}
    >
      {level}
    </div>
  );
}
