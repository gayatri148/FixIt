import { useState } from 'react';

export function BeforeAfterSlider({ beforeUrl, afterUrl }) {
  const [position, setPosition] = useState(50);

  if (!beforeUrl || !afterUrl) return null;

  return (
    <div className="space-y-2">
      <div className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900 select-none sm:h-80">
        {/* After (Resolution) */}
        <img
          src={afterUrl}
          alt="After resolution"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <span className="absolute right-3 top-3 rounded-md bg-emerald-600/90 px-2.5 py-1 text-xs font-semibold text-white">
          After (Resolved)
        </span>

        {/* Before (Reported) clipped by slider */}
        <div
          className="absolute inset-y-0 left-0 overflow-hidden"
          style={{ width: `${position}%` }}
        >
          <img
            src={beforeUrl}
            alt="Before resolution"
            className="h-full w-full max-w-none object-cover"
            style={{ width: '100vw', maxWidth: '900px' }}
          />
          <span className="absolute left-3 top-3 rounded-md bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white">
            Before (Reported)
          </span>
        </div>

        {/* Divider line */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-md"
          style={{ left: `${position}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-xs font-bold text-white shadow">
            ↔
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-xs font-medium text-slate-500">Before</span>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
        />
        <span className="text-xs font-medium text-emerald-700">After</span>
      </div>
    </div>
  );
}
