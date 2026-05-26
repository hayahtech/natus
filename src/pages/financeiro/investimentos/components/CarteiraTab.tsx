import { format, parseISO } from "date-fns";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { benchmarkData } from "../data/mock";
import type { CompositionEntry } from "../hooks/useInvestmentMetrics";
import { CLASSES, classColors, fmtPct, type Investment } from "../types";

interface Props {
  investments: Investment[];
  compositionData: CompositionEntry[];
  filterClass: string;
  onFilterClassChange: (value: string) => void;
  onSelectInvestment: (inv: Investment) => void;
}

export function CarteiraTab({
  investments,
  compositionData,
  filterClass,
  onFilterClassChange,
  onSelectInvestment,
}: Props) {
  const filtered = filterClass === "all" ? investments : investments.filter((i) => i.classe === filterClass);

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Composição da Carteira</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={compositionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, pct }) => `${name.split(" ")[0]} ${pct.toFixed(0)}%`}
                  labelLine={false}
                >
                  {compositionData.map((entry) => (
                    <Cell key={entry.name} fill={`hsl(${classColors[entry.name] || "0 0% 50%"})`} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => fmt(v)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Evolução vs Benchmarks</CardTitle>
            <CardDescription>Base 100</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={benchmarkData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" domain={[98, "auto"]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="carteira" stroke="hsl(var(--primary))" strokeWidth={2.5} name="Carteira" dot={false} />
                <Line type="monotone" dataKey="cdi" stroke="hsl(var(--info))" strokeWidth={1.5} strokeDasharray="5 5" name="CDI" dot={false} />
                <Line type="monotone" dataKey="ipca" stroke="hsl(var(--warning))" strokeWidth={1.5} strokeDasharray="5 5" name="IPCA" dot={false} />
                <Line type="monotone" dataKey="ibov" stroke="hsl(var(--destructive))" strokeWidth={1.5} strokeDasharray="5 5" name="IBOV" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Investimentos</CardTitle>
          <Select value={filterClass} onValueChange={onFilterClassChange}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrar classe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as classes</SelectItem>
              {Object.keys(CLASSES).map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Classe</TableHead>
                  <TableHead>Instituição</TableHead>
                  <TableHead className="text-right">Aplicado</TableHead>
                  <TableHead className="text-right">Atual</TableHead>
                  <TableHead className="text-right">Rent. R$</TableHead>
                  <TableHead className="text-right">Rent. %</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead>Liquidez</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((inv) => {
                  const ret = inv.current_value - inv.applied_value;
                  const retPct = inv.applied_value > 0 ? (ret / inv.applied_value) * 100 : 0;
                  return (
                    <TableRow key={inv.id} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectInvestment(inv)}>
                      <TableCell className="font-medium">{inv.name}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          style={{
                            borderColor: `hsl(${classColors[inv.classe] || "0 0% 50%"})`,
                            color: `hsl(${classColors[inv.classe] || "0 0% 50%"})`,
                          }}
                        >
                          {inv.subclasse || inv.classe}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{inv.institution}</TableCell>
                      <TableCell className="text-right">{fmt(inv.applied_value)}</TableCell>
                      <TableCell className="text-right font-medium">{fmt(inv.current_value)}</TableCell>
                      <TableCell className={cn("text-right", ret >= 0 ? "text-primary" : "text-destructive")}>{fmt(ret)}</TableCell>
                      <TableCell className={cn("text-right font-medium", retPct >= 0 ? "text-primary" : "text-destructive")}>
                        {fmtPct(retPct)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {inv.maturity_date ? format(parseISO(inv.maturity_date), "dd/MM/yyyy") : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs">
                          {inv.liquidity}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
