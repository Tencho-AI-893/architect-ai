# /startcycle ワークフロー

開発サイクルの起点。仕様→タスクリスト→実装→検証の順を強制する。

## 前提条件

- `production_artifacts/spec.md` が存在し、要件が記載されていること
- リポジトリのルートで実行すること

## ステップ

### Step 1: 仕様確認

1. `production_artifacts/spec.md` を読み込む
2. 不明点・矛盾点がないか確認する
3. 問題があれば **BLOCKED** として質問を出し、ここで停止する

### Step 2: タスクリスト生成

1. spec.md の要件を実行可能タスクに分解する
2. 各タスクは以下を必ず含む:
   - `id`: "T001" 形式
   - `title`: 25文字以内
   - `intent`: 何を達成するか（1文）
   - `touched_paths`: 変更対象パス（glob可、不明なら "UNKNOWN"）
   - `commands`: setup / lint / test / run
   - `acceptance`: 検証可能な条件（3つ以内）
   - `claude_prompt`: Claude Code に渡すそのままの指示
   - `risk`: 影響範囲とロールバック案
   - `status`: READY | BLOCKED
3. 出力先: `production_artifacts/tasklist.json`

### Step 3: 実装（Claude Code へ委譲）

1. tasklist.json の READY タスクを ID 順に実行する
2. 1タスク完了ごとに:
   - `git commit` で変更を記録する
   - `production_artifacts/handoff.md` を更新する
   - タスクの status を DONE に変更する
3. BLOCKED タスクに遭遇したら停止し、質問を出す

### Step 4: 検証

1. 全 READY タスクが DONE になったら:
   - `npm run lint` を実行
   - `npm test` を実行（テストがあれば）
   - `npm run build` を実行（ビルドスクリプトがあれば）
2. 問題があれば新しいタスクを tasklist.json に追加して Step 3 に戻る
3. 全検証が通ったら `production_artifacts/handoff.md` に最終サマリを記載する

### Step 5: 引き継ぎ

1. `production_artifacts/handoff.md` を最終更新する
2. 次のサイクルで必要な情報（未解決事項、次のタスクID等）を記載する

## 注意事項

- このワークフローは1サイクルで完結する。複数機能を同時に進めない
- 各ステップの完了を確認してから次に進む
- 人間の承認が必要な場面では必ず停止する
