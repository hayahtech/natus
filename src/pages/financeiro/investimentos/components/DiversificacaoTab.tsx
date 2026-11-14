import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CompositionEntry } from "../hooks/useInvestmentMetrics";
import { CLASSES, classColors } from "../types";

interface Props {
  compositionData: CompositionEntry[];
  targetAllocation: Record<string, number>;
}

export function DiversificacaoTab({ compositionData, targetAllocation }: Props) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Alocação Atual vs Ideal</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.keys(CLASSES).map((cls) => {
              const currentPct = compositionData.find((c) => c.name === cls)?.pct || 0;
              const target = targetAllocation[cls] || 0;
              const diff = currentPct - target;
              const isOff = Math.abs(diff) > 5;
              return (
                <div key={cls} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ background: `hsl(${classColors[cls] || "var(--muted-foreground)"})` }}
                      />
                      <span className="font-medium text-foreground">{cls}</span>
                      {isOff && <AlertTriangle className="h-3.5 w-3.5 text-warning" />}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-muted-foreground">Ideal: {target}%</span>
                      <span className={cn("font-medium", isOff ? "text-warning" : "text-foreground")}>
                        Atual: {currentPct.toFixed(1)}%
                      </span>
                      <span
                        className={cn(
                          "text-xs",
                          diff > 0 ? "text-warning" : diff < 0 ? "text-info" : "text-muted-foreground",
                        )}
                      >
                        {diff > 0 ? `+${diff.toFixed(1)}%` : diff < 0 ? `${diff.toFixed(1)}%` : "OK"}
                      </span>
                    </div>
                  </div>
                  <div className="relative h-3 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(currentPct, 100)}%`,
                        background: `hsl(${classColors[cls] || "var(--muted-foreground)"})`,
                      }}
                    />
                    <div
                      className="absolute top-0 h-full w-0.5 bg-foreground/50"
                      style={{ left: `${target}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
