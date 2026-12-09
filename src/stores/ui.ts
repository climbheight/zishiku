import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TabKey = 'poses' | 'costumes' | 'anime' | 'portraits' | 'expressions'
  | 'hair' | 'dynasties' | 'scenes' | 'lights' | 'props' | 'furniture';

export const TABS: { key: TabKey; label: string; ready: boolean }[] = [
  { key: 'poses', label: '姿势', ready: true },
  { key: 'costumes', label: '服装', ready: true },
  { key: 'anime', label: '动画服装', ready: false },
  { key: 'portraits', label: '人像', ready: false },
  { key: 'expressions', label: '表情', ready: false },
  { key: 'hair', label: '发型', ready: false },
  { key: 'dynasties', label: '历代', ready: false },
  { key: 'scenes', label: '场景', ready: false },
  { key: 'lights', label: '光影', ready: false },
  { key: 'props', label: '道具', ready: false },
  { key: 'furniture', label: '家具', ready: false },
];

type SortKey = 'default' | 'cat' | 'fav';

type UiState = {
  theme: 'light' | 'dark';
  tab: TabKey;
  query: string;
  cats: string[];
  sort: SortKey;
  favOnly: boolean;
  favorites: string[];
  tray: string[];
  allowSensitive: boolean;
  setTheme: (t: 'light' | 'dark') => void;
  setTab: (t: TabKey) => void;
  setQuery: (q: string) => void;
  toggleCat: (c: string) => void;
  clearCats: () => void;
  setSort: (s: SortKey) => void;
  toggleFavOnly: () => void;
  toggleFavorite: (id: string) => void;
  toggleTray: (id: string) => void;
  setAllowSensitive: (v: boolean) => void;
};

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      theme: 'light',
      tab: 'poses',
      query: '',
      cats: [],
      sort: 'default',
      favOnly: false,
      favorites: [],
      tray: [],
      allowSensitive: false,
      setTheme: (theme) => set({ theme }),
      setTab: (tab) => set({ tab, cats: [] }),
      setQuery: (query) => set({ query }),
      toggleCat: (c) =>
        set((s) => ({ cats: s.cats.includes(c) ? s.cats.filter((x) => x !== c) : [...s.cats, c] })),
      clearCats: () => set({ cats: [] }),
      setSort: (sort) => set({ sort }),
      toggleFavOnly: () => set((s) => ({ favOnly: !s.favOnly })),
      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id)
            ? s.favorites.filter((x) => x !== id)
            : [...s.favorites, id],
        })),
      toggleTray: (id) =>
        set((s) => ({
          tray: s.tray.includes(id) ? s.tray.filter((x) => x !== id) : [...s.tray, id],
        })),
      setAllowSensitive: (allowSensitive) => set({ allowSensitive }),
    }),
    {
      name: 'zsk.ui',
      partialize: (s) => ({
        theme: s.theme,
        favorites: s.favorites,
        tray: s.tray,
        sort: s.sort,
      }),
    },
  ),
);
