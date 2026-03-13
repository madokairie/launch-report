'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Check, Sparkles, Loader2, FileText, Plus, Trash2 } from 'lucide-react';
import { LaunchProject, LaunchKPI, FunnelStageKPI, ChannelKPI, Channel, CHANNEL_META, FUNNEL_LABELS } from '@/lib/types';
import { getProject, updateProject } from '@/lib/store';
import FunnelChart from '@/components/report/FunnelChart';

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [project, setProject] = useState<LaunchProject | null>(null);
  const [kpi, setKpi] = useState<LaunchKPI | null>(null);
  const [saved, setSaved] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const p = getProject(id);
    if (!p) { router.push('/'); return; }
    setProject(p);
    setKpi(p.kpi);
  }, [id, router]);

  const handleSave = () => {
    if (!kpi) return;
    updateProject(id, { kpi });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const updateField = <K extends keyof LaunchKPI>(key: K, value: LaunchKPI[K]) => {
    setKpi(prev => prev ? { ...prev, [key]: value } : prev);
  };

  const updateFunnelStage = (idx: number, updates: Partial<FunnelStageKPI>) => {
    setKpi(prev => {
      if (!prev) return prev;
      const stages = [...prev.funnelStages];
      stages[idx] = { ...stages[idx], ...updates };
      return { ...prev, funnelStages: stages };
    });
  };

  const addFunnelStage = () => {
    setKpi(prev => {
      if (!prev) return prev;
      return { ...prev, funnelStages: [...prev.funnelStages, { stage: '', count: 0, memo: '' }] };
    });
  };

  const removeFunnelStage = (idx: number) => {
    setKpi(prev => {
      if (!prev) return prev;
      return { ...prev, funnelStages: prev.funnelStages.filter((_, i) => i !== idx) };
    });
  };

  const updateChannelKPI = (idx: number, updates: Partial<ChannelKPI>) => {
    setKpi(prev => {
      if (!prev) return prev;
      const channelKPIs = [...prev.channelKPIs];
      channelKPIs[idx] = { ...channelKPIs[idx], ...updates };
      return { ...prev, channelKPIs: channelKPIs };
    });
  };

  const handleGenerateReport = async () => {
    if (!project || !kpi || generating) return;

    // Save first
    updateProject(id, { kpi });

    setGenerating(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: { ...project, kpi } }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'レポート生成に失敗しました' }));
        throw new Error(err.error);
      }

      const { report } = await res.json();
      updateProject(id, { kpi, reportMarkdown: report, reportGeneratedAt: new Date().toISOString() });
      router.push(`/projects/${id}/report`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'レポート生成に失敗しました');
    } finally {
      setGenerating(false);
    }
  };

  if (!project || !kpi) return null;

  const roi = kpi.totalCost > 0
    ? ((kpi.totalRevenue - kpi.totalCost) / kpi.totalCost * 100).toFixed(0)
    : null;

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A]" style={{ fontFamily: "'Georgia', 'Noto Serif JP', serif" }}>
      {/* Header */}
      <div className="border-b border-[#E5E0D8] px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/')} className="text-[#888880] hover:text-[#666660] transition-colors">
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-base">{project.name}</h1>
              <div className="text-xs text-[#888880]">
                {project.productName} - {FUNNEL_LABELS[project.funnelType]} - {project.launchDate}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {project.reportMarkdown && (
              <button
                onClick={() => router.push(`/projects/${id}/report`)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F3F0] border border-[#D5D0C8] rounded text-sm text-[#B8975A] hover:border-[#B8975A] transition-colors"
              >
                <FileText size={13} />
                レポートを見る
              </button>
            )}
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F3F0] border border-[#D5D0C8] rounded text-sm text-[#666660] hover:border-[#B8975A] transition-colors"
            >
              {saved ? <Check size={13} className="text-[#7B9E87]" /> : <Save size={13} />}
              {saved ? '保存済み' : '保存'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <SummaryCard label="総売上" value={`¥${kpi.totalRevenue.toLocaleString()}`} color="#B8975A" />
          <SummaryCard label="購入者数" value={`${kpi.purchaseCount}件`} color="#7B9E87" />
          <SummaryCard label="商品単価" value={`¥${kpi.unitPrice.toLocaleString()}`} color="#666660" />
          <SummaryCard label="ROI" value={roi ? `${roi}%` : '-'} color={roi && Number(roi) >= 0 ? '#7B9E87' : '#C47A5A'} />
        </div>

        {/* 売上・コスト */}
        <Section title="売上・コスト">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <NumberInput label="総売上（円）" value={kpi.totalRevenue} onChange={v => updateField('totalRevenue', v)} />
            <NumberInput label="総コスト（円）" value={kpi.totalCost} onChange={v => updateField('totalCost', v)} />
            <NumberInput label="商品単価（円）" value={kpi.unitPrice} onChange={v => updateField('unitPrice', v)} />
            <NumberInput label="購入者数" value={kpi.purchaseCount} onChange={v => updateField('purchaseCount', v)} />
          </div>
          <div className="mt-3">
            <NumberInput label="リスト数（メルマガ/LINE）" value={kpi.listSize} onChange={v => updateField('listSize', v)} />
          </div>
        </Section>

        {/* ファネルステージ */}
        <Section title="ファネル数値">
          {kpi.funnelStages.length > 0 && (
            <div className="mb-4">
              <FunnelChart stages={kpi.funnelStages} />
            </div>
          )}
          <div className="space-y-2">
            {kpi.funnelStages.map((stage, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <input
                  type="text"
                  value={stage.stage}
                  onChange={e => updateFunnelStage(idx, { stage: e.target.value })}
                  placeholder="ステージ名"
                  className="w-40 px-3 py-2 bg-white border border-[#E5E0D8] rounded text-sm focus:outline-none focus:border-[#B8975A]"
                />
                <input
                  type="number"
                  value={stage.count || ''}
                  onChange={e => updateFunnelStage(idx, { count: Number(e.target.value) || 0 })}
                  placeholder="人数"
                  className="w-24 px-3 py-2 bg-white border border-[#E5E0D8] rounded text-sm focus:outline-none focus:border-[#B8975A]"
                />
                {idx > 0 && kpi.funnelStages[idx - 1].count > 0 && stage.count > 0 && (
                  <span className="text-xs text-[#B8975A]">
                    転換率 {(stage.count / kpi.funnelStages[idx - 1].count * 100).toFixed(1)}%
                  </span>
                )}
                <input
                  type="text"
                  value={stage.memo}
                  onChange={e => updateFunnelStage(idx, { memo: e.target.value })}
                  placeholder="メモ"
                  className="flex-1 px-3 py-2 bg-white border border-[#E5E0D8] rounded text-sm focus:outline-none focus:border-[#B8975A]"
                />
                <button
                  onClick={() => removeFunnelStage(idx)}
                  className="p-1.5 text-[#AAAAAA] hover:text-[#C47A5A] transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={addFunnelStage}
            className="flex items-center gap-1 mt-2 text-sm text-[#B8975A] hover:text-[#A6854D] transition-colors"
          >
            <Plus size={14} />
            ステージを追加
          </button>
        </Section>

        {/* チャンネル別KPI */}
        <Section title="チャンネル別パフォーマンス">
          <div className="space-y-4">
            {kpi.channelKPIs.map((chKpi, idx) => {
              const meta = CHANNEL_META[chKpi.channel];
              return (
                <div key={chKpi.channel} className="bg-white border border-[#E5E0D8] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span style={{ color: meta.color }}>{meta.icon}</span>
                    <span className="text-sm font-medium">{meta.label}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <NumberInput label="投稿数" value={chKpi.posts} onChange={v => updateChannelKPI(idx, { posts: v })} compact />
                    <NumberInput label="リーチ" value={chKpi.reach} onChange={v => updateChannelKPI(idx, { reach: v })} compact />
                    <NumberInput label="エンゲージメント" value={chKpi.engagement} onChange={v => updateChannelKPI(idx, { engagement: v })} compact />
                    <NumberInput label="クリック" value={chKpi.clicks} onChange={v => updateChannelKPI(idx, { clicks: v })} compact />
                  </div>
                  <input
                    type="text"
                    value={chKpi.memo}
                    onChange={e => updateChannelKPI(idx, { memo: e.target.value })}
                    placeholder="メモ（このチャンネルで気づいたこと等）"
                    className="w-full mt-2 px-3 py-1.5 bg-[#FAFAF8] border border-[#E5E0D8] rounded text-sm focus:outline-none focus:border-[#B8975A]"
                  />
                </div>
              );
            })}
          </div>
        </Section>

        {/* 所感 */}
        <Section title="振り返り（自由記述）">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-[#666660] mb-1">よかったこと</label>
              <textarea
                value={kpi.goodPoints}
                onChange={e => updateField('goodPoints', e.target.value)}
                placeholder="ローンチでうまくいったこと、手応えがあったこと..."
                rows={3}
                className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-sm focus:outline-none focus:border-[#B8975A] resize-none"
              />
            </div>
            <div>
              <label className="block text-sm text-[#666660] mb-1">課題・反省点</label>
              <textarea
                value={kpi.challenges}
                onChange={e => updateField('challenges', e.target.value)}
                placeholder="思ったよりうまくいかなかったこと、改善したいこと..."
                rows={3}
                className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-sm focus:outline-none focus:border-[#B8975A] resize-none"
              />
            </div>
            <div>
              <label className="block text-sm text-[#666660] mb-1">学び・気づき</label>
              <textarea
                value={kpi.learnings}
                onChange={e => updateField('learnings', e.target.value)}
                placeholder="次回に活かしたいこと、新しく気づいたこと..."
                rows={3}
                className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-sm focus:outline-none focus:border-[#B8975A] resize-none"
              />
            </div>
            <div>
              <label className="block text-sm text-[#666660] mb-1">お客様の声</label>
              <textarea
                value={kpi.customerVoices}
                onChange={e => updateField('customerVoices', e.target.value)}
                placeholder="購入者から聞いた感想、購入の決め手、よくあった質問、迷いポイントなど..."
                rows={4}
                className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-sm focus:outline-none focus:border-[#B8975A] resize-none"
              />
              <p className="text-xs text-[#AAAAAA] mt-1">複数あれば箇条書きで。購入理由・迷いポイント・感想など何でもOK</p>
            </div>
          </div>
        </Section>

        {/* Generate report button */}
        <button
          onClick={handleGenerateReport}
          disabled={generating}
          className="w-full flex items-center justify-center gap-2 px-4 py-4 bg-[#B8975A] text-white rounded-lg text-base font-medium hover:bg-[#A6854D] transition-colors disabled:opacity-50"
        >
          {generating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
          {generating ? 'レポート生成中...' : 'AIでレポートを生成する'}
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-base font-medium text-[#1A1A1A] mb-3 pb-2 border-b border-[#E5E0D8]">{title}</h2>
      {children}
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-white border border-[#E5E0D8] rounded-lg p-4 text-center">
      <div className="text-xs text-[#888880] mb-1">{label}</div>
      <div className="text-lg font-medium" style={{ color }}>{value}</div>
    </div>
  );
}

function NumberInput({ label, value, onChange, compact }: { label: string; value: number; onChange: (v: number) => void; compact?: boolean }) {
  return (
    <div>
      <label className={`block text-[#888880] mb-1 ${compact ? 'text-xs' : 'text-sm'}`}>{label}</label>
      <input
        type="number"
        value={value || ''}
        onChange={e => onChange(Number(e.target.value) || 0)}
        className={`w-full bg-white border border-[#E5E0D8] rounded text-right focus:outline-none focus:border-[#B8975A] ${compact ? 'px-2 py-1.5 text-sm' : 'px-3 py-2 text-base'}`}
      />
    </div>
  );
}
