import { PUBLISHED_COMPONENTS } from "@/config/personal-library";
import { convertNpmCommand } from "@/lib/convert-npm-command";
import { cn } from "@/lib/utils";
import { BLOCK_SPACING } from "./blocks/spacing";
import { CodeBlockCommand } from "./code-block-command";

export function InstallBlock({ name }: { name: string }) {
  const own = PUBLISHED_COMPONENTS.some((c) => c.name === name);
  const target = own
    ? `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/r/${name}.json`
    : `@remocn/${name}`;
  const npmCommand = `npx shadcn@latest add ${target}`;
  return (
    <div
      id="installation"
      className={cn("not-prose scroll-mt-24", BLOCK_SPACING)}
    >
      <CodeBlockCommand
        title="Installation"
        component={name}
        prompt={`Add the ${target} component to my project.`}
        {...convertNpmCommand(npmCommand)}
      />
    </div>
  );
}
