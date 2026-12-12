export type PlanTier = 'free' | 'pro';

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  plan: PlanTier;
  app_store_transaction_id: string | null;
  upgraded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SavedMachineRow {
  id: string;
  user_id: string;
  name: string;
  machine_type: 'DFA' | 'NFA' | 'eNFA' | 'PDA';
  regex: string | null;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          plan?: PlanTier;
          app_store_transaction_id?: string | null;
          upgraded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          plan?: PlanTier;
          app_store_transaction_id?: string | null;
          upgraded_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      saved_machines: {
        Row: SavedMachineRow;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          machine_type: 'DFA' | 'NFA' | 'eNFA' | 'PDA';
          regex?: string | null;
          payload: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          machine_type?: 'DFA' | 'NFA' | 'eNFA' | 'PDA';
          regex?: string | null;
          payload?: Record<string, unknown>;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      plan_tier: PlanTier;
    };
    CompositeTypes: Record<string, never>;
  };
}
