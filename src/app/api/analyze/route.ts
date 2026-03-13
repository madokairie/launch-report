import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { LaunchProject, FUNNEL_LABELS, CHANNEL_META } from '@/lib/types';

const client = new Anthropic();

export async function POST(req: NextRequest) {
  try {
    const { project } = await req.json() as { project: LaunchProject };

    if (!project || !project.kpi) {
      return NextResponse.json({ error: 'プロジェクトデータが不正です' }, { status: 400 });
    }

    const kpi = project.kpi;

    // Build funnel stages text
    const funnelText = kpi.funnelStages
      .filter(s => s.stage)
      .map((s, i, arr) => {
        const rate = i > 0 && arr[i - 1].count > 0
          ? ` (転換率: ${(s.count / arr[i - 1].count * 100).toFixed(1)}%)`
          : '';
        return `- ${s.stage}: ${s.count.toLocaleString()}人${rate}${s.memo ? ` [${s.memo}]` : ''}`;
      })
      .join('\n');

    // Build channel KPI text
    const channelText = kpi.channelKPIs
      .filter(c => c.posts > 0 || c.reach > 0)
      .map(c => {
        const meta = CHANNEL_META[c.channel];
        const engRate = c.reach > 0 ? (c.engagement / c.reach * 100).toFixed(1) : '0';
        const ctr = c.reach > 0 ? (c.clicks / c.reach * 100).toFixed(2) : '0';
        return `- ${meta.label}: 投稿${c.posts}件, リーチ${c.reach.toLocaleString()}, エンゲージメント${c.engagement.toLocaleString()}(${engRate}%), クリック${c.clicks.toLocaleString()}(CTR${ctr}%)${c.memo ? ` [${c.memo}]` : ''}`;
      })
      .join('\n');

    const roi = kpi.totalCost > 0
      ? ((kpi.totalRevenue - kpi.totalCost) / kpi.totalCost * 100).toFixed(1)
      : 'コスト未入力';

    const prompt = `以下のローンチ結果データを分析し、クライアントに渡せる品質の提案書レポートを作成してください。

## ローンチ概要
- ローンチ名: ${project.name}
- 商品名: ${project.productName}
- ファネルタイプ: ${FUNNEL_LABELS[project.funnelType]}
- ローンチ日: ${project.launchDate}${project.launchEndDate ? ` 〜 ${project.launchEndDate}` : ''}
- ターゲット: ${project.targetDescription || '未設定'}

## 売上・コスト
- 総売上: ¥${kpi.totalRevenue.toLocaleString()}
- 総コスト: ¥${kpi.totalCost.toLocaleString()}
- ROI: ${roi}%
- 商品単価: ¥${kpi.unitPrice.toLocaleString()}
- 購入者数: ${kpi.purchaseCount}件
- リスト数: ${kpi.listSize.toLocaleString()}

## ファネル数値
${funnelText || '（未入力）'}

## チャンネル別パフォーマンス
${channelText || '（未入力）'}

## クライアント所感
### よかったこと
${kpi.goodPoints || '（未入力）'}

### 課題・反省点
${kpi.challenges || '（未入力）'}

### 学び・気づき
${kpi.learnings || '（未入力）'}

### お客様の声
${kpi.customerVoices || '（未入力）'}

---

## レポート作成ルール

以下のMarkdownフォーマットで出力してください。**クライアントに渡す提案書**として使えるプロフェッショナルな品質で。

1. **エグゼクティブサマリー** — 3-5行で全体結果を要約
2. **数値サマリー** — 売上、ROI、成約率、リスト→購入転換率を表で
3. **ファネル分析** — 各ステージの転換率を業界水準と比較し、ボトルネックを特定
4. **チャンネル分析** — チャンネル別のROI効率、最も効果的だったチャンネルの特定
5. **よかった点（成功要因）** — 数値根拠付きで3-5個
6. **課題と改善策** — 具体的なアクション提案付きで3-5個
7. **お客様の声から見えるインサイト** — 購入者の声がある場合、購入の決め手・共通パターン・次回に活かせるメッセージングのヒントを分析。声がない場合は「次回集めるべきお客様の声の項目」を提案
8. **次回ローンチ戦略** — 以下を含めて提案:
   - **エバーグリーンローンチ化の検討**: プロダクトローンチをエバーグリーン（常時販売型）に移行するメリット・デメリットを明記。メリット（安定収益、自動化、スケーラビリティ）とデメリット（イベント感・お祭り感で動く層を取りこぼす、リストが一気に増えるチャンスはプロダクトローンチの方がある等）を正直に比較し、このクライアントの数値に基づいた推奨を出す
   - **次回プロダクトローンチの推奨時期**: 今回の実績から逆算して、次回いつ頃ローンチするとよいか（リスト育成期間、商品改善期間を考慮）
   - **次回に向けた具体的アクション**: 優先度付きで5-7個、すぐ着手できる施策レベルで

注意:
- 数字は必ず根拠として引用する
- 「〜すべき」ではなく「〜をお勧めします」等の提案トーンで
- 業界平均との比較があると説得力が増す
- 具体的なアクション（「Instagram Reelを週3本に増やす」等）まで踏み込む
- 予算配分や広告運用の提案は不要（クライアントはオーガニック中心の前提）`;

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      system: 'あなたはプロダクトローンチの分析コンサルタントです。データを正確に読み解き、クライアントに価値ある提案を行います。レポートは提案書として使えるプロフェッショナルな品質で、Markdown形式で出力してください。',
      messages: [{ role: 'user', content: prompt }],
    });

    const report = response.content[0].type === 'text' ? response.content[0].text : '';

    if (!report) {
      return NextResponse.json({ error: 'レポートの生成に失敗しました。再試行してください。' }, { status: 500 });
    }

    return NextResponse.json({ report });
  } catch (error) {
    console.error('Analysis API error:', error);
    const message = error instanceof Error && error.message.includes('API key')
      ? 'APIキーが設定されていません。.env.localにANTHROPIC_API_KEYを設定してください。'
      : 'レポート生成に失敗しました。しばらく待ってから再試行してください。';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
