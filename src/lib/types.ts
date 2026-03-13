// ── Funnel Types ──

export type FunnelType =
  | 'seminar_sell'
  | 'seminar_entry'
  | 'entry_form'
  | 'consultation'
  | 'vsl'
  | 'direct_sales'
  | 'other';

export const FUNNEL_LABELS: Record<FunnelType, string> = {
  seminar_sell: 'セミナー → その場で販売',
  seminar_entry: 'セミナー → エントリー誘導',
  entry_form: 'エントリーフォーム募集',
  consultation: '個別相談募集',
  vsl: 'VSL（動画セールス）公開',
  direct_sales: '直接販売（LP誘導）',
  other: 'カスタム',
};

// ── Channel Types ──

export type Channel =
  | 'instagram_feed'
  | 'instagram_reel'
  | 'x_short'
  | 'x_long'
  | 'youtube'
  | 'threads'
  | 'email'
  | 'line';

export const CHANNEL_META: Record<Channel, { label: string; icon: string; color: string }> = {
  instagram_feed: { label: 'Instagram フィード', icon: '📸', color: '#E1306C' },
  instagram_reel: { label: 'Instagram リール', icon: '🎬', color: '#E1306C' },
  x_short:        { label: 'X 短文', icon: '𝕏', color: '#1DA1F2' },
  x_long:         { label: 'X 長文', icon: '𝕏', color: '#1DA1F2' },
  youtube:        { label: 'YouTube', icon: '▶️', color: '#FF0000' },
  threads:        { label: 'Threads', icon: '🧵', color: '#000000' },
  email:          { label: 'メール', icon: '✉️', color: '#5B8FA8' },
  line:           { label: 'LINE', icon: '💬', color: '#06C755' },
};

// ── KPI Data Models ──

export interface ChannelKPI {
  channel: Channel;
  posts: number;           // 投稿数
  reach: number;           // リーチ/インプレッション
  engagement: number;      // いいね+コメント+保存
  clicks: number;          // リンククリック
  memo: string;            // 補足メモ
}

export interface FunnelStageKPI {
  stage: string;           // ステージ名（例: "リスト", "申込", "参加", "購入"）
  count: number;           // 人数
  memo: string;
}

export interface LaunchKPI {
  // 基本情報
  totalRevenue: number;            // 総売上
  totalCost: number;               // 総コスト（広告費等）
  unitPrice: number;               // 商品単価
  purchaseCount: number;           // 購入者数
  listSize: number;                // リスト数（メルマガ/LINE）

  // ファネルステージ
  funnelStages: FunnelStageKPI[];

  // チャンネル別
  channelKPIs: ChannelKPI[];

  // 自由記述
  goodPoints: string;              // よかったこと（自分の所感）
  challenges: string;              // 課題・反省点
  learnings: string;               // 学び・気づき
  customerVoices: string;          // お客様の声（購入理由、感想、よくある質問等）
}

// ── Project Model ──

export interface LaunchProject {
  id: string;
  name: string;                    // ローンチ名
  productName: string;             // 商品名
  funnelType: FunnelType;
  launchDate: string;              // ローンチ日
  launchEndDate?: string;          // ローンチ終了日
  channels: Channel[];             // 使用チャンネル
  targetDescription: string;       // ターゲット概要
  kpi: LaunchKPI;
  reportMarkdown?: string;         // AI生成レポート
  reportGeneratedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Default empty KPI
export function createEmptyKPI(channels: Channel[]): LaunchKPI {
  return {
    totalRevenue: 0,
    totalCost: 0,
    unitPrice: 0,
    purchaseCount: 0,
    listSize: 0,
    funnelStages: [],
    channelKPIs: channels.map(ch => ({
      channel: ch,
      posts: 0,
      reach: 0,
      engagement: 0,
      clicks: 0,
      memo: '',
    })),
    goodPoints: '',
    challenges: '',
    learnings: '',
    customerVoices: '',
  };
}

// Default funnel stages by funnel type
export function getDefaultFunnelStages(funnelType: FunnelType): FunnelStageKPI[] {
  const templates: Record<FunnelType, string[]> = {
    seminar_sell: ['リスト', 'セミナー申込', 'セミナー参加', '購入'],
    seminar_entry: ['リスト', 'セミナー申込', 'セミナー参加', 'エントリー提出', '面談実施', '購入'],
    entry_form: ['リスト', 'エントリー提出', '面談実施', '購入'],
    consultation: ['リスト', '相談申込', '相談実施', '購入'],
    vsl: ['リスト', 'VSL視聴開始', 'VSL完了視聴', '購入ページ訪問', '購入'],
    direct_sales: ['リスト', 'LP訪問', '購入'],
    other: ['リスト', '申込', '購入'],
  };

  return (templates[funnelType] || templates.other).map(stage => ({
    stage,
    count: 0,
    memo: '',
  }));
}
