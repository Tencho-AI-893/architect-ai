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
