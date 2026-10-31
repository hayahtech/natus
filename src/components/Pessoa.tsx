import { Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFiltroPessoa, usePessoas } from "@/hooks/usePessoas";
import { SEM_DONO, pessoaIdDoSelect, selectDoPessoaId } from "@/lib/pessoa";

/** Seletor do topo: de quem estou vendo os números. */
export function SeletorPessoa() {
  const { pessoas } = usePessoas();
  const { filtro, setFiltro } = useFiltroPessoa();
  if (pessoas.length === 0) return null;
  return (
    <Select value={filtro} onValueChange={setFiltro}>
      <SelectTrigger className="h-8 w-auto min-w-[9rem] gap-2 text-xs" aria-label="Ver dados de">
        <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectItem value="todos">Todos</SelectItem>
        <SelectItem value={SEM_DONO}>Só do casal</SelectItem>
        {pessoas.map((p) => (
          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Campo "De quem" dos formulários. */
export function CampoPessoa({
  value,
  onChange,
  id = "campo-pessoa",
}: {
  value: string | null | undefined;
  onChange: (pessoaId: string | null) => void;
  id?: string;
}) {
  const { pessoas } = usePessoas();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>De quem</Label>
      <Select value={selectDoPessoaId(value)} onValueChange={(v) => onChange(pessoaIdDoSelect(v))}>
        <SelectTrigger id={id}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={SEM_DONO}>Casal / casa</SelectItem>
          {pessoas.map((p) => (
            <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {pessoas.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Cadastre vocês dois em <Link to="/familia" className="underline">Família</Link> para separar por pessoa.
        </p>
      )}
    </div>
  );
}
