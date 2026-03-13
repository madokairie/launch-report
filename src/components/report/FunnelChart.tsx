'use client';

import { FunnelStageKPI } from '@/lib/types';

interface Props {
  stages: FunnelStageKPI[];
}

export default function FunnelChart({ stages }: Props) {
  const validStages = stages.filter(s => s.stage);
  if (validStages.length === 0) return null;

  const maxCount = Math.max(...validStages.map(s => s.count), 1);

  return (
    <div className="space-y-1.5">
      {validStages.map((stage, idx) => {
        const width = maxCount > 0 ? Math.max((stage.count / maxCount) * 100, 8) : 8;
        const convRate = idx > 0 && validStages[idx - 1].count > 0
          ? (stage.count / validStages[idx - 1].count * 100).toFixed(1)
          : null;

        // Gradient from gold to green
        const t = validStages.length > 1 ? idx / (validStages.length - 1) : 0;
        const color = interpolateColor('#C8A96E', '#7B9E87', t);

        return (
          <div key={idx}>
            <div className="flex items-center gap-3">
              <div className="w-24 text-xs text-[#666660] text-right truncate">{stage.stage}</div>
              <div className="flex-1 relative">
                <div
                  className="h-8 rounded flex items-center px-3 transition-all duration-300"
                  style={{
                    width: `${width}%`,
                    backgroundColor: color + '20',
                    borderLeft: `3px solid ${color}`,
                  }}
                >
                  <span className="text-sm font-medium" style={{ color }}>
                    {stage.count.toLocaleString()}
                  </span>
                </div>
              </div>
              {convRate && (
                <div className="w-16 text-xs text-[#B8975A] text-right">
                  {convRate}%
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function interpolateColor(from: string, to: string, t: number): string {
  const f = hexToRgb(from);
  const tt = hexToRgb(to);
  const r = Math.round(f.r + (tt.r - f.r) * t);
  const g = Math.round(f.g + (tt.g - f.g) * t);
  const b = Math.round(f.b + (tt.b - f.b) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

function hexToRgb(hex: string) {
  const v = parseInt(hex.slice(1), 16);
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
}
