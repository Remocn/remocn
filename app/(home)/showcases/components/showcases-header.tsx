export const SHOWCASES_DESCRIPTION =
  "完整视频作品，以及它们使用的可复用动效组件。";
export function ShowcasesHeader({ clips }: { clips: number; total: number }) {
  return (
    <header className="landing-container pt-14 pb-10 md:pt-20">
      <p className="mb-4 text-sm text-muted-foreground">
        我的作品 · {clips} 个视频
      </p>
      <h1 className="text-4xl font-medium tracking-tight md:text-6xl">
        Showcases
      </h1>
      <p className="mt-5 text-base leading-7 text-muted-foreground">
        {SHOWCASES_DESCRIPTION}
      </p>
    </header>
  );
}
