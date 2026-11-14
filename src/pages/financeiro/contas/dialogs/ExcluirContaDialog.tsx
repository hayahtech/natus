import { Loader2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useDeleteConta } from "@/hooks/useContas";

interface Props {
  /** Id da conta a remover; null = diálogo fechado. */
  contaId: string | null;
  onClose: () => void;
}

export function ExcluirContaDialog({ contaId, onClose }: Props) {
  const deleteMutation = useDeleteConta();

  async function confirmarDelete() {
    if (!contaId) return;
    try {
      await deleteMutation.mutateAsync(contaId);
    } catch {
      toast.error("Erro ao remover conta.");
    }
    onClose();
  }

  return (
    <AlertDialog open={!!contaId} onOpenChange={v => !v && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover conta?</AlertDialogTitle>
          <AlertDialogDescription>
            A conta será removida da lista. Esta ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirmarDelete}
            disabled={deleteMutation.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
          >
            {deleteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Remover
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
