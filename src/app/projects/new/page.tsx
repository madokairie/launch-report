'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { FunnelType, Channel, FUNNEL_LABELS, CHANNEL_META, createEmptyKPI, getDefaultFunnelStages } from '@/lib/types';
import { saveProject } from '@/lib/store';

export default function NewProjectPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [productName, setProductName] = useState('');
  const [funnelType, setFunnelType] = useState<FunnelType>('seminar_sell');
  const [launchDate, setLaunchDate] = useState('');
  const [launchEndDate, setLaunchEndDate] = useState('');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [targetDescription, setTargetDescription] = useState('');

  const toggleChannel = (ch: Channel) => {
    setChannels(prev =>
      prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]
    );
  };

  const handleCreate = () => {
    if (!name.trim() || !productName.trim() || !launchDate) {
      alert('ローンチ名、商品名、ローンチ日は必須です');
      return;
    }
    if (channels.length === 0) {
      alert('使用チャンネルを1つ以上選択してください');
      return;
    }

    const kpi = createEmptyKPI(channels);
    kpi.funnelStages = getDefaultFunnelStages(funnelType);

    const project = saveProject({
      name: name.trim(),
      productName: productName.trim(),
      funnelType,
      launchDate,
      launchEndDate: launchEndDate || undefined,
      channels,
      targetDescription: targetDescription.trim(),
      kpi,
    });

    router.push(`/projects/${project.id}`);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A]" style={{ fontFamily: "'Georgia', 'Noto Serif JP', serif" }}>
      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => router.push('/')} className="text-[#888880] hover:text-[#666660] transition-colors">
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="text-xs text-[#B8975A] tracking-[3px] uppercase">New Analysis</div>
            <h1 className="text-xl font-normal">ローンチ基本情報</h1>
          </div>
        </div>

        <div className="space-y-6">
          {/* ローンチ名 */}
          <div>
            <label className="block text-sm text-[#666660] mb-1.5">ローンチ名 *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="例: 2026年3月セミナーローンチ"
              className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-base placeholder-[#CCCCCC] focus:outline-none focus:border-[#B8975A]"
            />
          </div>

          {/* 商品名 */}
          <div>
            <label className="block text-sm text-[#666660] mb-1.5">商品・サービス名 *</label>
            <input
              type="text"
              value={productName}
              onChange={e => setProductName(e.target.value)}
              placeholder="例: ○○マスター講座"
              className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-base placeholder-[#CCCCCC] focus:outline-none focus:border-[#B8975A]"
            />
          </div>

          {/* ファネルタイプ */}
          <div>
            <label className="block text-sm text-[#666660] mb-1.5">ファネルタイプ</label>
            <select
              value={funnelType}
              onChange={e => setFunnelType(e.target.value as FunnelType)}
              className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-base focus:outline-none focus:border-[#B8975A]"
            >
              {Object.entries(FUNNEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          {/* 日程 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[#666660] mb-1.5">ローンチ日 *</label>
              <input
                type="date"
                value={launchDate}
                onChange={e => setLaunchDate(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-base focus:outline-none focus:border-[#B8975A]"
              />
            </div>
            <div>
              <label className="block text-sm text-[#666660] mb-1.5">ローンチ終了日</label>
              <input
                type="date"
                value={launchEndDate}
                onChange={e => setLaunchEndDate(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-base focus:outline-none focus:border-[#B8975A]"
              />
            </div>
          </div>

          {/* チャンネル選択 */}
          <div>
            <label className="block text-sm text-[#666660] mb-1.5">使用チャンネル *</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(CHANNEL_META) as Channel[]).map(ch => {
                const meta = CHANNEL_META[ch];
                const selected = channels.includes(ch);
                return (
                  <button
                    key={ch}
                    onClick={() => toggleChannel(ch)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm border transition-colors ${
                      selected
                        ? 'bg-[#B8975A]/10 border-[#B8975A] text-[#B8975A]'
                        : 'bg-white border-[#E5E0D8] text-[#888880] hover:border-[#B8975A]'
                    }`}
                  >
                    <span style={{ color: selected ? meta.color : undefined }}>{meta.icon}</span>
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ターゲット */}
          <div>
            <label className="block text-sm text-[#666660] mb-1.5">ターゲット概要</label>
            <textarea
              value={targetDescription}
              onChange={e => setTargetDescription(e.target.value)}
              placeholder="例: 30-40代女性、起業1-3年目、月商50万円以下の方"
              rows={3}
              className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-base placeholder-[#CCCCCC] focus:outline-none focus:border-[#B8975A] resize-none"
            />
          </div>

          {/* Submit */}
          <button
            onClick={handleCreate}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#B8975A] text-white rounded-lg text-base font-medium hover:bg-[#A6854D] transition-colors"
          >
            KPI入力へ進む
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
