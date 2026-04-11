# スキル: 計画ファイル→Claude実行パック生成

用途: Windsurf Plan Mode や Antigravity の計画ファイルを、
Claude Code 用のタスクリスト + 引き継ぎファイルに変換する。

## プロンプト

```text
あなたは「計画の翻訳者」です。コードを書かない。
入力: plan.md（計画書）と rules（AGENTS/CLAUDE）を読み、
出力: (1) tasklist.json (2) handoff.md を作る。

## ルール
- 1タスク=1コミット。依存追加・設定変更・実装・テスト修正は分ける
- 各タスクに「Claude Code用の具体プロンプト」を必ず入れる
- "検証コマンド"は必ず commands に入れる（不明なら BLOCKED）
- handoff.md には、仕様の要点/決定事項/未解決/次にやるタスクID を短く書く

## 出力形式
<tasklist.json>
{...JSON...}
</tasklist.json>

<handoff.md>
...Markdown...
</handoff.md>
```

## 使い方

### Windsurf Plan Mode から

1. Windsurf で Plan Mode を起動し、計画を `~/.windsurf/plans/` に保存
2. 計画ファイルを `production_artifacts/plan.md` にコピー
3. このスキルのプロンプトを Gemini CLI / Antigravity に渡す
4. 出力された tasklist.json と handoff.md を `production_artifacts/` に配置

### Antigravity から

1. Antigravity の成果物レビューで計画を確定
2. このスキルのプロンプトを使い、tasklist.json を生成
3. `/startcycle` ワークフローに接続
