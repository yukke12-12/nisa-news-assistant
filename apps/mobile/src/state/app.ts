/** アプリ全体の軽量状態（オンボーディング済み・モック認証・開発トグル） */
import { create } from 'zustand';
import { setFailNextRequest } from '../data/mock/mockRepo';

interface AppState {
  hasOnboarded: boolean;
  signedIn: boolean;
  completeOnboarding: () => void;
  signIn: () => void;
  signOut: () => void;
  /** S-11の開発用: 次のリクエストを失敗させてerror状態を確認する */
  triggerMockError: () => void;
}

export const useAppState = create<AppState>((set) => ({
  hasOnboarded: false,
  signedIn: false,
  completeOnboarding: () => set({ hasOnboarded: true }),
  signIn: () => set({ signedIn: true }),
  signOut: () => set({ signedIn: false }),
  triggerMockError: () => setFailNextRequest(true),
}));
