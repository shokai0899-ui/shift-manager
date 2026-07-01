-- シフト管理ツール 初期スキーマ（DATA_MODEL.md v0.1 準拠）
-- Supabase SQL Editor か supabase db に流す。

create extension if not exists pgcrypto;

-- staff : スタッフ／管理者マスタ
create table if not exists staff (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid unique references auth.users(id) on delete set null,
  name                    text not null,
  role                    text not null default 'staff' check (role in ('admin','staff')),
  hourly_wage             integer not null check (hourly_wage >= 0),
  commute_allowance_daily integer not null default 0 check (commute_allowance_daily >= 0),
  is_veteran              boolean not null default false,
  max_hours_per_week      numeric(4,1),
  max_hours_per_day       numeric(4,1),
  max_consecutive_days    integer,
  min_rest_hours          numeric(4,1),
  is_active               boolean not null default true,
  created_at              timestamptz not null default now()
);

-- staffing_pattern : 必要人数（曜日×時間帯パターン）0=日..6=土
create table if not exists staffing_pattern (
  id             uuid primary key default gen_random_uuid(),
  day_of_week    smallint not null check (day_of_week between 0 and 6),
  start_time     time not null,
  end_time       time not null,
  required_count smallint not null check (required_count >= 0),
  created_at     timestamptz not null default now()
);

-- staffing_override : 必要人数（日別上書き）
create table if not exists staffing_override (
  id             uuid primary key default gen_random_uuid(),
  work_date      date not null,
  start_time     time not null,
  end_time       time not null,
  required_count smallint not null check (required_count >= 0),
  note           text,
  created_at     timestamptz not null default now()
);

-- request_period : 希望提出サイクル（半月）
create table if not exists request_period (
  id                  uuid primary key default gen_random_uuid(),
  start_date          date not null,
  end_date            date not null,
  submission_deadline timestamptz not null,
  status              text not null default 'open'
                        check (status in ('open','closed','assigning','published')),
  created_at          timestamptz not null default now(),
  check (end_date >= start_date)
);

-- shift_request : スタッフの希望
create table if not exists shift_request (
  id           uuid primary key default gen_random_uuid(),
  period_id    uuid not null references request_period(id) on delete cascade,
  staff_id     uuid not null references staff(id) on delete cascade,
  work_date    date not null,
  is_available boolean not null,
  start_at     timestamptz,
  end_at       timestamptz,
  note         text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (period_id, staff_id, work_date),
  check (is_available = false or (start_at is not null and end_at is not null and end_at > start_at))
);

-- shift : 割当・確定シフト
create table if not exists shift (
  id            uuid primary key default gen_random_uuid(),
  period_id     uuid not null references request_period(id) on delete cascade,
  staff_id      uuid not null references staff(id) on delete cascade,
  work_date     date not null,
  start_at      timestamptz not null,
  end_at        timestamptz not null,
  break_minutes integer not null default 0 check (break_minutes >= 0),
  status        text not null default 'draft' check (status in ('draft','confirmed')),
  source        text not null default 'auto'  check (source in ('auto','manual')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (end_at > start_at)
);

-- notification : アプリ内通知
create table if not exists notification (
  id         uuid primary key default gen_random_uuid(),
  staff_id   uuid not null references staff(id) on delete cascade,
  type       text not null,
  message    text not null,
  related_id uuid,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

-- payroll_line : 月次給料集計（Phase 2／デモは簡易版）
create table if not exists payroll_line (
  id             uuid primary key default gen_random_uuid(),
  period_id      uuid not null references request_period(id) on delete cascade,
  staff_id       uuid not null references staff(id) on delete cascade,
  worked_minutes integer not null default 0,
  base_pay       integer not null default 0,
  night_premium  integer not null default 0,
  commute_total  integer not null default 0,
  total_pay      integer not null default 0,
  computed_at    timestamptz not null default now(),
  unique (period_id, staff_id)
);

-- swap_request : シフト交換（Phase 3）
create table if not exists swap_request (
  id           uuid primary key default gen_random_uuid(),
  shift_id     uuid not null references shift(id) on delete cascade,
  requested_by uuid not null references staff(id) on delete cascade,
  target_staff uuid references staff(id) on delete set null,
  status       text not null default 'pending'
                 check (status in ('pending','accepted','approved','rejected','cancelled')),
  created_at   timestamptz not null default now()
);

create index if not exists idx_shift_request_period      on shift_request(period_id);
create index if not exists idx_shift_request_staff_date  on shift_request(staff_id, work_date);
create index if not exists idx_shift_period              on shift(period_id);
create index if not exists idx_shift_staff_date          on shift(staff_id, work_date);
create index if not exists idx_notification_staff_unread on notification(staff_id) where is_read = false;
