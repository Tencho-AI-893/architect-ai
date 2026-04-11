# スキル: エージェント間コンテキスト引き継ぎ

用途: エージェント切り替え時に、最小限かつ正確なコンテキストを渡す。
"会話ログ全コピー" を避け、`handoff.md` 1ファイルで引き継ぐ。

## handoff.md テンプレート

```markdown
# 状態要約
- 目的:
- 現在の状況:
- 直近で変更したファイル:
- 実行したコマンドと結果:

# 決定事項
- 仕様:
- 例外/妥協:

# 未解決
- BLOCKED:
- 質問:

# 次のタスク
- Txxx:
```

## 使い方

### Claude Code → Gemini CLI

```bash
# Claude Code セッション終了時に handoff.md を更新
claude -p "production_artifacts/handoff.md を最新の状態に更新せよ。
変更したファイル、実行コマンド、未解決事項、次のタスクIDを含めること。"

# Gemini CLI で引き継ぎ
gemini "production_artifacts/handoff.md を読み、次のタスクのレビューと計画を行え。"
```

### Gemini CLI → Claude Code

```bash
# Gemini でタスクリスト更新後
claude -p "production_artifacts/handoff.md と production_artifacts/tasklist.json を読み、
次のREADYタスクを実行せよ。"
```

### セッション間の引き継ぎ（同一ツール）

```bash
# Claude Code /compact 実行前に
claude -p "production_artifacts/handoff.md を最新化せよ。
圧縮後に失われる情報をすべて含めること。"
```

## 原則

- handoff.md は **1ファイル** に固定（分散させない）
- 各エージェントはタスク完了ごとに handoff.md を更新する義務がある
- handoff.md だけで、別のエージェントが作業を継続できる粒度にする
