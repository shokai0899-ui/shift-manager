# バイト先シフト管理ツール（デモ）

> スタッフの**希望提出 → 自動割当 → 共有 → 給料計算**を一元化する Web アプリ。
> スプレッドシート手作業のシフト管理を置き換えることを狙った個人開発プロジェクト。

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![React](https://img.shields.io/badge/React-19-149ECA)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38BDF8)
![License](https://img.shields.io/badge/License-MIT-green)

**現状：デモ段階**（ログインなし・ダミーデータ）。要件定義から動くデモまでを一気通貫で構築し、
設計プロセスとコアロジック（自動割当エンジン）を示すことに主眼を置いています。

---

## スクリーンショット
`docs/screenshots/` に画像を置くと下に表示されます（撮り方は同フォルダの README 参照）。

<!-- 画像を追加したら下のコメントを外す
| 希望提出 | 割当ボード | 確定シフト | 給料見込み |
|---|---|---|---|
| ![](docs/screenshots/requests.png) | ![](docs/screenshots/board.png) | ![](docs/screenshots/shifts.png) | ![](docs/screenshots/payroll.png) |
-->

## 主な機能
- **希望提出**（スタッフ）：半月サイクルで、日ごとに「入れる時間（自由入力）／NG」をスマホで入力。
- **自動割当**（管理者）：集めた希望から勤務割をワンクリックで自動生成 → 手直し → 確定。
- **確定シフト共有**：確定後、全スタッフがスマホで閲覧。自分の分をハイライト。
- **給料見込み**：確定シフトから支給見込みを自動試算（基本給＋深夜割増＋交通費）。

## 技術的な見どころ ─ 自動割当エンジン
`web/src/lib/assign.ts`。制約充足＋簡易最適化を貪欲法で実装。

- **ハード制約**：NG（入れない希望）・未提出の人は割り当てない。
- **ソフト目的**：各日に**ベテランを最低1人**確保し、そのうえで**人件費（時給）を最小化**。
- **休憩の自動計算**：労働時間から法定休憩を付与（6h超=45分／8h超=60分）。
- **可視化**：未充足枠・希望充足率・人件費見込・ベテラン配置率をメトリクス表示。

> 例（デモデータ）：必要人数13枠に対し**希望充足92%・ベテラン配置100%**、人が足りない日は
> 未充足として警告。純粋関数として実装し、型チェック＋実行で結果を検証済み。

## 設計プロセス（ドキュメント）
コードだけでなく、**要件定義 → データモデル → 画面設計**の順に意思決定を残しています。

| ドキュメント | 内容 |
|---|---|
| [`REQUIREMENTS.md`](REQUIREMENTS.md) | 要件定義（スコープ・制約・フェーズ計画） |
| [`DATA_MODEL.md`](DATA_MODEL.md) | データモデル / Supabase スキーマ |
| [`SCREENS.md`](SCREENS.md) | 画面設計（主要4画面のワイヤー） |
| [`SESSION_NOTES.md`](SESSION_NOTES.md) | 開発ログ・決定事項 |

## 技術スタック
- **Next.js 16 / React 19 / TypeScript / Tailwind CSS v4**（App Router・モバイルファースト）
- **Supabase**（Postgres・認証・RLS）… スキーマ実装済み、接続は本番配線時に有効化
- 自動割当は本番で制約最適化（OR-Tools 等）への差し替えを想定

## ディレクトリ構成
```
shift-manager/
├── REQUIREMENTS.md / DATA_MODEL.md / SCREENS.md   … 設計ドキュメント
└── web/                                           … Next.js アプリ
    ├── src/app/         … 各画面（requests / board / shifts / payroll）
    ├── src/lib/         … 型・モックデータ・給料計算・自動割当エンジン
    ├── src/components/  … 共通UI（BottomNav / Button / PageHeader）
    └── supabase/migrations/0001_init.sql          … DB スキーマ
```

## ローカルで動かす
```bash
cd web
npm install
npm run dev      # http://localhost:3000
```

## ロードマップ
- [ ] Supabase 実接続（認証＝管理者/スタッフ、RLS、モック→実データ）
- [ ] 割当エンジン強化（労働時間上限・連勤・勤務間隔、重み調整、複数案提示）
- [ ] 給料計算の法令準拠（時間外・休日割増・重複・端数処理）
- [ ] アプリ内通知 / シフト交換

## ライセンス
MIT License（`LICENSE` の著作権表示を自分の名前に置き換えてください）。

---

*このリポジトリはポートフォリオ用のデモです。データはすべてダミーで、実在の店舗・個人とは関係ありません。*
