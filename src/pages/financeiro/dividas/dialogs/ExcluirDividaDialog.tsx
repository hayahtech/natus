import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Props {
  aberto: boolean;
  onCancelar: () => void;
  onConfirmar: () => void;
  excluindo: boolean;
}

export function ExcluirDividaDialog({ aberto, onCancelar, onConfirmar, excluindo }: Props) {
  return (
    <AlertDialog open={aberto} onOpenChange={v => !v && onCancelar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir dívida?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação não pode ser desfeita. A dívida será removida permanentemente.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={e => { e.preventDefault(); onConfirmar(); }}
            disabled={excluindo}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
