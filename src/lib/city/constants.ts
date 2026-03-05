export interface BuildingColors {
    windowLit: string[];
    windowOff: string;
    face: string;
    roof: string;
    accent: string;
}

export interface CityTheme {
    name: string;
    sky: [number, string][];
    fogColor: string;
    fogNear: number;
    fogFar: number;
    ambientColor: string;
    ambientIntensity: number;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    fillColor: string;
    fillIntensity: number;
    fillPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    groundColor: string;
    grid1: string;
    grid2: string;
    roadMarkingColor: string;
    sidewalkColor: string;
    building: BuildingColors;
}

// Genre to color mapping
export const GENRE_COLORS: Record<string, { primary: string; secondary: string; accent: string }> = {
    // Pop
    pop: { primary: "#ff00ff", secondary: "#ff40c0", accent: "#ff80ff" },
    "dance pop": { primary: "#ff00ff", secondary: "#ff40c0", accent: "#ff80ff" },
    "electropop": { primary: "#ff00ff", secondary: "#ff40c0", accent: "#ff80ff" },
    "synth pop": { primary: "#ff00ff", secondary: "#ff40c0", accent: "#ff80ff" },
    
    // Rap / Hip Hop
    rap: { primary: "#9d00ff", secondary: "#c040ff", accent: "#e080ff" },
    "hip hop": { primary: "#9d00ff", secondary: "#c040ff", accent: "#e080ff" },
    trap: { primary: "#9d00ff", secondary: "#c040ff", accent: "#e080ff" },
    "drill": { primary: "#9d00ff", secondary: "#c040ff", accent: "#e080ff" },
    
    // Electronic
    electronic: { primary: "#00ffff", secondary: "#40e0ff", accent: "#80ffff" },
    techno: { primary: "#00ffff", secondary: "#40e0ff", accent: "#80ffff" },
    house: { primary: "#00ffff", secondary: "#40e0ff", accent: "#80ffff" },
    trance: { primary: "#00ffff", secondary: "#40e0ff", accent: "#80ffff" },
    dubstep: { primary: "#00ffff", secondary: "#40e0ff", accent: "#80ffff" },
    edm: { primary: "#00ffff", secondary: "#40e0ff", accent: "#80ffff" },
    
    // Indie / Alternative
    indie: { primary: "#00ff88", secondary: "#40ffaa", accent: "#80ffcc" },
    "indie pop": { primary: "#00ff88", secondary: "#40ffaa", accent: "#80ffcc" },
    "indie rock": { primary: "#00ff88", secondary: "#40ffaa", accent: "#80ffcc" },
    alternative: { primary: "#00ff88", secondary: "#40ffaa", accent: "#80ffcc" },
    rock: { primary: "#00ff88", secondary: "#40ffaa", accent: "#80ffcc" },
    
    // R&B / Soul
    "r&b": { primary: "#ff4080", secondary: "#ff6090", accent: "#ff80a0" },
    soul: { primary: "#ff4080", secondary: "#ff6090", accent: "#ff80a0" },
    funk: { primary: "#ff4080", secondary: "#ff6090", accent: "#ff80a0" },
    
    // Jazz / Classical
    jazz: { primary: "#ffaa00", secondary: "#ffcc40", accent: "#ffee80" },
    classical: { primary: "#ffaa00", secondary: "#ffcc40", accent: "#ffee80" },
    
    // Latin
    reggaeton: { primary: "#ff5500", secondary: "#ff7740", accent: "#ff9980" },
    latin: { primary: "#ff5500", secondary: "#ff7740", accent: "#ff9980" },
    salsa: { primary: "#ff5500", secondary: "#ff7740", accent: "#ff9980" },
    
    // Default
    default: { primary: "#c0c0c0", secondary: "#e0e0e0", accent: "#ffffff" },
};

// Get color for a genre
export function getGenreColor(genre: string): string {
    const normalized = genre.toLowerCase().trim();
    
    // Direct match
    if (GENRE_COLORS[normalized]) {
        return GENRE_COLORS[normalized].primary;
    }
    
    // Partial match
    for (const [key, colors] of Object.entries(GENRE_COLORS)) {
        if (normalized.includes(key) || key.includes(normalized)) {
            return colors.primary;
        }
    }
    
    return GENRE_COLORS.default.primary;
}

// District definitions
export interface District {
    id: string;
    name: string;
    genre: string;
    color: string;
    x: number;
    z: number;
    radius: number;
    description: string;
}

export const DISTRICTS: District[] = [
    {
        id: "pop",
        name: "POP DISTRICT",
        genre: "pop",
        color: "#ff00ff",
        x: 400,
        z: 400,
        radius: 200,
        description: "Onde os hits brilham mais forte",
    },
    {
        id: "rap",
        name: "RAP CENTRAL",
        genre: "rap",
        color: "#9d00ff",
        x: -400,
        z: 400,
        radius: 200,
        description: "Batidas pesadas e letras afiadas",
    },
    {
        id: "electro",
        name: "ELECTRO ZONE",
        genre: "electronic",
        color: "#00ffff",
        x: 400,
        z: -400,
        radius: 200,
        description: "Pulsação digital infinita",
    },
    {
        id: "indie",
        name: "INDIE VILLAGE",
        genre: "indie",
        color: "#00ff88",
        x: -400,
        z: -400,
        radius: 200,
        description: "Vibes alternativas e autênticas",
    },
];

// Get district for position
export function getDistrictAtPosition(x: number, z: number): District | null {
    for (const district of DISTRICTS) {
        const dx = x - district.x;
        const dz = z - district.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < district.radius) {
            return district;
        }
    }
    return null;
}

// Main city theme
export const THEMES: CityTheme[] = [
    {
        name: "Neon",
        sky: [
            [0, "#050010"],
            [0.2, "#0a0020"],
            [0.4, "#150038"],
            [0.6, "#200040"],
            [0.8, "#150030"],
            [1, "#080018"],
        ],
        fogColor: "#1a0a30",
        fogNear: 300,
        fogFar: 2000,
        ambientColor: "#6040a0",
        ambientIntensity: 0.15,
        sunColor: "#8040e0",
        sunIntensity: 0.6,
        sunPos: [300, 120, -200],
        fillColor: "#00c0e0",
        fillIntensity: 0.3,
        fillPos: [-200, 50, 150],
        hemiSky: "#8040d0",
        hemiGround: "#1a1020",
        hemiIntensity: 0.4,
        groundColor: "#080808",
        grid1: "#00ffff",
        grid2: "#ff00ff",
        roadMarkingColor: "#c060e0",
        sidewalkColor: "#121212",
        building: {
            windowLit: ["#ff00ff", "#00ffff", "#9d00ff", "#ff4080", "#00ff88"],
            windowOff: "#0a0810",
            face: "#0a0a18",
            roof: "#1a0830",
            accent: "#ff00ff",
        },
    }
];

export const DEFAULT_THEME = THEMES[0];

// Building sizing constants
export const BUILDING_CONFIG = {
    MIN_HEIGHT: 5,
    MAX_HEIGHT: 120,
    MIN_WIDTH: 1,
    MAX_WIDTH: 5,
    HEIGHT_PER_HOUR: 2, // Height units per listening hour
    WIDTH_PER_PLAYLIST: 0.5, // Width units per playlist
};

// Calculate building dimensions from Spotify data
export function calculateBuildingDimensions(
    totalMinutes: number,
    playlistCount: number,
    genre: string
): { height: number; width: number; color: string } {
    const hours = totalMinutes / 60;
    
    const height = Math.min(
        BUILDING_CONFIG.MAX_HEIGHT,
        Math.max(BUILDING_CONFIG.MIN_HEIGHT, hours * BUILDING_CONFIG.HEIGHT_PER_HOUR)
    );
    
    const width = Math.min(
        BUILDING_CONFIG.MAX_WIDTH,
        Math.max(BUILDING_CONFIG.MIN_WIDTH, playlistCount * BUILDING_CONFIG.WIDTH_PER_PLAYLIST)
    );
    
    const color = getGenreColor(genre);
    
    return { height, width, color };
}
