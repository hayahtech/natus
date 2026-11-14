import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";
import { toast } from "sonner";
import { mensagemAmigavel } from "./erros";

export const TOAST_FALHA_GRAVAR = "natus-falha-gravar";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
    queryCache: new QueryCache({
      onError: (error, query) => {
        console.error("Natus: falha ao carregar", query.queryKey, error);
        if (query.state.data !== undefined) return;
        // Um aviso só, mesmo quando várias consultas da tela falham juntas.
        toast.error("Falha ao carregar dados", {
          id: "natus-falha-carregar",
          description: mensagemAmigavel(error),
        });
      },
    }),
    // Rede de segurança: nenhuma gravação falha em silêncio. A tela que quiser dar uma mensagem
    // mais específica usa o mesmo id (TOAST_FALHA_GRAVAR) e substitui este aviso em vez de empilhar.
    mutationCache: new MutationCache({
      onError: (error) => {
        console.error("Natus: falha ao gravar", error);
        toast.error("Não foi possível salvar", {
          id: TOAST_FALHA_GRAVAR,
          description: mensagemAmigavel(error),
        });
      },
    }),
  });
}
