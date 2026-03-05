import { create } from "zustand";
import type { BuildingData, NowPlayingData, CityState } from "@/lib/types";

export const useCityStore = create<CityState>((set) => ({
    buildings: [],
    selectedBuilding: null,
    myBuilding: null,
    nowPlaying: new Map<string, NowPlayingData>(),

    setBuildings: (buildings: BuildingData[]) => set({ buildings }),

    selectBuilding: (building: BuildingData | null) =>
        set({ selectedBuilding: building }),

    setMyBuilding: (building: BuildingData) =>
        set({ myBuilding: building }),

    updateNowPlaying: (userId: string, data: NowPlayingData) =>
        set((state) => {
            const next = new Map(state.nowPlaying);
            next.set(userId, data);
            return { nowPlaying: next };
        }),
}));
