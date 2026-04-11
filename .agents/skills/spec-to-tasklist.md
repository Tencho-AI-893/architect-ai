# スキル: 仕様→タスクリストJSON変換

用途: 思考エンジン（Gemini 3.1 Pro / Antigravity）に仕様を読ませてタスク分解させる。
重要: **コードは書かせない**（書くのはClaude Code側）。

## プロンプト

```text
あなたは「実装計画エンジン」です。コードを書かないでください。
入力として、仕様書（spec）と、既存リポジトリの制約（rules）を受け取ります。

# 目的
- Claude Code が "推測せず" に実装できるタスク列を作る。
- 1タスクは「1つの論理的変更 + 1回の検証（テスト/実行）」で完結する粒度にする。
- 不明点は推測せず、タスクを BLOCKED にして質問を出す。

# 入力
- spec: @production_artifacts/spec.md
- rules: @AGENTS.md（存在するなら）/ @CLAUDE.md（存在するなら）

# 出力（厳守）
- tasklist.json 互換の JSON を **1つだけ**出力する（前後に説明文は禁止）
- 各タスクに必ず含める:
  - id: "T001" 形式
  - title: 25文字以内
  - intent: 何を達成するか（1文）
  - touched_paths: 変更対象パス（glob可、存在不明なら "UNKNOWN"）
  - commands:
    - setup
    - lint
    - test
    - run
  - acceptance: 検証可能な条件（3つ以内）
  - claude_prompt: Claude Code に渡す "そのままの指示" （必ず具体的に）
  - risk: 影響範囲とロールバック案
  - status: READY | BLOCKED

# 制約
- 依存追加やAPI仕様追加は、必ずタスクとして分離する
- 既存のコマンド/ファイル名を推測しない（見つからない場合は BLOCKED）
```

## Claude Code での使い方（--json-schema 拘束）

```bash
claude -p "次の仕様を実行可能タスクリストに分解せよ。推測禁止。実ファイル確認できない場合はBLOCKEDにして質問を出せ。
仕様: $(cat production_artifacts/spec.md)
出力は tasklist.json のJSONのみ。" \
  --output-format json \
  --json-schema '{
    "type":"object",
    "properties":{
      "tasks":{
        "type":"array",
        "items":{
          "type":"object",
          "properties":{
            "id":{"type":"string","pattern":"^T[0-9]{3}$"},
            "title":{"type":"string"},
            "intent":{"type":"string"},
            "touched_paths":{"type":"array","items":{"type":"string"}},
            "commands":{"type":"object"},
            "acceptance":{"type":"array","items":{"type":"string"}},
            "claude_prompt":{"type":"string"},
            "risk":{"type":"string"},
            "status":{"type":"string","enum":["READY","BLOCKED"]}
          },
          "required":["id","title","intent","touched_paths","commands","acceptance","claude_prompt","status"]
        }
      },
      "questions":{"type":"array","items":{"type":"string"}}
    },
    "required":["tasks","questions"]
  }' \
  > production_artifacts/tasklist.json
```
