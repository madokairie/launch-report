'use client';

import { useState, useEffect, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Copy, Check, Download, RefreshCw, Loader2, Pencil, FileText } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { LaunchProject, FUNNEL_LABELS } from '@/lib/types';
import { getProject, updateProject } from '@/lib/store';
import FunnelChart from '@/components/report/FunnelChart';

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [project, setProject] = useState<LaunchProject | null>(null);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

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

  const handleDownloadMd = () => {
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

  const handleDownloadPdf = async () => {
    if (!reportRef.current || !project || exportingPdf) return;
    setExportingPdf(true);

    try {
      const html2canvas = (await import('html2canvas-pro')).default;
      const { jsPDF } = await import('jspdf');

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 15;
      const contentWidth = pageWidth - margin * 2;
      const maxContentHeight = pageHeight - margin * 2;

      // Render entire report as one tall canvas
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        logging: false,
      });

      const scaleFactor = canvas.width / contentWidth;
      const pageSliceHeightPx = maxContentHeight * scaleFactor;
      const totalPages = Math.ceil(canvas.height / pageSliceHeightPx);

      // Helper: find the best "white row" near a target Y to avoid cutting through text
      const findSafeBreak = (targetY: number, searchRange: number): number => {
        const ctx = canvas.getContext('2d')!;
        const scanWidth = canvas.width;
        const startY = Math.max(0, Math.floor(targetY - searchRange));
        const endY = Math.min(canvas.height - 1, Math.floor(targetY + searchRange * 0.3));

        let bestY = Math.floor(targetY);
        let bestScore = -1;

        for (let y = startY; y <= endY; y++) {
          const row = ctx.getImageData(0, y, scanWidth, 1).data;
          let whiteCount = 0;
          // Sample every 4th pixel for speed
          for (let x = 0; x < scanWidth * 4; x += 16) {
            const r = row[x], g = row[x + 1], b = row[x + 2];
            if (r > 245 && g > 245 && b > 245) whiteCount++;
          }
          const score = whiteCount;
          // Prefer rows closer to target (slight penalty for being far)
          const distance = Math.abs(y - targetY);
          const adjustedScore = score - distance * 0.02;
          if (adjustedScore > bestScore) {
            bestScore = adjustedScore;
            bestY = y;
          }
        }
        return bestY;
      };

      // Calculate all page break points
      const breakPoints: number[] = [0];
      for (let i = 1; i < totalPages; i++) {
        const idealBreak = breakPoints[i - 1] + pageSliceHeightPx;
        if (idealBreak >= canvas.height) break;
        // Search within ~60px range (about 2 lines of text at 2x scale)
        const safeBreak = findSafeBreak(idealBreak, 120);
        breakPoints.push(safeBreak);
      }
      breakPoints.push(canvas.height);

      const pageCanvas = document.createElement('canvas');
      const pageCtx = pageCanvas.getContext('2d')!;

      for (let i = 0; i < breakPoints.length - 1; i++) {
        const srcY = breakPoints[i];
        const srcEndY = breakPoints[i + 1];
        const sliceHeight = srcEndY - srcY;

        if (sliceHeight <= 0) continue;

        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeight;
        pageCtx.fillStyle = '#FFFFFF';
        pageCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        pageCtx.drawImage(canvas, 0, srcY, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);

        if (i > 0) pdf.addPage();

        const sliceImgHeight = (sliceHeight / scaleFactor);
        // Center vertically on page
        const yOffset = margin + (maxContentHeight - sliceImgHeight) / 2;
        const finalY = sliceImgHeight >= maxContentHeight ? margin : Math.max(margin, yOffset);

        pdf.addImage(pageCanvas.toDataURL('image/png'), 'PNG', margin, finalY, contentWidth, sliceImgHeight);
      }

      // Add copyright footer to every page
      const totalPdfPages = pdf.getNumberOfPages();
      const copyrightText = `© ${new Date().getFullYear()} Mcreate Inc. All Rights Reserved.`;
      for (let p = 1; p <= totalPdfPages; p++) {
        pdf.setPage(p);
        pdf.setFontSize(7);
        pdf.setTextColor(170, 170, 170);
        pdf.text(copyrightText, pageWidth / 2, pageHeight - 8, { align: 'center' });
      }

      pdf.save(`${project.name}_分析レポート_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (err) {
      console.error('PDF export error:', err);
      alert('PDF生成に失敗しました。');
    } finally {
      setExportingPdf(false);
    }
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
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#B8975A] text-white rounded text-sm font-medium hover:bg-[#A6854D] transition-colors disabled:opacity-50"
            >
              {exportingPdf ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              {exportingPdf ? '生成中...' : 'PDF'}
            </button>
            <button
              onClick={handleDownloadMd}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F3F0] border border-[#D5D0C8] rounded text-sm text-[#666660] hover:border-[#B8975A] transition-colors"
            >
              <FileText size={13} />
              MD
            </button>
            <button
              onClick={handleRegenerate}
              disabled={regenerating}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F3F0] border border-[#D5D0C8] rounded text-sm text-[#666660] hover:border-[#B8975A] transition-colors disabled:opacity-50"
            >
              {regenerating ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              再生成
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* PDF capture area */}
        <div ref={reportRef} className="bg-white rounded-lg border border-[#E5E0D8] p-8 sm:p-10">
          {/* PDF header section */}
          <div data-pdf-section="header">
            <div className="mb-8 pb-5 border-b-2 border-[#B8975A]">
              <h1 className="text-xl font-medium text-[#1A1A1A] mb-2">{project.name} — ローンチ分析レポート</h1>
              <div className="text-sm text-[#888880] leading-relaxed">
                {project.productName} | {FUNNEL_LABELS[project.funnelType]} | {project.launchDate}
                {project.reportGeneratedAt && ` | レポート生成: ${new Date(project.reportGeneratedAt).toLocaleDateString('ja-JP')}`}
              </div>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-10">
              <QuickStat label="総売上" value={`¥${kpi.totalRevenue.toLocaleString()}`} />
              <QuickStat label="購入者" value={`${kpi.purchaseCount}件`} />
              <QuickStat label="ROI" value={roi ? `${roi}%` : '-'} />
              <QuickStat label="リスト" value={kpi.listSize.toLocaleString()} />
              <QuickStat label="単価" value={`¥${kpi.unitPrice.toLocaleString()}`} />
            </div>

            {/* Funnel visualization */}
            {kpi.funnelStages.filter(s => s.stage && s.count > 0).length > 0 && (
              <div className="mb-10 bg-[#FAFAF8] border border-[#E5E0D8] rounded-lg p-6">
                <h3 className="text-sm text-[#888880] mb-4 uppercase tracking-wider">Funnel Overview</h3>
                <FunnelChart stages={kpi.funnelStages} />
              </div>
            )}
          </div>

          {/* Report content */}
          <div data-pdf-section="content" className="prose-report">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{project.reportMarkdown || ''}</ReactMarkdown>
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
    <div className="bg-[#FAFAF8] border border-[#E5E0D8] rounded-lg px-4 py-3 text-center">
      <div className="text-xs text-[#AAAAAA] mb-1">{label}</div>
      <div className="text-base font-medium text-[#1A1A1A]">{value}</div>
    </div>
  );
}
