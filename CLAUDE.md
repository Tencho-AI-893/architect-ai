@AGENTS.md

## Claude Code 専用ルール

- 出力は「計画→実装→検証→差分要約」の順で必ず提示
- 変更は必ず `git diff` で確認し、破壊的変更は避ける
- `tasklist.json` の1タスクを完了するたびに、`handoff.md` を更新する
- BLOCKEDタスクに遭遇したら実装せず質問を出して停止する

## Compact Instructions

圧縮後も必ず残す:
- 変更したファイル一覧
- 実行したコマンドと結果（成功/失敗）
- 未解決のTODOと次のタスクID
- 仕様の決定事項（破壊的変更の有無）

## ツール制限の推奨

大規模タスクでは以下のフラグを使い暴走を防止する:
- `--max-turns 6`: ターン数制限
- `--max-budget-usd 2.50`: コスト上限
- `--allowedTools`: 必要なツールのみ許可

## ワークフロー

1. `production_artifacts/spec.md` を読む
2. `production_artifacts/tasklist.json` のREADYタスクをID順に実行する
3. 1タスクごとにコミット + handoff.md 更新
4. 全タスク完了後に lint/test/build で最終検証
