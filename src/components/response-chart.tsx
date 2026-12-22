import type { DayPoint } from "@/lib/tickets";
import { duration } from "@/lib/format";

function niceMax(value: number): number {
  if (value <= 15) return 15;
  if (value <= 30) return 30;
  if (value <= 60) return 60;
  return Math.ceil(value / 30) * 30;
}

export function ResponseChart({ series }: { series: DayPoint[] }) {
  const values = series.map((point) => point.avgMinutes ?? 0);
  const peak = Math.max(...values, 0);
  const max = niceMax(peak);
  const hasData = series.some((point) => point.avgMinutes !== null);

  const grid = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div>
      <div className="grid grid-cols-[38px_1fr]">
        <div className="relative h-[148px]">
          {grid.map((line) => (
            <span
              key={line}
              className="absolute right-1 -translate-y-1/2 text-[10px] text-faint tnum"
              style={{ top: `${(1 - line) * 100}%` }}
            >
              {line === 0 ? "0" : duration(Math.round(max * line))}
            </span>
          ))}
        </div>

        <div className="relative h-[148px]">
          {grid.map((line) => (
            <div
              key={line}
              className="absolute inset-x-0 border-t border-dashed border-line"
              style={{ top: `${(1 - line) * 100}%` }}
            />
          ))}

          <div className="absolute inset-0 flex items-end gap-2 px-1">
            {series.map((point, index) => {
              const height = point.avgMinutes === null ? 0 : (point.avgMinutes / max) * 100;
              const isToday = index === series.length - 1;
              return (
                <div
                  key={point.key}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                  title={
                    point.avgMinutes === null
                      ? `${point.label}: no replies`
                      : `${point.label}: ${duration(point.avgMinutes)} average over ${point.count} reply${point.count === 1 ? "" : "s"}`
                  }
                >
                  {point.avgMinutes === null ? (
                    <div className="h-[2px] w-full rounded-t-[2px] bg-[#e4e4e9]" />
                  ) : (
                    <>
                      <span className="mb-1 hidden text-[10px] font-medium text-ink tnum group-hover:block sm:block">
                        {duration(point.avgMinutes)}
                      </span>
                      <div
                        className={`w-full rounded-t-[3px] transition-colors ${
                          isToday ? "bg-accent hover:bg-[#3730a3]" : "bg-[#2a2a30] hover:bg-black"
                        }`}
                        style={{ height: `${Math.max(height, 3)}%` }}
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="ml-[38px] mt-2 flex gap-2 px-1">
        {series.map((point) => (
          <div key={point.key} className="flex-1 text-center">
            <div className="text-[10.5px] font-medium text-muted">{point.label}</div>
            <div className="text-[10px] text-faint tnum">{point.count || ""}</div>
          </div>
        ))}
      </div>

      <p className="mt-3 border-t border-line pt-2.5 text-[11.5px] text-faint">
        {hasData
          ? "Average minutes to the first agent reply. The number below each day is the count of replies used."
          : "No agent replies in the last seven days. The chart fills in as replies are sent."}
      </p>
    </div>
  );
}
