-- ローカル開発用シード（supabase db reset で自動適用）。
-- 素材ライブラリの本実装はPhase 2以降。ここでは動作確認用の最小限のみ。

insert into public.assets (category, name, tags, storage_path, is_premium, sort_order)
values
  ('background', 'そらのはら', '{"そら","くさはら","ひるま"}', 'assets/backgrounds/sky-meadow.png', false, 0),
  ('character', 'ことりのピッピ', '{"とり","どうぶつ"}', 'assets/characters/bird.png', false, 0),
  ('prop', 'おほしさま', '{"ほし","よる"}', 'assets/props/star.png', false, 0)
on conflict do nothing;
