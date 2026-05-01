import { useProfile } from "@/contexts/ProfileContext";

interface PersonalOnlyPageProps {
  children: React.ReactNode;
  /** Ícone ou emoji exibido na tela de fallback */
  icon?: React.ReactNode;
  /** Título da página exibido no fallback */
  title?: string;
}

/**
 * Wrapper que exibe um fallback amigável quando o perfil ativo é "empresarial".
 * Substitui os 11 if-checks manuais espalhados pelas páginas pessoais.
 *
 * @example
 * export default function MinhaPage() {
 *   return (
 *     <PersonalOnlyPage title="Minha Página" icon={<MyIcon />}>
 *       <ConteudoReal />
 *     </PersonalOnlyPage>
 *   );
 * }
 */
export function PersonalOnlyPage({ children, icon, title = "Esta página" }: PersonalOnlyPageProps) {
  const { isEmpresarial } = useProfile();

  if (isEmpresarial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        {icon && <div className="text-muted-foreground [&>svg]:h-16 [&>svg]:w-16">{icon}</div>}
        <h2 className="text-2xl font-semibold text-foreground">{title}</h2>
        <p className="text-muted-foreground max-w-md">
          Disponível apenas no perfil Pessoal. Alterne seu perfil para acessar.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
