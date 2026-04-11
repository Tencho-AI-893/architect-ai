# Reproducibility

- 推測で追加実装しない。分からない場合は質問する
- 変更後は必ずテスト/ビルド/実行（可能な範囲）を行う
- 変更は小さく、差分を読みやすく

# Output Artifacts

- 仕様: `production_artifacts/spec.md`
- タスクリスト: `production_artifacts/tasklist.json`
- 引き継ぎ: `production_artifacts/handoff.md`

# Project Structure

```
.agents/           # AI エージェント設定（Antigravity / Windsurf / Cursor / Cline 互換）
  agents.md        # 役割定義（PM / 実装 / QA / DevOps）
  rules/           # 常時適用ルール
  skills/          # 再利用可能なプロンプトテンプレート
  workflows/       # スラッシュコマンド連鎖定義
production_artifacts/  # エージェント間の引き継ぎ成果物
app_build/         # ビルド成果物の出力先
scripts/           # 自動化スクリプト
public/            # フロントエンド静的ファイル
server.mjs         # Express + Anthropic SDK バックエンド
```

# Commands

- install: `npm ci` (なければ `npm install`)
- lint: `npm run lint`
- test: `npm test`
- build: `npm run build`
- dev: `npm run dev`

# Tech Stack

- Runtime: Node.js (ESM)
- Server: Express 5
- AI SDK: @anthropic-ai/sdk
- Language: JavaScript (server.mjs)
