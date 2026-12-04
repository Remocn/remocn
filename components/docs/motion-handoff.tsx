"use client";
import Link from "next/link";
import { formatFrame } from "@/lib/frame-time";
import { textHandoff } from "@/registry/remocn/character-blur-cycle/timing";
import { logoHandoff } from "@/registry/remocn/logo-focus-cycle/timing";
import { backgroundHandoff } from "@/registry/remocn/soft-blue-background/timing";
export function MotionHandoff({
  name,
  values,
}: {
  name: string;
  values: Record<string, unknown>;
}) {
  const h =
    name === "character-blur-cycle"
      ? textHandoff(values)
      : name === "logo-focus-cycle"
        ? logoHandoff(values)
        : name === "soft-blue-background"
          ? backgroundHandoff(values)
          : null;
  if (!h) return null;
  return (
    <section className="mt-5 rounded-xl border p-4" aria-label="首尾衔接信息">
      <h3 className="font-semibold">首尾衔接 · 30fps 基准帧</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th className="p-2">边界</th>
              <th className="p-2">帧范围</th>
              <th className="p-2">控制者</th>
              <th className="p-2">推荐 Transition</th>
            </tr>
          </thead>
          <tbody>
            {(["entrance", "exit"] as const).map((key) => {
              const b = h[key];
              return (
                <tr key={key} className="border-t">
                  <td className="p-2">
                    {key === "entrance" ? "入场" : "退场"}
                    <div className="text-xs text-muted-foreground">
                      {b.effect}
                    </div>
                  </td>
                  <td className="p-2 whitespace-nowrap">
                    {formatFrame(b.startFrame)}–{formatFrame(b.endFrame)}
                  </td>
                  <td className="p-2">
                    {b.owner === "component" ? "组件自身" : "外部 Transition"}
                  </td>
                  <td className="p-2">
                    <Link
                      className="underline"
                      href={`/docs/transitions/${b.recommendedTransition}`}
                    >
                      {b.recommendedTransition}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        稳定内容区间：{formatFrame(h.stableStartFrame)}–
        {formatFrame(h.stableEndFrame)}。推荐不自动应用；将入场／退场控制改为
        transition 后，再在外层放置对应转场。同一交界只使用一个 Transition。
      </p>
    </section>
  );
}
