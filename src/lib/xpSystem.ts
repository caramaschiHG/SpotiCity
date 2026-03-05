/**
 * XP System - Gamification based on listening hours
 * 
 * Formula:
 * - 1 hour listened = 10 XP
 * - Level = floor(sqrt(XP / 100)) + 1
 * - XP to next level = (current_level^2) * 100
 */

export interface UserLevel {
  level: number;
  xp: number;
  xpToNext: number;
  xpProgress: number; // 0-100 percentage
  totalHours: number;
  title: string;
}

// Level titles (inspired by music/urban themes)
const LEVEL_TITLES: Record<number, string> = {
  1: "Novato do Vinyl",
  2: "Caçador de Sons",
  3: "DJ de Quarto",
  4: "Curador de Playlist",
  5: "Conhecedor de Bares",
  6: "Produtor Independente",
  7: "A&R Descobridor",
  8: "Estrela do Underground",
  9: "Headliner Local",
  10: "Ícone da Cena",
  11: "Produtor Platinum",
  12: "Lenda do Vinyl",
  13: "Magnata Musical",
  14: "Visionário Sonoro",
  15: "Deus do BPM",
};

// Calculate XP from listening hours
export function calculateXPFromHours(hours: number): number {
  return Math.floor(hours * 10);
}

// Calculate level from XP
export function calculateLevel(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

// Calculate XP needed for next level
export function getXPToNextLevel(level: number): number {
  return level * level * 100;
}

// Get title for level
export function getLevelTitle(level: number): string {
  return LEVEL_TITLES[level] || "Lenda Suprema";
}

// Calculate complete user level data
export function calculateUserLevel(xp: number, totalHours: number): UserLevel {
  const level = calculateLevel(xp);
  const xpToNext = getXPToNextLevel(level);
  const xpForCurrentLevel = getXPToNextLevel(level - 1);
  const xpProgress = Math.min(100, Math.round(
    ((xp - xpForCurrentLevel) / (xpToNext - xpForCurrentLevel)) * 100
  ));
  
  return {
    level,
    xp,
    xpToNext,
    xpProgress,
    totalHours,
    title: getLevelTitle(level),
  };
}

// Estimate listening hours from Spotify data
export function estimateListeningHours(
  topTracks: { duration_ms: number; popularity: number }[],
  recentlyPlayed: { track: { duration_ms: number } }[] = []
): number {
  // Estimate based on top tracks (assuming ~50 plays each for top tracks)
  const topTracksHours = topTracks.reduce((acc, track) => {
    const estimatedPlays = Math.max(10, track.popularity / 2);
    return acc + (track.duration_ms * estimatedPlays) / (1000 * 60 * 60);
  }, 0);
  
  // Recently played gives us recent activity
  const recentHours = recentlyPlayed.reduce((acc, item) => {
    return acc + (item.track.duration_ms) / (1000 * 60 * 60);
  }, 0);
  
  // Combine with a multiplier for historical data
  return Math.round((topTracksHours + recentHours * 4) * 10) / 10;
}

// Level colors for UI
export function getLevelColor(level: number): string {
  if (level >= 15) return "#FFD700"; // Gold
  if (level >= 10) return "#FF1493"; // Deep Pink
  if (level >= 7) return "#00FFFF"; // Cyan
  if (level >= 5) return "#8B00FF"; // Purple
  if (level >= 3) return "#1db954"; // Spotify Green
  return "#888888"; // Gray for beginners
}
