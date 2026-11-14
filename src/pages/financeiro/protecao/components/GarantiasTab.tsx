import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, CheckCircle2, Filter, Plus, XCircle } from "lucide-react";
import type { WarrantyProduct } from "../types";
import { getWarrantyStatus } from "../status";
import { WarrantyCard } from "./WarrantyCard";

interface Props {
  warranties: WarrantyProduct[];
  filtered: WarrantyProduct[];
  filter: string;
  onFilterChange: (v: string) => void;
  onAdd: () => void;
}

export function GarantiasTab({ warranties, filtered, filter, onFilterChange, onAdd }: Props) {
  return (
    <>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Select value={filter} onValueChange={onFilterChange}>
          <SelectTrigger aria-label="Filtrar garantias" className="w-48"><Filter className="h-3.5 w-3.5 mr-2" /><SelectValue placeholder="Filtrar" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="active">✅ Ativas</SelectItem>
            <SelectItem value="expiring">⚠️ Vencendo</SelectItem>
            <SelectItem value="expired">❌ Expiradas</SelectItem>
            <SelectItem value="eletronico">📱 Eletrônicos</SelectItem>
            <SelectItem value="eletrodomestico">🏠 Eletrodomésticos</SelectItem>
            <SelectItem value="veiculo">🚗 Veículos</SelectItem>
            <SelectItem value="ferramenta">🔧 Ferramentas</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={onAdd} className="gap-2"><Plus className="h-4 w-4" /> Nova garantia</Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card><CardContent className="pt-5 text-center">
          <CheckCircle2 className="h-5 w-5 text-primary mx-auto mb-1" />
          <p className="text-2xl font-bold text-foreground">{warranties.filter(w => getWarrantyStatus(w).status === "active").length}</p>
          <p className="text-xs text-muted-foreground">Ativas</p>
        </CardContent></Card>
        <Card><CardContent className="pt-5 text-center">
          <AlertTriangle className="h-5 w-5 text-warning mx-auto mb-1" />
          <p className="text-2xl font-bold text-foreground">{warranties.filter(w => getWarrantyStatus(w).status === "expiring").length}</p>
          <p className="text-xs text-muted-foreground">Vencendo</p>
        </CardContent></Card>
        <Card><CardContent className="pt-5 text-center">
          <XCircle className="h-5 w-5 text-destructive mx-auto mb-1" />
          <p className="text-2xl font-bold text-foreground">{warranties.filter(w => getWarrantyStatus(w).status === "expired").length}</p>
          <p className="text-xs text-muted-foreground">Expiradas</p>
        </CardContent></Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map(w => <WarrantyCard key={w.id} w={w} />)}
      </div>
      {filtered.length === 0 && (
        <p className="text-center text-muted-foreground py-8">Nenhuma garantia encontrada.</p>
      )}
    </>
  );
}
