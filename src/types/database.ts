import type { AccentPalette, LifeCategory, MoodOption, SkyMode } from './index'

export interface Database {
  sanctuary: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          locale: 'en-IN'
          currency: 'INR'
          sky_mode: SkyMode
          accent: AccentPalette
          sound_enabled: boolean
          daily_intention: string
          xp: number
          daily_xp: number
          hydration_target: number
          savings_target_inr: number
          no_spend_streak: number
          created_at: string
          updated_at: string
        }
        Insert: Partial<Database['sanctuary']['Tables']['profiles']['Row']> & { id: string }
        Update: Partial<Database['sanctuary']['Tables']['profiles']['Row']>
        Relationships: []
      }
      habits: {
        Row: {
          id: string
          user_id: string
          label: string
          icon: string
          category: LifeCategory
          streak: number
          xp_reward: number
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          label: string
          icon?: string
          category: LifeCategory
          streak?: number
          xp_reward?: number
          sort_order?: number
        }
        Update: Partial<Database['sanctuary']['Tables']['habits']['Insert']>
        Relationships: []
      }
      goals: {
        Row: {
          id: string
          user_id: string
          title: string
          category: LifeCategory
          progress: number
          target_date: string | null
          note: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          category: LifeCategory
          progress?: number
          target_date?: string | null
          note?: string | null
        }
        Update: Partial<Database['sanctuary']['Tables']['goals']['Insert']>
        Relationships: []
      }
      books: {
        Row: {
          id: string
          user_id: string
          title: string
          author: string
          cover_color: string
          current_page: number
          total_pages: number
          completed: boolean
          is_active: boolean
          notes: string | null
          minutes_today: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          author?: string
          cover_color?: string
          current_page?: number
          total_pages: number
          completed?: boolean
          is_active?: boolean
          notes?: string | null
          minutes_today?: number
        }
        Update: Partial<Database['sanctuary']['Tables']['books']['Insert']>
        Relationships: []
      }
      journal_entries: {
        Row: {
          id: string
          user_id: string
          entry_date: string
          title: string
          content: string
          mood: MoodOption
          gratitude: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          entry_date: string
          title?: string
          content: string
          mood?: MoodOption
          gratitude?: string[]
        }
        Update: Partial<Database['sanctuary']['Tables']['journal_entries']['Insert']>
        Relationships: []
      }
      finance_entries: {
        Row: {
          id: string
          user_id: string
          entry_date: string
          label: string
          amount_inr: number
          kind: 'expense' | 'saving'
          category: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          entry_date: string
          label: string
          amount_inr: number
          kind: 'expense' | 'saving'
          category?: string
        }
        Update: Partial<Database['sanctuary']['Tables']['finance_entries']['Insert']>
        Relationships: []
      }
      sanctuary_snapshots: {
        Row: {
          user_id: string
          schema_version: number
          state: unknown
          updated_at: string
        }
        Insert: {
          user_id: string
          schema_version: number
          state: unknown
          updated_at?: string
        }
        Update: {
          schema_version?: number
          state?: unknown
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          id: string
          user_id: string
          endpoint: string
          p256dh: string
          auth: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          endpoint: string
          p256dh: string
          auth: string
        }
        Update: {
          endpoint?: string
          p256dh?: string
          auth?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      get_finora_kpis: {
        Args: { target_month: string }
        Returns: unknown
      }
      auto_link_finora_by_email: {
        Args: Record<string, never>
        Returns: unknown
      }
      upsert_snapshot_if_match: {
        Args: {
          p_schema_version: number
          p_state: unknown
          p_expected_updated_at: string | null
          p_force: boolean
        }
        Returns: unknown
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
