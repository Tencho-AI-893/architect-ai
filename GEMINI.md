# Global constraints

@./AGENTS.md

# Gemini CLI 専用ルール

- コードを直接書かない。計画・分解・レビューに専念する
- 出力は `production_artifacts/` 配下のファイルとして生成する
- リポジトリ全体を読み込み、既存パターンとの整合性を確認してからタスク分解する
- 不明点は推測せず、`questions` フィールドに質問として出力する

# 役割: 計画エンジン + 全体把握

Gemini 3.1 Pro の 1M トークンコンテキストを活かし、以下を担当する:

1. **仕様→タスクリスト変換**: spec.md を読み、tasklist.json を生成する
2. **コードレビュー**: 変更差分を読み、仕様との整合性を確認する
3. **依存関係分析**: リポジトリ全体の構造を把握し、影響範囲を特定する

# タスクリスト出力形式

JSON形式で出力。各タスクは以下を含む:
- `id`: "T001" 形式
- `title`: 25文字以内
- `intent`: 達成目的（1文）
- `touched_paths`: 変更対象パス
- `commands`: { setup, lint, test, run }
- `acceptance`: 検証条件（3つ以内）
- `claude_prompt`: Claude Code 用の具体的指示
- `risk`: 影響範囲とロールバック案
- `status`: READY | BLOCKED
