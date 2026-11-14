import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileText } from "lucide-react";
import { DOC_CATEGORY_ICONS, DOC_CATEGORY_LABELS, type ImportantDocument } from "../types";
import { getDocStatus } from "../status";

export function DocumentRow({ d }: { d: ImportantDocument }) {
  const st = getDocStatus(d);
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
      <div className="flex items-center gap-3">
        <span className="text-lg">{DOC_CATEGORY_ICONS[d.category]}</span>
        <div>
          <p className="text-sm font-medium text-foreground">{d.name}</p>
          <p className="text-xs text-muted-foreground">{d.familyMember} • {DOC_CATEGORY_LABELS[d.category]}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {st && (
          <Badge variant={st.status === "active" ? "secondary" : st.status === "expired" ? "destructive" : "secondary"} className={cn("text-xs", st.status === "attention" && "border-warning/40 text-warning-foreground", st.status === "expiring" && "border-destructive/40")}>
            {st.label}
          </Badge>
        )}
        <Button variant="ghost" size="icon" aria-label="Ver documento" className="h-9 w-9"><FileText className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}
