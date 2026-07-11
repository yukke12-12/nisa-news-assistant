import { MAX_HISTORY, useEditor } from '../editor';

jest.useFakeTimers();

const load = (n = 0) => {
  useEditor.getState().load('page-1', []);
  for (let i = 0; i < n; i++) useEditor.getState().addAssetElement('ch-1');
};

describe('エディタストア（S-07）', () => {
  afterEach(() => {
    jest.clearAllTimers();
  });

  it('素材追加→選択状態になり、要素が増える', () => {
    load();
    useEditor.getState().addAssetElement('ch-1');
    const s = useEditor.getState();
    expect(s.elements).toHaveLength(1);
    expect(s.selectedId).toBe(s.elements[0].id);
    expect(s.elements[0].transform).toEqual({ x: 0.5, y: 0.5, scale: 1, rotation: 0, flipX: false });
  });

  it('transformのコミットが正規化座標のままundo/redoできる', () => {
    load(1);
    const id = useEditor.getState().elements[0].id;
    useEditor.getState().commitTransform(id, { x: 0.2, y: 0.8, scale: 2, rotation: 1.5, flipX: false });
    expect(useEditor.getState().elements[0].transform.x).toBe(0.2);

    useEditor.getState().undo();
    expect(useEditor.getState().elements[0].transform.x).toBe(0.5);

    useEditor.getState().redo();
    expect(useEditor.getState().elements[0].transform.x).toBe(0.2);
  });

  it('undoスタックは最大50でそれ以上は古いものから捨てる', () => {
    load(1);
    const id = useEditor.getState().elements[0].id;
    for (let i = 0; i < MAX_HISTORY + 20; i++) {
      useEditor.getState().commitTransform(id, { x: i / 100, y: 0.5, scale: 1, rotation: 0, flipX: false });
    }
    expect(useEditor.getState().undoStack.length).toBe(MAX_HISTORY);
  });

  it('複製は少しずらした位置に追加され、削除で選択が解除される', () => {
    load(1);
    const id = useEditor.getState().elements[0].id;
    useEditor.getState().duplicate(id);
    const s1 = useEditor.getState();
    expect(s1.elements).toHaveLength(2);
    expect(s1.elements[1].transform.x).toBeCloseTo(0.56);

    useEditor.getState().select(s1.elements[1].id);
    useEditor.getState().remove(s1.elements[1].id);
    const s2 = useEditor.getState();
    expect(s2.elements).toHaveLength(1);
    expect(s2.selectedId).toBeNull();
  });

  it('前面/背面の入れ替えでz_indexが振り直される', () => {
    load(2);
    const [a, b] = useEditor.getState().elements;
    useEditor.getState().changeZ(a.id, 'front');
    const after = useEditor.getState().elements;
    expect(after.find((e) => e.id === a.id)!.z_index).toBe(1);
    expect(after.find((e) => e.id === b.id)!.z_index).toBe(0);
  });

  it('新規操作でredoスタックはクリアされる', () => {
    load(1);
    const id = useEditor.getState().elements[0].id;
    useEditor.getState().commitTransform(id, { x: 0.1, y: 0.1, scale: 1, rotation: 0, flipX: false });
    useEditor.getState().undo();
    expect(useEditor.getState().redoStack.length).toBe(1);
    useEditor.getState().addAssetElement('pr-1');
    expect(useEditor.getState().redoStack.length).toBe(0);
  });
});
