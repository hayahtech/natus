import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Filter, Plus } from "lucide-react";
import { DOC_CATEGORY_ICONS, DOC_CATEGORY_LABELS, type ImportantDocument } from "../types";
import { DocumentRow } from "./DocumentRow";

interface Props {
  filtered: ImportantDocument[];
  filter: string;
  onFilterChange: (v: string) => void;
  onAdd: () => void;
}

export function DocumentosTab({ filtered, filter, onFilterChange, onAdd }: Props) {
  return (
    <>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Select value={filter} onValueChange={onFilterChange}>
          <SelectTrigger aria-label="Filtrar documentos" className="w-48"><Filter className="h-3.5 w-3.5 mr-2" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {Object.entries(DOC_CATEGORY_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{DOC_CATEGORY_ICONS[k]} {v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={onAdd} className="gap-2"><Plus className="h-4 w-4" /> Novo documento</Button>
      </div>

      <div className="space-y-2">
        {filtered.map(d => <DocumentRow key={d.id} d={d} />)}
      </div>
      {filtered.length === 0 && (
        <p className="text-center text-muted-foreground py-8">Nenhum documento encontrado.</p>
      )}
    </>
  );
}
