# 05. データモデル

## ER概要

```
users (Supabase Auth)
  ├─ child_profiles  1:N
  ├─ books           1:N
  │    └─ pages      1:N
  │         └─ page_elements 1:N（手作りモードの素材配置）
  ├─ quotas          1:1（月次生成枠）
  └─ exports         1:N（PDF出力履歴）
assets（素材マスタ、全ユーザー共有・読み取り専用）
```

## テーブル定義

### child_profiles
| カラム | 型 | 備考 |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK→auth.users | RLS基準 |
| name | text | 子どもの名前（暗号化は将来検討） |
| age | int | 2〜12 |
| gender | text nullable | 'boy'/'girl'/null |
| favorites | text[] | 好きなもの最大3 |
| created_at | timestamptz | |

### books
| カラム | 型 | 備考 |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| child_profile_id | uuid FK nullable | 手作りモードはnull可 |
| title | text | |
| status | text | 'draft' / 'generating' / 'complete' |
| origin | text | 'ai' / 'manual' |
| style_preset | text nullable | 'watercolor'/'crayon'/'anime'/'kirie' |
| theme | text nullable | AI生成時のテーマ |
| page_count | int | 8/12/16 |
| format | text | 'square148' / 'a5_landscape' |
| character_sheet | jsonb nullable | AI挿絵の一貫性用 |
| cover_image_path | text nullable | Storage参照 |
| created_at / updated_at | timestamptz | |

### pages
| カラム | 型 | 備考 |
|---|---|---|
| id | uuid PK | |
| book_id | uuid FK | on delete cascade |
| page_number | int | 表紙=0、裏表紙=999 |
| text | text | 本文 |
| text_style | jsonb | フォント・サイズ・色・縦横・ふりがな（部分指定。デフォルト`{}`、未指定キーはアプリ既定値を適用） |
| illustration_path | text nullable | AI挿絵のStorage参照 |
| illustration_prompt | text nullable | 再生成用 |
| illustration_status | text | 'pending'/'generating'/'done'/'failed' |
| background_color | text | |
| updated_at | timestamptz | |

UNIQUE(book_id, page_number)

### page_elements（手作りモードの配置要素）
| カラム | 型 | 備考 |
|---|---|---|
| id | uuid PK | |
| page_id | uuid FK | on delete cascade |
| kind | text | 'asset' / 'textbox' |
| asset_id | uuid FK→assets nullable | kind='asset'時 |
| content | text nullable | kind='textbox'時 |
| transform | jsonb | {x, y, scale, rotation, flipX} 正規化座標(0-1) |
| z_index | int | |
| style | jsonb nullable | テキスト装飾 |

### assets（素材マスタ）
| カラム | 型 | 備考 |
|---|---|---|
| id | uuid PK | |
| category | text | 'background'/'character'/'prop' |
| name | text | |
| tags | text[] | 検索用 |
| storage_path | text | |
| is_premium | bool | v1.1課金開放用 |
| sort_order | int | |

### quotas
| カラム | 型 | 備考 |
|---|---|---|
| user_id | uuid PK FK | |
| month | text | 'YYYY-MM' 複合PK |
| generation_credits_used | numeric | 1冊=1.0、挿絵1枚再生成=0.1 |
| limit_credits | numeric | 無料=3.0、サブスク=999 |

### exports
| カラム | 型 | 備考 |
|---|---|---|
| id | uuid PK | |
| book_id | uuid FK | |
| user_id | uuid FK | |
| format / imposition | text / bool | 判型・面付け |
| watermarked | bool | |
| storage_path | text | exports/、7日で自動削除 |
| created_at | timestamptz | |

## Storageバケット
| バケット | 公開 | 内容 |
|---|---|---|
| `illustrations` | 非公開 | AI挿絵（{book_id}/{page}.png ＋ サムネ） |
| `exports` | 非公開 | 出力PDF（署名URL24h、7日でlifecycle削除） |
| `assets` | 非公開（アプリはCDNキャッシュ経由） | 素材ライブラリ |

## RLSポリシー方針
- child_profiles / books / pages / page_elements / quotas / exports：`user_id = auth.uid()`（pagesはbooks経由のEXISTS）
- assets：全認証ユーザー SELECT のみ
- 書き込みの整合性（page_count上限、status遷移）はEdge Function / DBトリガで検証
