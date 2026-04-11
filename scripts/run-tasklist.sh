#!/usr/bin/env bash
# =============================================================================
# run-tasklist.sh
# tasklist.json の READY タスクを逐次実行する。
# 1タスクずつ Claude Code に渡し、コンテキストを最小化する。
#
# 使い方:
#   ./scripts/run-tasklist.sh
#   ./scripts/run-tasklist.sh --dry-run    # 実行せず表示のみ
#   ./scripts/run-tasklist.sh --max-budget 5.00  # タスクあたりの予算上限
# =============================================================================

set -euo pipefail

TASKLIST="production_artifacts/tasklist.json"
MAX_TURNS="${MAX_TURNS:-6}"
MAX_BUDGET="${MAX_BUDGET:-2.50}"
DRY_RUN=false

# 引数パース
while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)    DRY_RUN=true; shift ;;
    --max-budget) MAX_BUDGET="$2"; shift 2 ;;
    --max-turns)  MAX_TURNS="$2"; shift 2 ;;
    *)            echo "Unknown option: $1"; exit 1 ;;
  esac
done

# 前提チェック
if ! command -v jq &>/dev/null; then
  echo "ERROR: jq が必要です。 'apt install jq' または 'brew install jq' でインストールしてください。"
  exit 1
fi

if ! command -v claude &>/dev/null; then
  echo "ERROR: claude CLI が必要です。"
  exit 1
fi

if [[ ! -f "$TASKLIST" ]]; then
  echo "ERROR: $TASKLIST が見つかりません。先に計画エンジンでタスクリストを生成してください。"
  exit 1
fi

# READY タスクを取得
READY_TASKS=$(jq -c '.tasks[] | select(.status=="READY")' "$TASKLIST")

if [[ -z "$READY_TASKS" ]]; then
  echo "INFO: 実行可能な READY タスクがありません。"
  exit 0
fi

echo "========================================="
echo "  タスク実行開始"
echo "  MAX_TURNS: $MAX_TURNS"
echo "  MAX_BUDGET: \$${MAX_BUDGET}"
echo "========================================="
echo ""

echo "$READY_TASKS" | while IFS= read -r task; do
  id=$(echo "$task" | jq -r '.id')
  title=$(echo "$task" | jq -r '.title')
  prompt=$(echo "$task" | jq -r '.claude_prompt')

  echo "--- [$id] $title ---"

  if [[ "$DRY_RUN" == "true" ]]; then
    echo "  [DRY RUN] claude_prompt: $prompt"
    echo ""
    continue
  fi

  LOG_FILE="production_artifacts/log_${id}.jsonl"

  claude -p "$prompt" \
    --max-turns "$MAX_TURNS" \
    --max-budget-usd "$MAX_BUDGET" \
    --output-format stream-json \
  | tee "$LOG_FILE"

  echo ""
  echo "  [$id] 完了。ログ: $LOG_FILE"
  echo ""
done

echo "========================================="
echo "  全タスク処理完了"
echo "========================================="
