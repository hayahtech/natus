export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      natus_audit_log: {
        Row: {
          criado_em: string
          dados_antes: Json | null
          dados_depois: Json | null
          id: number
          operacao: string
          registro_id: string | null
          tabela: string
          user_id: string
        }
        Insert: {
          criado_em?: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          id?: number
          operacao: string
          registro_id?: string | null
          tabela: string
          user_id: string
        }
        Update: {
          criado_em?: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          id?: number
          operacao?: string
          registro_id?: string | null
          tabela?: string
          user_id?: string
        }
        Relationships: []
      }
      natus_contas: {
        Row: {
          id: string
          user_id: string
          pessoa_id: string | null
          banco: string
          nome: string
          tipo: string
          saldo: number
          cor: string
          letra: string
          ultima_sync: string
          ativa: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          pessoa_id?: string | null
          banco: string
          nome: string
          tipo: string
          saldo?: number
          cor?: string
          letra?: string
          ultima_sync?: string
          ativa?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          pessoa_id?: string | null
          banco?: string
          nome?: string
          tipo?: string
          saldo?: number
          cor?: string
          letra?: string
          ultima_sync?: string
          ativa?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      natus_transacoes: {
        Row: {
          id: string
          user_id: string
          pessoa_id: string | null
          data: string
          descricao: string
          categoria: string
          conta: string
          tipo: string
          valor: number
          status: string
          observacao: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          pessoa_id?: string | null
          data: string
          descricao: string
          categoria: string
          conta: string
          tipo: string
          valor: number
          status?: string
          observacao?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          pessoa_id?: string | null
          data?: string
          descricao?: string
          categoria?: string
          conta?: string
          tipo?: string
          valor?: number
          status?: string
          observacao?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      natus_metas_financeiras: {
        Row: {
          id: string
          user_id: string
          pessoa_id: string | null
          nome: string
          emoji: string
          categoria: string
          valor_alvo: number
          valor_atual: number
          data_alvo: string
          prioridade: string
          cor: string
          instrumento: string
          aporte_mensal: number
          observacao: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          pessoa_id?: string | null
          nome: string
          emoji?: string
          categoria: string
          valor_alvo: number
          valor_atual?: number
          data_alvo: string
          prioridade?: string
          cor?: string
          instrumento?: string
          aporte_mensal?: number
          observacao?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          pessoa_id?: string | null
          nome?: string
          emoji?: string
          categoria?: string
          valor_alvo?: number
          valor_atual?: number
          data_alvo?: string
          prioridade?: string
          cor?: string
          instrumento?: string
          aporte_mensal?: number
          observacao?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      natus_aportes_meta: {
        Row: {
          id: string
          user_id: string
          meta_id: string
          data: string
          valor: number
          instrumento: string
          observacao: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          meta_id: string
          data: string
          valor: number
          instrumento?: string
          observacao?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          meta_id?: string
          data?: string
          valor?: number
          instrumento?: string
          observacao?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "natus_aportes_meta_meta_id_fkey"
            columns: ["meta_id"]
            isOneToOne: false
            referencedRelation: "natus_metas_financeiras"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      natus_check_auth_rate_limit: {
        Args: { p_chave: string; p_janela_segs: number; p_max: number }
        Returns: undefined
      }
      natus_check_rate_limit: {
        Args: {
          p_action: string
          p_max_requests?: number
          p_window_seconds?: number
        }
        Returns: boolean
      }
      natus_incrementar_valor_meta: {
        Args: {
          p_meta_id: string
          p_valor: number
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
