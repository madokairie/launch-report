'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, FileText, BarChart3 } from 'lucide-react';
import { LaunchProject, FUNNEL_LABELS } from '@/lib/types';
import { getProjects, deleteProject } from '@/lib/store';

export default function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState<LaunchProject[]>([]);

  useEffect(() => {
    setProjects(getProjects());
  }, []);

  const handleDelete = (id: string, name: string) => {
    if (confirm(`「${name}」を削除しますか？`)) {
      deleteProject(id);
      setProjects(getProjects());
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A]" style={{ fontFamily: "'Georgia', 'Noto Serif JP', serif" }}>
      <div className="max-w-3xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="text-sm tracking-[6px] text-[#B8975A] mb-4 uppercase">
            Launch Report
          </div>
          <h1 className="text-2xl font-normal mb-2">ローンチ分析レポーター</h1>
          <p className="text-base text-[#888880]">
            ローンチの結果を分析し、提案書レベルのレポートを自動生成
          </p>
        </div>

        {/* New project button */}
        <div className="flex gap-3 mb-8">
          <button
            onClick={() => router.push('/projects/new')}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-[#B8975A] text-white rounded-lg text-base font-medium hover:bg-[#A6854D] transition-colors"
          >
            <Plus size={16} />
            新しいローンチ分析
          </button>
        </div>

        {/* Project list */}
        {projects.length === 0 ? (
          <div className="text-center py-16">
            <BarChart3 size={48} className="mx-auto mb-4 text-[#D5D0C8]" />
            <p className="text-[#888880] mb-2">まだ分析プロジェクトがありません</p>
            <p className="text-sm text-[#AAAAAA]">「新しいローンチ分析」から始めましょう</p>
          </div>
        ) : (
          <div className="space-y-3">
            {projects.map(project => {
              const hasReport = !!project.reportMarkdown;
              const revenue = project.kpi.totalRevenue;
              const roi = project.kpi.totalCost > 0
                ? ((revenue - project.kpi.totalCost) / project.kpi.totalCost * 100).toFixed(0)
                : null;

              return (
                <div
                  key={project.id}
                  onClick={() => router.push(`/projects/${project.id}`)}
                  className="bg-white border border-[#E5E0D8] rounded-lg p-5 cursor-pointer hover:border-[#B8975A] transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-base font-medium">{project.name}</h3>
                        {hasReport && (
                          <span className="text-xs px-2 py-0.5 bg-[#7B9E87]/10 text-[#7B9E87] rounded">
                            レポート済み
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-[#888880]">
                        <span>{project.productName}</span>
                        <span>{FUNNEL_LABELS[project.funnelType]}</span>
                        <span>{project.launchDate}</span>
                      </div>
                      {revenue > 0 && (
                        <div className="flex items-center gap-3 mt-2 text-sm">
                          <span className="text-[#B8975A] font-medium">
                            売上 ¥{revenue.toLocaleString()}
                          </span>
                          {roi && (
                            <span className={Number(roi) >= 0 ? 'text-[#7B9E87]' : 'text-[#C47A5A]'}>
                              ROI {roi}%
                            </span>
                          )}
                          <span className="text-[#888880]">
                            {project.kpi.purchaseCount}件成約
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 ml-3">
                      {hasReport && (
                        <button
                          onClick={e => { e.stopPropagation(); router.push(`/projects/${project.id}/report`); }}
                          className="p-2 text-[#B8975A] hover:bg-[#F5F3F0] rounded transition-colors"
                          title="レポートを見る"
                        >
                          <FileText size={16} />
                        </button>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); handleDelete(project.id, project.name); }}
                        className="p-2 text-[#AAAAAA] hover:text-[#C47A5A] hover:bg-[#F5F3F0] rounded transition-colors"
                        title="削除"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
