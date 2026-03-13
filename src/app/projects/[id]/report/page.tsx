'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Copy, Check, Download, RefreshCw, Loader2, Pencil } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { LaunchProject, FUNNEL_LABELS } from '@/lib/types';
import { getProject, updateProject } from '@/lib/store';
import FunnelChart from '@/components/report/FunnelChart';

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [project, setProject] = useState<LaunchProject | null>(null);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    const p = getProject(id);
    if (!p) { router.push('/'); return; }
    if (!p.reportMarkdown) { router.push(`/projects/${id}`); return; }
    setProject(p);
  }, [id, router]);

  const handleCopy = () => {
    if (!project?.reportMarkdown) return;
    navigator.clipboard.writeText(project.reportMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!project?.reportMarkdown) return;

    const header = `# ${project.name} — ローンチ分析レポート\n`;
    const meta = `> ${project.productName} | ${FUNNEL_LABELS[project.funnelType]} | ${project.launchDate}\n> レポート生成日: ${project.reportGeneratedAt ? new Date(project.reportGeneratedAt).toLocaleDateString('ja-JP') : '-'}\n\n---\n\n`;
    const content = header + meta + project.reportMarkdown;

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name}_分析レポート_${new Date().toISOString().split('T')[0]}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleRegenerate = async () => {
    if (!project || regenerating) return;
    setRegenerating(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project }),
      });
      if (!res.ok) throw new Error('Failed');
      const { report } = await res.json();
      const updated = updateProject(id, { reportMarkdown: report, reportGeneratedAt: new Date().toISOString() });
      if (updated) setProject(updated);
    } catch {
      alert('レポートの再生成に失敗しました');
    } finally {
      setRegenerating(false);
    }
  };

  if (!project) return null;

  const kpi = project.kpi;
  const roi = kpi.totalCost > 0
    ? ((kpi.totalRevenue - kpi.totalCost) / kpi.totalCost * 100).toFixed(0)
    : null;

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A]" style={{ fontFamily: "'Georgia', 'Noto Serif JP', serif" }}>
      {/* Header */}
      <div className="border-b border-[#E5E0D8] px-6 py-3 sticky top-0 bg-[#FAFAF8] z-10">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push(`/projects/${id}`)} className="text-[#888880] hover:text-[#666660] transition-colors">
              <ArrowLeft size={18} />
            </button>
            <div>
              <div className="text-xs text-[#B8975A] tracking-[3px] uppercase">Analysis Report</div>
              <h1 className="text-base">{project.name}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push(`/projects/${id}`)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F3F0] border border-[#D5D0C8] rounded text-sm text-[#666660] hover:border-[#B8975A] transition-colors"
            >
              <Pencil size={13} />
              KPI編集
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F3F0] border border-[#D5D0C8] rounded text-sm text-[#666660] hover:border-[#B8975A] transition-colors"
            >
              {copied ? <Check size={13} className="text-[#7B9E87]" /> : <Copy size={13} />}
              {copied ? 'コピー済み' : 'コピー'}
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F3F0] border border-[#D5D0C8] rounded text-sm text-[#666660] hover:border-[#B8975A] transition-colors"
            >
              <Download size={13} />
              MD
            </button>
            <button
              onClick={handleRegenerate}
              disabled={regenerating}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#B8975A] text-white rounded text-sm font-medium hover:bg-[#A6854D] transition-colors disabled:opacity-50"
            >
              {regenerating ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              再生成
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Quick stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
          <QuickStat label="総売上" value={`¥${kpi.totalRevenue.toLocaleString()}`} />
          <QuickStat label="購入者" value={`${kpi.purchaseCount}件`} />
          <QuickStat label="ROI" value={roi ? `${roi}%` : '-'} />
          <QuickStat label="リスト" value={kpi.listSize.toLocaleString()} />
          <QuickStat label="単価" value={`¥${kpi.unitPrice.toLocaleString()}`} />
        </div>

        {/* Funnel visualization */}
        {kpi.funnelStages.filter(s => s.stage && s.count > 0).length > 0 && (
          <div className="mb-8 bg-white border border-[#E5E0D8] rounded-lg p-6">
            <h3 className="text-sm text-[#888880] mb-3 uppercase tracking-wider">Funnel Overview</h3>
            <FunnelChart stages={kpi.funnelStages} />
          </div>
        )}

        {/* Report content */}
        <div className="bg-white border border-[#E5E0D8] rounded-lg p-8">
          <div className="prose-report">
            <ReactMarkdown>{project.reportMarkdown || ''}</ReactMarkdown>
          </div>
        </div>

        {/* Meta */}
        <div className="mt-4 text-center text-xs text-[#AAAAAA]">
          レポート生成日: {project.reportGeneratedAt ? new Date(project.reportGeneratedAt).toLocaleString('ja-JP') : '-'}
        </div>
      </div>
    </div>
  );
}

function QuickStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-[#E5E0D8] rounded-lg px-3 py-2.5 text-center">
      <div className="text-xs text-[#AAAAAA]">{label}</div>
      <div className="text-sm font-medium text-[#1A1A1A]">{value}</div>
    </div>
  );
}
