# コード変更の原則

- 変更前に必ず、対象ファイルと関連ファイルを読み、既存パターンを要約してから着手する
- 推測で依存関係を追加しない。追加するなら理由・代替案・影響範囲を明記する
- 1タスク=1コミット単位で進める（後で巻き戻せるように）
- 不明点は推測せず、質問として明示する

# コマンド（必ずこの順で）

- install: `npm ci` (なければ `npm install`)
- lint: `npm run lint`
- test: `npm test`
- build: `npm run build`
- dev: `npm run dev`

# 成果物の出力場所

- 仕様: `production_artifacts/spec.md`
- タスクリスト: `production_artifacts/tasklist.json`
- 引き継ぎ: `production_artifacts/handoff.md`

# セキュリティ

- `.env`、認証情報、APIキーをコードやコミットに含めない
- 外部URLへのリクエストは許可リストに限定する
- ユーザー入力は必ずサニタイズする
