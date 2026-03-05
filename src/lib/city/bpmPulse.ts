/**
 * BPM → pulsation math.
 * Advanced beat detection and visual pulse effects.
 */

export interface PulseData {
    bpm: number;
    energy: number;
    valence: number;
    isPlaying: boolean;
}

/**
 * Calculate base pulse value (0-1) synced to BPM
 */
export function calcPulse(bpm: number, elapsedTime: number): number {
    if (bpm <= 0) return 0;
    const beatsPerSecond = bpm / 60;
    const phase = (elapsedTime * beatsPerSecond * Math.PI * 2) % (Math.PI * 2);
    // Map sine from [-1,1] to [0,1] with sharper peaks
    const sine = Math.sin(phase);
    return Math.pow((sine + 1) / 2, 2);
}

/**
 * Calculate kick drum pulse (sharper attack)
 */
export function calcKickPulse(bpm: number, elapsedTime: number): number {
    if (bpm <= 0) return 0;
    const beatsPerSecond = bpm / 60;
    const beat = (elapsedTime * beatsPerSecond) % 1;
    // Exponential decay for kick effect
    return Math.exp(-beat * 8) * (beat < 0.3 ? 1 : 0);
}

/**
 * Calculate snare pulse (off-beat)
 */
export function calcSnarePulse(bpm: number, elapsedTime: number): number {
    if (bpm <= 0) return 0;
    const beatsPerSecond = bpm / 60;
    const beat = (elapsedTime * beatsPerSecond + 0.5) % 1; // Offset by half beat
    return Math.exp(-beat * 10) * (beat < 0.2 ? 0.7 : 0);
}

/**
 * Scale factor for building pulsation with energy multiplier
 */
export function calcPulseScale(
    bpm: number, 
    elapsedTime: number, 
    energy: number = 0.5
): number {
    const pulse = calcPulse(bpm, elapsedTime);
    const kick = calcKickPulse(bpm, elapsedTime);
    // More energetic songs = more pronounced pulse
    const scaleEffect = 0.02 + energy * 0.06;
    return 1 + (pulse + kick) * scaleEffect;
}

/**
 * Emissive intensity multiplier with energy
 */
export function calcPulseEmissive(
    bpm: number,
    elapsedTime: number,
    baseIntensity: number,
    energy: number = 0.5
): number {
    const pulse = calcPulse(bpm, elapsedTime);
    const kick = calcKickPulse(bpm, elapsedTime);
    const intensityRange = 0.5 + energy * 0.5;
    return baseIntensity * (0.6 + (pulse + kick) * intensityRange);
}

/**
 * Color shift based on valence (happiness)
 */
export function calcValenceColorShift(
    baseColor: string,
    valence: number,
    pulse: number
): string {
    // Parse base color
    const r = parseInt(baseColor.slice(1, 3), 16);
    const g = parseInt(baseColor.slice(3, 5), 16);
    const b = parseInt(baseColor.slice(5, 7), 16);
    
    // Shift towards warmer colors for high valence, cooler for low
    const shift = (valence - 0.5) * pulse * 0.3;
    
    const newR = Math.min(255, Math.max(0, Math.round(r + shift * 255)));
    const newG = Math.min(255, Math.max(0, Math.round(g - Math.abs(shift) * 50)));
    const newB = Math.min(255, Math.max(0, Math.round(b - shift * 255)));
    
    return `#${newR.toString(16).padStart(2, "0")}${newG.toString(16).padStart(2, "0")}${newB.toString(16).padStart(2, "0")}`;
}

/**
 * Particle emission rate based on energy
 */
export function calcParticleRate(energy: number, isPlaying: boolean): number {
    if (!isPlaying) return 0;
    return Math.floor(energy * 20); // 0-20 particles per frame
}

/**
 * Building glow intensity based on multiple factors
 */
export function calcBuildingGlow(
    bpm: number,
    energy: number,
    isPlaying: boolean,
    elapsedTime: number
): number {
    if (!isPlaying) return 0.3;
    
    const pulse = calcPulse(bpm, elapsedTime);
    const baseGlow = 0.5 + energy * 0.5;
    return baseGlow + pulse * energy;
}

/**
 * Window flicker pattern based on user activity
 */
export function calcWindowFlicker(
    userId: string,
    time: number,
    density: number
): number {
    // Pseudo-random but deterministic per user
    const seed = userId.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const flicker = Math.sin(time * 5 + seed) * 0.5 + 0.5;
    return flicker * density;
}

/**
 * Beat prediction - when will the next beat hit?
 */
export function getNextBeatTime(bpm: number, elapsedTime: number): number {
    const beatDuration = 60 / bpm;
    const currentBeat = Math.floor(elapsedTime / beatDuration);
    return (currentBeat + 1) * beatDuration;
}

/**
 * Beat progress (0-1) through current beat
 */
export function getBeatProgress(bpm: number, elapsedTime: number): number {
    const beatDuration = 60 / bpm;
    return (elapsedTime % beatDuration) / beatDuration;
}

/**
 * Multiplier for synced visual effects (every 4 beats, etc)
 */
export function getSyncedMultiplier(
    bpm: number, 
    elapsedTime: number, 
    beatsPerMeasure: number = 4
): number {
    const beatDuration = 60 / bpm;
    const measureDuration = beatDuration * beatsPerMeasure;
    const progress = (elapsedTime % measureDuration) / measureDuration;
    // Peak at start of measure
    return Math.exp(-progress * 4);
}
