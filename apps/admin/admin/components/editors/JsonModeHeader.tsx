import { Code } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TypographyMuted } from "@/components/ui/typography";

export function JsonModeHeader({
  title,
  description,
  jsonMode,
  disabled,
  onToggle,
}: {
  title: string;
  description: string;
  jsonMode: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <p className="text-xs font-medium tracking-wider text-muted-foreground/60 uppercase">
          {title}
        </p>
        <TypographyMuted className="text-xs leading-snug">{description}</TypographyMuted>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-6 shrink-0 gap-1.5 rounded-md px-2 text-xs text-muted-foreground/50 hover:text-foreground"
        disabled={disabled}
        onClick={onToggle}
      >
        <Code className="size-3" />
        {jsonMode ? "Editor" : "JSON"}
      </Button>
    </div>
  );
}
