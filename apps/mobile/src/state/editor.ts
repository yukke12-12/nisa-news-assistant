/**
 * ページエディタの状態（S-07/S-08）。
 * - page_elements.transform は正規化座標(0-1)。判型が変わっても崩れない
 * - ジェスチャ中はreanimated shared valueで動かし、確定時のみここへコミットする
 * - undo/redoスタック（最大50）
 * - 自動保存は2秒デバウンス（コミットのたびにスケジュール）
 */
import type { ElementTransform, PageElement } from '@ehontane/shared';
import { create } from 'zustand';
import { repo } from '../data';

export const MAX_HISTORY = 50;
const AUTOSAVE_DEBOUNCE_MS = 2000;

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

interface EditorState {
  pageId: string | null;
  elements: PageElement[];
  selectedId: string | null;
  undoStack: PageElement[][];
  redoStack: PageElement[][];
  saveState: SaveState;

  load(pageId: string, elements: PageElement[]): void;
  select(id: string | null): void;
  addAssetElement(assetId: string): void;
  commitTransform(id: string, transform: ElementTransform): void;
  toggleFlip(id: string): void;
  changeZ(id: string, dir: 'front' | 'back'): void;
  duplicate(id: string): void;
  remove(id: string): void;
  undo(): void;
  redo(): void;
  flushSave(): Promise<void>;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let elementSeq = 1;

function scheduleAutosave(get: () => EditorState, set: (p: Partial<EditorState>) => void) {
  if (saveTimer) clearTimeout(saveTimer);
  set({ saveState: 'dirty' });
  saveTimer = setTimeout(() => void persist(get, set), AUTOSAVE_DEBOUNCE_MS);
}

async function persist(get: () => EditorState, set: (p: Partial<EditorState>) => void) {
  const { pageId, elements } = get();
  if (!pageId) return;
  set({ saveState: 'saving' });
  try {
    await repo.savePageElements(pageId, elements);
    set({ saveState: 'saved' });
  } catch {
    set({ saveState: 'error' });
  }
}

/** 変更前のスナップショットをundo履歴に積む（最大50） */
function pushHistory(state: EditorState): Pick<EditorState, 'undoStack' | 'redoStack'> {
  return {
    undoStack: [...state.undoStack.slice(-(MAX_HISTORY - 1)), state.elements],
    redoStack: [],
  };
}

export const useEditor = create<EditorState>((set, get) => ({
  pageId: null,
  elements: [],
  selectedId: null,
  undoStack: [],
  redoStack: [],
  saveState: 'idle',

  load(pageId, elements) {
    if (saveTimer) clearTimeout(saveTimer);
    set({ pageId, elements, selectedId: null, undoStack: [], redoStack: [], saveState: 'idle' });
  },

  select(id) {
    set({ selectedId: id });
  },

  addAssetElement(assetId) {
    const state = get();
    if (!state.pageId) return;
    const el: PageElement = {
      id: `el-${Date.now()}-${elementSeq++}`,
      page_id: state.pageId,
      kind: 'asset',
      asset_id: assetId,
      content: null,
      transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0, flipX: false },
      z_index: state.elements.length,
      style: null,
    };
    set({ ...pushHistory(state), elements: [...state.elements, el], selectedId: el.id });
    scheduleAutosave(get, set);
  },

  commitTransform(id, transform) {
    const state = get();
    set({
      ...pushHistory(state),
      elements: state.elements.map((e) => (e.id === id ? { ...e, transform } : e)),
    });
    scheduleAutosave(get, set);
  },

  toggleFlip(id) {
    const state = get();
    set({
      ...pushHistory(state),
      elements: state.elements.map((e) =>
        e.id === id ? { ...e, transform: { ...e.transform, flipX: !e.transform.flipX } } : e,
      ),
    });
    scheduleAutosave(get, set);
  },

  changeZ(id, dir) {
    const state = get();
    const sorted = [...state.elements].sort((a, b) => a.z_index - b.z_index);
    const idx = sorted.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const swapWith = dir === 'front' ? idx + 1 : idx - 1;
    if (swapWith < 0 || swapWith >= sorted.length) return;
    [sorted[idx], sorted[swapWith]] = [sorted[swapWith], sorted[idx]];
    set({
      ...pushHistory(state),
      elements: sorted.map((e, i) => ({ ...e, z_index: i })),
    });
    scheduleAutosave(get, set);
  },

  duplicate(id) {
    const state = get();
    const src = state.elements.find((e) => e.id === id);
    if (!src) return;
    const copy: PageElement = {
      ...src,
      id: `el-${Date.now()}-${elementSeq++}`,
      transform: {
        ...src.transform,
        x: Math.min(1, src.transform.x + 0.06),
        y: Math.min(1, src.transform.y + 0.06),
      },
      z_index: state.elements.length,
    };
    set({ ...pushHistory(state), elements: [...state.elements, copy], selectedId: copy.id });
    scheduleAutosave(get, set);
  },

  remove(id) {
    const state = get();
    set({
      ...pushHistory(state),
      elements: state.elements.filter((e) => e.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    });
    scheduleAutosave(get, set);
  },

  undo() {
    const state = get();
    const prev = state.undoStack.at(-1);
    if (!prev) return;
    set({
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack.slice(-(MAX_HISTORY - 1)), state.elements],
      elements: prev,
      selectedId: null,
    });
    scheduleAutosave(get, set);
  },

  redo() {
    const state = get();
    const next = state.redoStack.at(-1);
    if (!next) return;
    set({
      redoStack: state.redoStack.slice(0, -1),
      undoStack: [...state.undoStack.slice(-(MAX_HISTORY - 1)), state.elements],
      elements: next,
      selectedId: null,
    });
    scheduleAutosave(get, set);
  },

  async flushSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    await persist(get, set);
  },
}));
