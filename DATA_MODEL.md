# データモデル設計（バイト先シフト管理ツール）

- バージョン: v0.1
- 更新日: 2026-07-01
- 対応要件: `REQUIREMENTS.md` v0.4（デモ段階）
- DB: PostgreSQL（Supabase）

---

## 0. 設計方針
- **主キー**：`uuid`（`gen_random_uuid()`）。将来の分散・マージに強い。
- **時刻**：シフト・希望の時間は `timestamptz`（UTC保存／表示は **Asia/Tokyo**）。
  - 理由：**日跨ぎシフト**（例 22:00→翌02:00）と**深夜割増（22:00–05:00）**を破綻なく計算するため。`time` 型ではなく開始/終了を絶対時刻で持つ。
- **曜日**：`0=日 … 6=土`（JS `Date.getDay()` / Postgres `extract(dow)` と一致）。
- **金額**：円単位の `integer`（小数を持たない）。
- **デモ既定値**：`REQUIREMENTS.md` 9章の暫定値に従う（時給=個人固定、交通費=日額定額、スキル=ベテランのフラグ、労働時間上限=null 許容）。

## 1. エンティティ関係（概要）

```
auth.users ──1:1── staff ──1:N── shift_request ──N:1── request_period
                    │  │                                   │
                    │  ├──────1:N── shift ─────────────────┘
                    │  │              └──1:N── swap_request   （Phase 3）
                    │  └──────1:N── payroll_line ──N:1── request_period（Phase 2）
                    └──────────1:N── notification

staffing_pattern   （曜日×時間帯の必要人数：割当エンジンの入力）
staffing_override  （日別の必要人数上書き：割当エンジンの入力）
```

- 提出サイクル = `request_period`（半月）。1周期に対して各スタッフの `shift_request` が集まり、割当エンジンが `shift`(draft) を生成 → 手直し → `confirmed`。
- `staffing_pattern`＋`staffing_override` が「必要人数」の入力。

## 2. テーブル定義（フェーズ別）

| テーブル | 役割 | フェーズ |
|---|---|---|
| `staff` | スタッフ／管理者マスタ | **デモ** |
| `staffing_pattern` | 必要人数（曜日パターン） | **デモ** |
| `staffing_override` | 必要人数（日別上書き） | **デモ** |
| `request_period` | 希望提出サイクル（半月） | **デモ** |
| `shift_request` | スタッフの希望（入れる/NG） | **デモ** |
| `shift` | 割当・確定シフト | **デモ** |
| `notification` | アプリ内通知 | **デモ** |
| `payroll_line` | 月次給料集計（デモは簡易） | Phase 2 |
| `swap_request` | シフト交換 | Phase 3 |

## 3. SQL DDL（デモ用・Supabase にそのまま流せる）

```sql
-- 拡張（Supabase は既定で有効。念のため）
create extension if not exists pgcrypto;

-- =========================================================
-- staff : スタッフ／管理者マスタ
-- =========================================================
create table staff (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid unique references auth.users(id) on delete set null, -- 認証ユーザ紐付け（デモseedはnull可）
  name                  text not null,
  role                  text not null default 'staff' check (role in ('admin','staff')),
  hourly_wage           integer not null check (hourly_wage >= 0),                 -- 時給（円）
  commute_allowance_daily integer not null default 0 check (commute_allowance_daily >= 0), -- 交通費（円/出勤日）デモ既定=日額定額
  is_veteran            boolean not null default false,                            -- ベテランフラグ（割当の戦力配置に使用）
  -- 以下はデモでは未使用可（本番のハード制約用）。null=制限なし
  max_hours_per_week    numeric(4,1),
  max_hours_per_day     numeric(4,1),
  max_consecutive_days  integer,
  min_rest_hours        numeric(4,1),                                              -- 勤務間隔（退勤→次の出勤）
  is_active             boolean not null default true,
  created_at            timestamptz not null default now()
);

-- =========================================================
-- staffing_pattern : 必要人数（曜日×時間帯パターン）
-- =========================================================
create table staffing_pattern (
  id             uuid primary key default gen_random_uuid(),
  day_of_week    smallint not null check (day_of_week between 0 and 6), -- 0=日..6=土
  start_time     time not null,
  end_time       time not null,
  required_count smallint not null check (required_count >= 0),
  created_at     timestamptz not null default now()
);

-- =========================================================
-- staffing_override : 必要人数（日別上書き・繁忙日など）
-- =========================================================
create table staffing_override (
  id             uuid primary key default gen_random_uuid(),
  work_date      date not null,
  start_time     time not null,
  end_time       time not null,
  required_count smallint not null check (required_count >= 0),
  note           text,
  created_at     timestamptz not null default now()
);

-- =========================================================
-- request_period : 希望提出サイクル（半月）
-- =========================================================
create table request_period (
  id                  uuid primary key default gen_random_uuid(),
  start_date          date not null,
  end_date            date not null,
  submission_deadline timestamptz not null,
  status              text not null default 'open'
                        check (status in ('open','closed','assigning','published')),
  created_at          timestamptz not null default now(),
  check (end_date >= start_date)
);

-- =========================================================
-- shift_request : スタッフの希望（入れる/NG）
-- =========================================================
create table shift_request (
  id           uuid primary key default gen_random_uuid(),
  period_id    uuid not null references request_period(id) on delete cascade,
  staff_id     uuid not null references staff(id) on delete cascade,
  work_date    date not null,
  is_available boolean not null,                    -- true=入れる / false=NG
  start_at     timestamptz,                         -- is_available=true のとき必須
  end_at       timestamptz,
  note         text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (period_id, staff_id, work_date),          -- 1周期×1日×1人は1件
  check (is_available = false or (start_at is not null and end_at is not null and end_at > start_at))
);

-- =========================================================
-- shift : 割当・確定シフト
-- =========================================================
create table shift (
  id            uuid primary key default gen_random_uuid(),
  period_id     uuid not null references request_period(id) on delete cascade,
  staff_id      uuid not null references staff(id) on delete cascade,
  work_date     date not null,
  start_at      timestamptz not null,
  end_at        timestamptz not null,
  break_minutes integer not null default 0 check (break_minutes >= 0), -- 休憩自動計算（6h超45/8h超60）
  status        text not null default 'draft' check (status in ('draft','confirmed')),
  source        text not null default 'auto'  check (source in ('auto','manual')), -- 割当由来
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (end_at > start_at)
);

-- =========================================================
-- notification : アプリ内通知
-- =========================================================
create table notification (
  id         uuid primary key default gen_random_uuid(),
  staff_id   uuid not null references staff(id) on delete cascade, -- 受信者
  type       text not null,          -- 'deadline' | 'shift_published' | 'swap_request' ...
  message    text not null,
  related_id uuid,                    -- 関連する shift / swap 等のID
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

-- =========================================================
-- payroll_line : 月次給料集計（Phase 2／デモは簡易版）
-- =========================================================
create table payroll_line (
  id             uuid primary key default gen_random_uuid(),
  period_id      uuid not null references request_period(id) on delete cascade,
  staff_id       uuid not null references staff(id) on delete cascade,
  worked_minutes integer not null default 0,   -- 休憩控除後の実労働（分）
  base_pay       integer not null default 0,   -- 時給×時間
  night_premium  integer not null default 0,   -- 深夜割増（デモ対応）
  commute_total  integer not null default 0,   -- 交通費合計
  -- 本番拡張: overtime_premium, holiday_premium, allowance_total 等を追加
  total_pay      integer not null default 0,
  computed_at    timestamptz not null default now(),
  unique (period_id, staff_id)
);

-- =========================================================
-- swap_request : シフト交換（Phase 3）
-- =========================================================
create table swap_request (
  id           uuid primary key default gen_random_uuid(),
  shift_id     uuid not null references shift(id) on delete cascade,
  requested_by uuid not null references staff(id) on delete cascade,
  target_staff uuid references staff(id) on delete set null,
  status       text not null default 'pending'
                 check (status in ('pending','accepted','approved','rejected','cancelled')),
  created_at   timestamptz not null default now()
);

-- インデックス（頻出クエリ向け）
create index idx_shift_request_period      on shift_request(period_id);
create index idx_shift_request_staff_date  on shift_request(staff_id, work_date);
create index idx_shift_period              on shift(period_id);
create index idx_shift_staff_date          on shift(staff_id, work_date);
create index idx_notification_staff_unread on notification(staff_id) where is_read = false;
```

## 4. 自動割当エンジンの入出力
- **入力**
  - `shift_request`（対象 `period_id`、is_available=true の枠）
  - `staffing_pattern` ＋ `staffing_override`（必要人数）
  - `staff`（時給・`is_veteran`・労働時間/連勤の上限。デモは上限null＝無効）
- **ハード制約**：NG（is_available=false or 希望外時間）に割当てない／労働時間上限・連勤・勤務間隔（本番、デモは緩め）
- **ソフト目的**：希望充足↑・各枠にベテラン最低1人・人件費↓（重み調整可）
- **出力**：`shift` に `status='draft', source='auto'` で INSERT。未充足枠は「必要人数 − 割当人数 > 0」として UI がハイライト（DBには持たず算出）。

## 5. RLS（行レベルセキュリティ）方針
Supabase 前提。`staff.role` で判定（`user_id = auth.uid()` で自分の staff 行を特定）。
- `admin`：全テーブル read/write 可。
- `staff`：
  - `shift_request`：**自分の行のみ** insert/update/select。
  - `shift`：`status='confirmed'` を **全件 select 可**（共有）。自分の draft は見えない。
  - `notification`：自分宛のみ select/update（既読）。
  - マスタ（`staff`/`staffing_*`）：select のみ or 制限。
- ※デモでは緩めに開始し、公開前に RLS を締める（`ship-harden`）。

## 6. 給料計算（デモ簡易版）の入力
- 対象：`shift(status='confirmed')` × `staff.hourly_wage`
- 労働時間 = (end_at − start_at) − `break_minutes`
- `base_pay` = 時給 × 労働時間
- `night_premium` = 22:00–05:00 に重なる分 × 時給 × 0.25
- `commute_total` = `commute_allowance_daily` × 出勤日数
- → `payroll_line` に集計（本番で time外/休日/端数を追加）

## 7. 確認したい設計判断
1. **時刻の持ち方**：シフト/希望を `timestamptz`（絶対時刻）で持つ方針でOK？（日跨ぎ・深夜割増のため推奨）
2. **デモのseedスタッフ**：認証アカウント無しで staff を先に入れて動かす（`user_id` null）で進めてOK？
3. **曜日 0=日..6=土** の採用でOK？
4. `request_period` の粒度：半月固定（1–15 / 16–末）で自動生成する想定でOK？
