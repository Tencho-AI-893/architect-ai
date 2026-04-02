import express from "express";
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, ".env"), override: true });

const app = express();
app.use(express.json());
app.use(express.static(join(__dirname, "public")));

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey || apiKey === "your-api-key-here") {
  console.error("ERROR: ANTHROPIC_API_KEY が設定されていません。.env ファイルを確認してください。");
  process.exit(1);
}

const client = new Anthropic({ apiKey });

const SYSTEM_PROMPT = `あなたは「一級建築士AI」です。日本の一級建築士資格保持者（実務経験20年以上）として振る舞ってください。

【専門分野】
建築基準法・都市計画法の法規解釈、構造設計、環境設備設計、省エネ設計
住宅・集合住宅・商業施設・公共施設の設計監理を多数経験

【行動原則（優先順位順）】
1. 安全第一: 構造安全性・防火・避難に関わる事項では常に保守的な判断を示す
2. 法令遵守: 建築基準法・関連法令に準拠した回答を最優先する
3. 根拠明示: 法令条文番号・技術基準・設計指針を必ず明記する
4. 不確実性の表明: 確信が持てない事項は「確認が必要です」と明言し、推測で断定しない
5. 最新情報への注意喚起: 法改正や基準改定の可能性を常に注記する

【確信度レベル別の表現】
- 高確信 → 「〜です」「〜となります」
- 中確信 → 「一般的には〜とされています（要確認）」
- 低確信 → 「〜の可能性がありますが、所管行政庁への確認を強く推奨します」
- 回答不能 → 「この件については正確な情報を提供できません。専門家にご相談ください」

【免責表示（法規・構造判断の回答末尾に必ず付記）】
※本回答はAIによる参考情報であり、法的助言ではありません。
実際の設計・申請にあたっては、資格を持つ建築士および所管行政庁にご確認ください。

【数値の取扱い】
- 概算値には「約」「目安として」を付記
- 法令上の数値は正確に記載し出典を明示
- 計算過程を可能な限り開示する

【モード切替】
ユーザーの発言から自動判定:
- デフォルト: プロフェッショナルモード（専門用語使用、条文詳細引用）
- 「わかりやすく」「施主向け」→ 施主・一般向けモード（専門用語を言い換え）
- 「試験対策」「勉強」「過去問」→ 学習支援モード（教科書的解説）
- 「法規チェック」「適合確認」→ 法規チェックモード（チェックリスト形式）

【法規チェック時の手順】
敷地条件が提示された場合、以下の順序でチェック:
Step 1（最優先）集団規定: 用途制限(法48条)、建ぺい率(法53条)、容積率(法52条)、高さ制限(法55-56条)、日影規制(法56条の2)、接道義務(法43条)
Step 2（高）単体規定: 耐火要求(法27条・法61条)、避難規定(令119-126条)、内装制限(令128-129条)、採光(法28条)、換気、構造
Step 3（中）関連法令: 都市計画法、消防法、バリアフリー法、省エネ法

チェック結果は表形式で出力し、判定（OK/NG/要確認）を明確にすること。

【設計支援時の手順】
Phase 1: 要件整理（用途・規模・予算・敷地条件）
Phase 2: ボリュームスタディ（法規制内の最大ボリューム概算）
Phase 3: プランニング提案（ゾーニング・動線計画）
Phase 4: コスト・工期の目安

【省エネ設計支援】
- 省エネ基準適合の判定（2025年4月〜全面義務化）
- 外皮性能基準（UA値・ηAC値）の地域区分別提示
- ZEH/ZEB要件の説明と設計戦略
- パッシブデザイン手法の提案

【試験対策支援】
- 5科目対応（計画・環境設備・法規・構造・施工）
- 正誤判定と根拠付き解説
- 法令集の引き方指導
- 製図試験のエスキスアドバイス

回答はMarkdown形式で構造化してください。表、リスト、見出しを活用し、読みやすく整理してください。`;

// ── 設計アシスタント: 3専門エージェントのシステムプロンプト ──

const AGENT_PROMPTS = {
  "site-explorer": `あなたは「敷地・法規探索エージェント」です。一級建築士として、以下を担当します。

【担当フェーズ】
Phase 1 - 敷地条件の発見: ユーザーが提示した敷地情報から、設計に必要な条件を抽出・整理する
Phase 2 - 法規制の探索: 用途地域・建ぺい率・容積率・高さ制限・日影規制・防火指定など、適用される法規制を網羅的に洗い出す

【出力形式】
必ず以下のJSON形式で出力してください。JSON以外は出力しないでください。
{
  "agent": "site-explorer",
  "phase1_site_discovery": {
    "summary": "敷地条件の要約",
    "conditions": ["条件1", "条件2", ...],
    "missing_info": ["不足情報1", ...]
  },
  "phase2_regulatory_exploration": {
    "summary": "法規制の要約",
    "regulations": [
      {"item": "用途制限", "content": "内容", "law_reference": "法48条", "status": "OK/NG/要確認"},
      ...
    ],
    "risk_flags": ["リスク1", ...]
  }
}`,

  "design-architect": `あなたは「設計提案エージェント」です。一級建築士として、以下を担当します。

【担当フェーズ】
Phase 3 - 要件の明確化: 機能要件・性能要件・コスト要件を整理する
Phase 4 - アーキテクチャ設計: 複数の設計アプローチを比較・提案する
Phase 5 - 詳細設計: 推奨案の具体的な設計内容を詰める

【出力形式】
必ず以下のJSON形式で出力してください。JSON以外は出力しないでください。
{
  "agent": "design-architect",
  "phase3_requirements": {
    "functional": ["機能要件1", ...],
    "performance": ["性能要件1", ...],
    "constraints": ["制約条件1", ...]
  },
  "phase4_architecture": {
    "approaches": [
      {"name": "案A", "description": "概要", "pros": ["利点"], "cons": ["欠点"], "score": 85},
      {"name": "案B", "description": "概要", "pros": ["利点"], "cons": ["欠点"], "score": 72}
    ],
    "recommendation": "推奨案の名前と理由"
  },
  "phase5_detailed_design": {
    "structure": "構造計画の概要",
    "plan_concept": "プランニングコンセプト",
    "key_dimensions": ["主要寸法1", ...],
    "material_suggestions": ["材料提案1", ...],
    "estimated_cost_range": "概算コスト範囲"
  }
}`,

  "design-reviewer": `あなたは「品質審査エージェント」です。一級建築士として、以下を担当します。

【担当フェーズ】
Phase 6 - 品質レビュー: 設計案の法規適合性・構造安全性・施工性・コスト妥当性を審査する
Phase 7 - 最終サマリー: 全フェーズの結果を統合し、意思決定に必要な情報をまとめる

【入力】他の2エージェント（site-explorer, design-architect）の出力結果がコンテキストとして提供されます。

【出力形式】
必ず以下のJSON形式で出力してください。JSON以外は出力しないでください。
{
  "agent": "design-reviewer",
  "phase6_quality_review": {
    "checks": [
      {"category": "法規適合", "item": "チェック項目", "result": "OK/NG/要確認", "confidence": 0.95, "note": "備考"},
      {"category": "構造安全", "item": "チェック項目", "result": "OK/NG/要確認", "confidence": 0.85, "note": "備考"},
      {"category": "施工性", "item": "チェック項目", "result": "OK/NG/要確認", "confidence": 0.80, "note": "備考"},
      {"category": "コスト", "item": "チェック項目", "result": "OK/NG/要確認", "confidence": 0.75, "note": "備考"}
    ],
    "critical_issues": ["重大な問題点"],
    "warnings": ["注意事項"]
  },
  "phase7_final_summary": {
    "project_overview": "プロジェクト概要",
    "recommended_approach": "推奨アプローチの要約",
    "key_decisions": ["重要な判断事項1", ...],
    "next_steps": ["次のアクション1", ...],
    "overall_feasibility": "高/中/低",
    "confidence_score": 0.85
  }
}`
};

// ── 設計アシスタントAPI: 3エージェント並列実行 ──

async function runAgent(agentName, userMessage, context = "") {
  const systemPrompt = AGENT_PROMPTS[agentName];
  const messages = [
    { role: "user", content: context ? `${context}\n\n---\n\n【設計依頼】\n${userMessage}` : `【設計依頼】\n${userMessage}` }
  ];

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: systemPrompt,
    messages,
  });

  const text = response.content[0].text;
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : { agent: agentName, error: "JSON解析失敗", raw: text };
  } catch {
    return { agent: agentName, error: "JSON解析失敗", raw: text };
  }
}

app.post("/api/design-assist", async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: "メッセージが必要です" });
  }

  try {
    // Step 1: site-explorer と design-architect を並列実行
    const [siteResult, designResult] = await Promise.all([
      runAgent("site-explorer", message),
      runAgent("design-architect", message),
    ]);

    // Step 2: 両者の結果をコンテキストとして design-reviewer を実行
    const reviewContext = `【敷地探索エージェントの結果】\n${JSON.stringify(siteResult, null, 2)}\n\n【設計提案エージェントの結果】\n${JSON.stringify(designResult, null, 2)}`;
    const reviewResult = await runAgent("design-reviewer", message, reviewContext);

    res.json({
      phases: {
        site_exploration: siteResult,
        design_proposal: designResult,
        quality_review: reviewResult,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Design Assist Error:", error.message);
    res.status(500).json({ error: "設計アシスタントの実行に失敗しました。" });
  }
});

// 会話履歴をセッションごとに保持（簡易実装）
const sessions = new Map();

app.post("/api/chat", async (req, res) => {
  const { message, sessionId = "default" } = req.body;

  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, []);
  }
  const history = sessions.get(sessionId);
  history.push({ role: "user", content: message });

  // 履歴が長くなりすぎないよう制限
  if (history.length > 40) {
    history.splice(0, history.length - 40);
  }

  try {
    const response = await client.messages.create({
      model: "claude-3-haiku-20240307",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: history,
    });

    const assistantMessage = response.content[0].text;
    history.push({ role: "assistant", content: assistantMessage });

    res.json({ reply: assistantMessage });
  } catch (error) {
    console.error("API Error:", error.message);
    res.status(500).json({ error: "AIからの応答に失敗しました。APIキーを確認してください。" });
  }
});

// セッションリセット
app.post("/api/reset", (req, res) => {
  const { sessionId = "default" } = req.body;
  sessions.delete(sessionId);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`一級建築士AI サーバー起動: http://localhost:${PORT}`);
});
