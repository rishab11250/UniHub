import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Video, FlaskConical, Cpu, Music, Box, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoryBadgeProps {
  category: string;
  className?: string;
  showIcon?: boolean;
}

export function getCategoryIcon(category: string, className = "h-3.5 w-3.5") {
  const cat = (category || "").toLowerCase();
  if (cat.includes("media") || cat.includes("camera") || cat.includes("video")) {
    return <Video className={className} />;
  }
  if (cat.includes("lab") || cat.includes("science") || cat.includes("physics") || cat.includes("chem")) {
    return <FlaskConical className={className} />;
  }
  if (cat.includes("comput") || cat.includes("cluster") || cat.includes("ai") || cat.includes("server")) {
    return <Cpu className={className} />;
  }
  if (cat.includes("studio") || cat.includes("audio") || cat.includes("sound") || cat.includes("music")) {
    return <Music className={className} />;
  }
  return <Box className={className} />;
}

export function CategoryBadge({ category, className, showIcon = true }: CategoryBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "gap-1.5 border border-border/60 bg-muted/70 text-foreground/80 font-medium px-2 py-0.5 text-[11px]",
        className
      )}
    >
      {showIcon && getCategoryIcon(category, "h-3 w-3 text-muted-foreground shrink-0")}
      <span>{category}</span>
    </Badge>
  );
}
