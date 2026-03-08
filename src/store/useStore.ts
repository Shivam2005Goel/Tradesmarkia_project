import { create } from 'zustand';

export type User = {
  uid: string;
  displayName: string;
  isAnonymous: boolean;
  color: string;
};

interface AppState {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
}

export const useStore = create<AppState>((set) => ({
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user }),
}));
