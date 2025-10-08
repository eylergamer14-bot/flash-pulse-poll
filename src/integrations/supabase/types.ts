export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_access_log: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          id: string
          resource: string
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          id?: string
          resource: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          resource?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          admin_user_id: string
          created_at: string
          expires_at: string | null
          id: string
          is_read: boolean
          message: string
          metadata: Json | null
          notification_type: string
          priority: string
          read_at: string | null
          title: string
        }
        Insert: {
          admin_user_id: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_read?: boolean
          message: string
          metadata?: Json | null
          notification_type: string
          priority?: string
          read_at?: string | null
          title: string
        }
        Update: {
          admin_user_id?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_read?: boolean
          message?: string
          metadata?: Json | null
          notification_type?: string
          priority?: string
          read_at?: string | null
          title?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          setting_key: string
          setting_value: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      audit_trail: {
        Row: {
          action_type: string
          additional_context: Json | null
          admin_user_id: string
          created_at: string
          id: string
          ip_address: unknown | null
          new_values: Json | null
          old_values: Json | null
          risk_assessment: string | null
          session_id: string | null
          target_id: string | null
          target_resource: string
          user_agent: string | null
        }
        Insert: {
          action_type: string
          additional_context?: Json | null
          admin_user_id: string
          created_at?: string
          id?: string
          ip_address?: unknown | null
          new_values?: Json | null
          old_values?: Json | null
          risk_assessment?: string | null
          session_id?: string | null
          target_id?: string | null
          target_resource: string
          user_agent?: string | null
        }
        Update: {
          action_type?: string
          additional_context?: Json | null
          admin_user_id?: string
          created_at?: string
          id?: string
          ip_address?: unknown | null
          new_values?: Json | null
          old_values?: Json | null
          risk_assessment?: string | null
          session_id?: string | null
          target_id?: string | null
          target_resource?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      backup_schedules: {
        Row: {
          backup_scope: string
          created_at: string
          created_by: string
          cron_expression: string
          description: string | null
          id: string
          is_active: boolean
          last_run_at: string | null
          name: string
          next_run_at: string | null
          retention_days: number
          updated_at: string
        }
        Insert: {
          backup_scope: string
          created_at?: string
          created_by: string
          cron_expression: string
          description?: string | null
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name: string
          next_run_at?: string | null
          retention_days?: number
          updated_at?: string
        }
        Update: {
          backup_scope?: string
          created_at?: string
          created_by?: string
          cron_expression?: string
          description?: string | null
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name?: string
          next_run_at?: string | null
          retention_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      campaign_recipients: {
        Row: {
          campaign_id: string
          clicked_at: string | null
          created_at: string
          delivered_at: string | null
          failure_reason: string | null
          id: string
          opened_at: string | null
          recipient_email: string | null
          recipient_phone: string | null
          sent_at: string | null
          status: string
          tracking_data: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          campaign_id: string
          clicked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          failure_reason?: string | null
          id?: string
          opened_at?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
          tracking_data?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          clicked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          failure_reason?: string | null
          id?: string
          opened_at?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          sent_at?: string | null
          status?: string
          tracking_data?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "notification_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          chat_room_id: string
          content: string
          created_at: string
          edited_at: string | null
          id: string
          is_edited: boolean
          message_type: string
          reply_to_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          chat_room_id: string
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_edited?: boolean
          message_type?: string
          reply_to_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          chat_room_id?: string
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_edited?: boolean
          message_type?: string
          reply_to_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_chat_messages_chat_room_id"
            columns: ["chat_room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_rooms: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_active: boolean
          max_participants: number | null
          name: string
          poll_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          is_active?: boolean
          max_participants?: number | null
          name: string
          poll_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean
          max_participants?: number | null
          name?: string
          poll_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_chat_rooms_poll_id"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          likes_count: number
          poll_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          likes_count?: number
          poll_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          likes_count?: number
          poll_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_comments_poll"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_comments_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_comments_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      content_reports: {
        Row: {
          comment_id: string | null
          created_at: string
          id: string
          moderator_id: string | null
          moderator_notes: string | null
          poll_id: string | null
          profile_id: string | null
          report_description: string | null
          report_reason: string
          reported_user_id: string | null
          reporter_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          comment_id?: string | null
          created_at?: string
          id?: string
          moderator_id?: string | null
          moderator_notes?: string | null
          poll_id?: string | null
          profile_id?: string | null
          report_description?: string | null
          report_reason: string
          reported_user_id?: string | null
          reporter_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string
          id?: string
          moderator_id?: string | null
          moderator_notes?: string | null
          poll_id?: string | null
          profile_id?: string | null
          report_description?: string | null
          report_reason?: string
          reported_user_id?: string | null
          reporter_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_content_reports_comment"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_content_reports_moderator"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_content_reports_moderator"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_content_reports_poll"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_content_reports_profile"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_content_reports_profile"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_content_reports_reported_user"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_content_reports_reported_user"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_content_reports_reporter"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_content_reports_reporter"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          last_message_at: string | null
          last_message_id: string | null
          updated_at: string
          user1_id: string
          user1_unread_count: number
          user2_id: string
          user2_unread_count: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          last_message_at?: string | null
          last_message_id?: string | null
          updated_at?: string
          user1_id: string
          user1_unread_count?: number
          user2_id: string
          user2_unread_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          last_message_at?: string | null
          last_message_id?: string | null
          updated_at?: string
          user1_id?: string
          user1_unread_count?: number
          user2_id?: string
          user2_unread_count?: number
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body_html: string
          body_text: string | null
          category: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
          subject: string
          template_variables: Json | null
          updated_at: string
        }
        Insert: {
          body_html: string
          body_text?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
          subject: string
          template_variables?: Json | null
          updated_at?: string
        }
        Update: {
          body_html?: string
          body_text?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
          subject?: string
          template_variables?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      guest_devices: {
        Row: {
          created_at: string
          daily_votes: number
          device_id: string
          id: string
          last_vote_date: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          daily_votes?: number
          device_id: string
          id?: string
          last_vote_date?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          daily_votes?: number
          device_id?: string
          id?: string
          last_vote_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          id: string
          poll_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          edited_at: string | null
          id: string
          image_url: string | null
          is_deleted: boolean
          is_edited: boolean
          is_read: boolean
          message_type: string
          original_content: string | null
          poll_id: string | null
          recipient_id: string
          sender_id: string
          updated_at: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          edited_at?: string | null
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_edited?: boolean
          is_read?: boolean
          message_type?: string
          original_content?: string | null
          poll_id?: string | null
          recipient_id: string
          sender_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_edited?: boolean
          is_read?: boolean
          message_type?: string
          original_content?: string | null
          poll_id?: string | null
          recipient_id?: string
          sender_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_campaigns: {
        Row: {
          campaign_type: string
          clicked_count: number | null
          completed_at: string | null
          created_at: string
          created_by: string
          delivered_count: number | null
          failed_count: number | null
          id: string
          message: string
          name: string
          opened_count: number | null
          scheduled_for: string | null
          sent_count: number | null
          started_at: string | null
          status: string
          subject: string | null
          target_audience: Json
          template_id: string | null
          total_recipients: number | null
          updated_at: string
        }
        Insert: {
          campaign_type: string
          clicked_count?: number | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          delivered_count?: number | null
          failed_count?: number | null
          id?: string
          message: string
          name: string
          opened_count?: number | null
          scheduled_for?: string | null
          sent_count?: number | null
          started_at?: string | null
          status?: string
          subject?: string | null
          target_audience?: Json
          template_id?: string | null
          total_recipients?: number | null
          updated_at?: string
        }
        Update: {
          campaign_type?: string
          clicked_count?: number | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          delivered_count?: number | null
          failed_count?: number | null
          id?: string
          message?: string
          name?: string
          opened_count?: number | null
          scheduled_for?: string | null
          sent_count?: number | null
          started_at?: string | null
          status?: string
          subject?: string | null
          target_audience?: Json
          template_id?: string | null
          total_recipients?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_campaigns_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string | null
          related_poll_id: string | null
          related_user_id: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          related_poll_id?: string | null
          related_user_id?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          related_poll_id?: string | null
          related_user_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_related_poll_id_fkey"
            columns: ["related_poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_related_user_id_fkey"
            columns: ["related_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notifications_related_user_id_fkey"
            columns: ["related_user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      performance_metrics: {
        Row: {
          created_at: string
          id: string
          measured_at: string
          metric_category: string
          metric_name: string
          metric_value: number
          tags: Json | null
          threshold_critical: number | null
          threshold_warning: number | null
          unit: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          measured_at?: string
          metric_category: string
          metric_name: string
          metric_value: number
          tags?: Json | null
          threshold_critical?: number | null
          threshold_warning?: number | null
          unit?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          measured_at?: string
          metric_category?: string
          metric_name?: string
          metric_value?: number
          tags?: Json | null
          threshold_critical?: number | null
          threshold_warning?: number | null
          unit?: string | null
        }
        Relationships: []
      }
      poll_analytics_events: {
        Row: {
          country_code: string | null
          created_at: string
          device_type: string | null
          event_data: Json | null
          event_type: string
          id: string
          ip_address: unknown | null
          poll_id: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          country_code?: string | null
          created_at?: string
          device_type?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          ip_address?: unknown | null
          poll_id: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          country_code?: string | null
          created_at?: string
          device_type?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          ip_address?: unknown | null
          poll_id?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      poll_options: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          order_index: number
          poll_id: string
          text: string
          votes_count: number
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          order_index?: number
          poll_id: string
          text: string
          votes_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          order_index?: number
          poll_id?: string
          text?: string
          votes_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          category: Database["public"]["Enums"]["poll_category"]
          comments_count: number
          created_at: string
          description: string | null
          expires_at: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_global: boolean
          is_sponsored: boolean
          likes_count: number
          shares_count: number
          title: string
          trending_score: number
          type: Database["public"]["Enums"]["poll_type"]
          updated_at: string
          user_id: string
          votes_count: number
        }
        Insert: {
          category?: Database["public"]["Enums"]["poll_category"]
          comments_count?: number
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_global?: boolean
          is_sponsored?: boolean
          likes_count?: number
          shares_count?: number
          title: string
          trending_score?: number
          type?: Database["public"]["Enums"]["poll_type"]
          updated_at?: string
          user_id: string
          votes_count?: number
        }
        Update: {
          category?: Database["public"]["Enums"]["poll_category"]
          comments_count?: number
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_global?: boolean
          is_sponsored?: boolean
          likes_count?: number
          shares_count?: number
          title?: string
          trending_score?: number
          type?: Database["public"]["Enums"]["poll_type"]
          updated_at?: string
          user_id?: string
          votes_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_polls_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_polls_user"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: string | null
          admin_notes: string | null
          avatar_url: string | null
          ban_expires_at: string | null
          ban_reason: string | null
          banned_at: string | null
          banned_by: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          followers_count: number
          following_count: number
          id: string
          is_admin: boolean
          is_banned: boolean | null
          is_verified: boolean
          last_login_at: string | null
          polls_count: number
          updated_at: string
          user_id: string
          username: string
          votes_count: number
        }
        Insert: {
          account_status?: string | null
          admin_notes?: string | null
          avatar_url?: string | null
          ban_expires_at?: string | null
          ban_reason?: string | null
          banned_at?: string | null
          banned_by?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          followers_count?: number
          following_count?: number
          id?: string
          is_admin?: boolean
          is_banned?: boolean | null
          is_verified?: boolean
          last_login_at?: string | null
          polls_count?: number
          updated_at?: string
          user_id: string
          username: string
          votes_count?: number
        }
        Update: {
          account_status?: string | null
          admin_notes?: string | null
          avatar_url?: string | null
          ban_expires_at?: string | null
          ban_reason?: string | null
          banned_at?: string | null
          banned_by?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          followers_count?: number
          following_count?: number
          id?: string
          is_admin?: boolean
          is_banned?: boolean | null
          is_verified?: boolean
          last_login_at?: string | null
          polls_count?: number
          updated_at?: string
          user_id?: string
          username?: string
          votes_count?: number
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string
          endpoint: string
          id: string
          is_active: boolean
          p256dh_key: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth_key: string
          created_at?: string
          endpoint: string
          id?: string
          is_active?: boolean
          p256dh_key: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth_key?: string
          created_at?: string
          endpoint?: string
          id?: string
          is_active?: boolean
          p256dh_key?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      rayo_ai_cache: {
        Row: {
          created_at: string | null
          expires_at: string
          hit_count: number | null
          id: string
          input_data: Json
          input_hash: string
          last_used_at: string | null
          output_data: Json
          request_type: string
          tokens_saved: number | null
        }
        Insert: {
          created_at?: string | null
          expires_at: string
          hit_count?: number | null
          id?: string
          input_data: Json
          input_hash: string
          last_used_at?: string | null
          output_data: Json
          request_type: string
          tokens_saved?: number | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string
          hit_count?: number | null
          id?: string
          input_data?: Json
          input_hash?: string
          last_used_at?: string | null
          output_data?: Json
          request_type?: string
          tokens_saved?: number | null
        }
        Relationships: []
      }
      rayo_ai_logs: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          input_data: Json | null
          output_data: Json | null
          processing_time_ms: number | null
          request_type: string
          success: boolean
          tokens_used: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          input_data?: Json | null
          output_data?: Json | null
          processing_time_ms?: number | null
          request_type: string
          success?: boolean
          tokens_used?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          input_data?: Json | null
          output_data?: Json | null
          processing_time_ms?: number | null
          request_type?: string
          success?: boolean
          tokens_used?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      real_time_alerts: {
        Row: {
          alert_type: string
          created_at: string
          expires_at: string | null
          id: string
          is_read: boolean | null
          is_resolved: boolean | null
          message: string
          metadata: Json | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          source_id: string | null
          source_table: string | null
          title: string
          updated_at: string
        }
        Insert: {
          alert_type: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_read?: boolean | null
          is_resolved?: boolean | null
          message: string
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity: string
          source_id?: string | null
          source_table?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_read?: boolean | null
          is_resolved?: boolean | null
          message?: string
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          source_id?: string | null
          source_table?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      security_audit_log: {
        Row: {
          action_type: string
          created_at: string | null
          error_message: string | null
          id: string
          ip_address: unknown | null
          metadata: Json | null
          resource_id: string | null
          resource_type: string
          success: boolean | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          ip_address?: unknown | null
          metadata?: Json | null
          resource_id?: string | null
          resource_type: string
          success?: boolean | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          ip_address?: unknown | null
          metadata?: Json | null
          resource_id?: string | null
          resource_type?: string
          success?: boolean | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      security_events: {
        Row: {
          created_at: string
          description: string
          event_type: string
          id: string
          ip_address: unknown | null
          is_resolved: boolean | null
          location_data: Json | null
          metadata: Json | null
          resolved_at: string | null
          resolved_by: string | null
          risk_score: number | null
          severity: string
          updated_at: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description: string
          event_type: string
          id?: string
          ip_address?: unknown | null
          is_resolved?: boolean | null
          location_data?: Json | null
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          risk_score?: number | null
          severity: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          event_type?: string
          id?: string
          ip_address?: unknown | null
          is_resolved?: boolean | null
          location_data?: Json | null
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          risk_score?: number | null
          severity?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          created_at: string
          currency: string | null
          description: string | null
          features: Json
          id: string
          is_active: boolean
          name: string
          price_monthly: number | null
          price_monthly_usd: number | null
          price_yearly: number | null
          price_yearly_usd: number | null
          stripe_price_id: string | null
          updated_at: string
          wompi_plan_id: string | null
        }
        Insert: {
          created_at?: string
          currency?: string | null
          description?: string | null
          features?: Json
          id?: string
          is_active?: boolean
          name: string
          price_monthly?: number | null
          price_monthly_usd?: number | null
          price_yearly?: number | null
          price_yearly_usd?: number | null
          stripe_price_id?: string | null
          updated_at?: string
          wompi_plan_id?: string | null
        }
        Update: {
          created_at?: string
          currency?: string | null
          description?: string | null
          features?: Json
          id?: string
          is_active?: boolean
          name?: string
          price_monthly?: number | null
          price_monthly_usd?: number | null
          price_yearly?: number | null
          price_yearly_usd?: number | null
          stripe_price_id?: string | null
          updated_at?: string
          wompi_plan_id?: string | null
        }
        Relationships: []
      }
      system_alerts: {
        Row: {
          alert_type: string
          created_at: string
          description: string | null
          id: string
          is_resolved: boolean
          metric_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          title: string
          updated_at: string
        }
        Insert: {
          alert_type: string
          created_at?: string
          description?: string | null
          id?: string
          is_resolved?: boolean
          metric_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity: string
          title: string
          updated_at?: string
        }
        Update: {
          alert_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_resolved?: boolean
          metric_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_alerts_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "system_metrics"
            referencedColumns: ["id"]
          },
        ]
      }
      system_backups: {
        Row: {
          backup_path: string | null
          backup_scope: string
          backup_type: string
          completed_at: string | null
          created_at: string
          error_message: string | null
          expires_at: string | null
          file_size_bytes: number | null
          id: string
          initiated_by: string | null
          metadata: Json | null
          records_count: number | null
          scheduled_for: string | null
          started_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          backup_path?: string | null
          backup_scope: string
          backup_type: string
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          expires_at?: string | null
          file_size_bytes?: number | null
          id?: string
          initiated_by?: string | null
          metadata?: Json | null
          records_count?: number | null
          scheduled_for?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          backup_path?: string | null
          backup_scope?: string
          backup_type?: string
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          expires_at?: string | null
          file_size_bytes?: number | null
          id?: string
          initiated_by?: string | null
          metadata?: Json | null
          records_count?: number | null
          scheduled_for?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      system_logs: {
        Row: {
          created_at: string
          details: Json | null
          id: string
          ip_address: unknown | null
          log_level: string
          message: string
          session_id: string | null
          source: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: unknown | null
          log_level: string
          message: string
          session_id?: string | null
          source: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: unknown | null
          log_level?: string
          message?: string
          session_id?: string | null
          source?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      system_metrics: {
        Row: {
          created_at: string
          id: string
          metric_name: string
          metric_type: string
          metric_value: number
          tags: Json | null
          threshold_critical: number | null
          threshold_warning: number | null
          unit: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          metric_name: string
          metric_type: string
          metric_value: number
          tags?: Json | null
          threshold_critical?: number | null
          threshold_warning?: number | null
          unit?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          metric_name?: string
          metric_type?: string
          metric_value?: number
          tags?: Json | null
          threshold_critical?: number | null
          threshold_warning?: number | null
          unit?: string | null
        }
        Relationships: []
      }
      typing_indicators: {
        Row: {
          conversation_id: string
          created_at: string
          expires_at: string
          id: string
          is_typing: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          expires_at?: string
          id?: string
          is_typing?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          is_typing?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      us_states: {
        Row: {
          centroid: Json
          created_at: string | null
          fips: string | null
          geometry: Json
          name: string
          state_abbr: string
        }
        Insert: {
          centroid: Json
          created_at?: string | null
          fips?: string | null
          geometry: Json
          name: string
          state_abbr: string
        }
        Update: {
          centroid?: Json
          created_at?: string | null
          fips?: string | null
          geometry?: Json
          name?: string
          state_abbr?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achieved_at: string
          achievement_type: string
          created_at: string
          description: string | null
          id: string
          points_awarded: number | null
          title: string
          user_id: string
        }
        Insert: {
          achieved_at?: string
          achievement_type: string
          created_at?: string
          description?: string | null
          id?: string
          points_awarded?: number | null
          title: string
          user_id: string
        }
        Update: {
          achieved_at?: string
          achievement_type?: string
          created_at?: string
          description?: string | null
          id?: string
          points_awarded?: number | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      user_ban_history: {
        Row: {
          ban_duration: string
          ban_end_date: string | null
          ban_reason: string
          ban_start_date: string
          banned_by: string
          created_at: string
          id: string
          is_active: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          ban_duration: string
          ban_end_date?: string | null
          ban_reason: string
          ban_start_date?: string
          banned_by: string
          created_at?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          ban_duration?: string
          ban_end_date?: string | null
          ban_reason?: string
          ban_start_date?: string
          banned_by?: string
          created_at?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_points: {
        Row: {
          created_at: string
          daily_points: number
          id: string
          last_daily_reset: string | null
          level_number: number
          points_to_next_level: number
          total_points: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          daily_points?: number
          id?: string
          last_daily_reset?: string | null
          level_number?: number
          points_to_next_level?: number
          total_points?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          daily_points?: number
          id?: string
          last_daily_reset?: string | null
          level_number?: number
          points_to_next_level?: number
          total_points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_presence: {
        Row: {
          id: string
          last_seen_at: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          last_seen_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          last_seen_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          amount_usd: number | null
          billing_cycle: string | null
          created_at: string
          expires_at: string | null
          id: string
          next_billing_date: string | null
          payment_method_id: string | null
          payment_provider: string | null
          plan_id: string
          starts_at: string
          status: string
          updated_at: string
          user_id: string
          wompi_subscription_id: string | null
        }
        Insert: {
          amount_usd?: number | null
          billing_cycle?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          next_billing_date?: string | null
          payment_method_id?: string | null
          payment_provider?: string | null
          plan_id: string
          starts_at?: string
          status?: string
          updated_at?: string
          user_id: string
          wompi_subscription_id?: string | null
        }
        Update: {
          amount_usd?: number | null
          billing_cycle?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          next_billing_date?: string | null
          payment_method_id?: string | null
          payment_provider?: string | null
          plan_id?: string
          starts_at?: string
          status?: string
          updated_at?: string
          user_id?: string
          wompi_subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      votes: {
        Row: {
          city: string | null
          country: string | null
          country_code: string | null
          created_at: string
          device_id: string | null
          id: string
          ip_address: unknown | null
          latitude: number | null
          longitude: number | null
          option_id: string
          poll_id: string
          state_code: string | null
          user_id: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          device_id?: string | null
          id?: string
          ip_address?: unknown | null
          latitude?: number | null
          longitude?: number | null
          option_id: string
          poll_id: string
          state_code?: string | null
          user_id?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          device_id?: string | null
          id?: string
          ip_address?: unknown | null
          latitude?: number | null
          longitude?: number | null
          option_id?: string
          poll_id?: string
          state_code?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_configs: {
        Row: {
          created_at: string
          created_by: string
          events: string[]
          headers: Json | null
          id: string
          is_active: boolean
          last_triggered_at: string | null
          name: string
          retry_count: number | null
          secret_key: string | null
          timeout_seconds: number | null
          updated_at: string
          url: string
        }
        Insert: {
          created_at?: string
          created_by: string
          events?: string[]
          headers?: Json | null
          id?: string
          is_active?: boolean
          last_triggered_at?: string | null
          name: string
          retry_count?: number | null
          secret_key?: string | null
          timeout_seconds?: number | null
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string
          events?: string[]
          headers?: Json | null
          id?: string
          is_active?: boolean
          last_triggered_at?: string | null
          name?: string
          retry_count?: number | null
          secret_key?: string | null
          timeout_seconds?: number | null
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      world_countries: {
        Row: {
          centroid: Json
          created_at: string | null
          geometry: Json
          iso_a2: string
          name: string
        }
        Insert: {
          centroid: Json
          created_at?: string | null
          geometry: Json
          iso_a2: string
          name: string
        }
        Update: {
          centroid?: Json
          created_at?: string | null
          geometry?: Json
          iso_a2?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          display_name: string | null
          followers_count: number | null
          following_count: number | null
          is_verified: boolean | null
          last_login_at: string | null
          polls_count: number | null
          user_id: string | null
          username: string | null
          votes_count: number | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          display_name?: string | null
          followers_count?: number | null
          following_count?: number | null
          is_verified?: boolean | null
          last_login_at?: string | null
          polls_count?: number | null
          user_id?: string | null
          username?: string | null
          votes_count?: number | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          display_name?: string | null
          followers_count?: number | null
          following_count?: number | null
          is_verified?: boolean | null
          last_login_at?: string | null
          polls_count?: number | null
          user_id?: string | null
          username?: string | null
          votes_count?: number | null
        }
        Relationships: []
      }
      user_subscription_view: {
        Row: {
          billing_cycle: string | null
          created_at: string | null
          expires_at: string | null
          id: string | null
          next_billing_date: string | null
          plan_id: string | null
          starts_at: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          billing_cycle?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string | null
          next_billing_date?: string | null
          plan_id?: string | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          billing_cycle?: string | null
          created_at?: string | null
          expires_at?: string | null
          id?: string | null
          next_billing_date?: string | null
          plan_id?: string | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      v_poll_results_by_country: {
        Row: {
          country_code: string | null
          option_id: string | null
          option_text: string | null
          poll_id: string | null
          votes: number | null
        }
        Relationships: [
          {
            foreignKeyName: "votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      v_poll_winner_by_country: {
        Row: {
          country_code: string | null
          poll_id: string | null
          total_votes: number | null
          winner_option_id: string | null
          winner_option_text: string | null
          winner_pct: number | null
          winner_votes: number | null
        }
        Relationships: [
          {
            foreignKeyName: "votes_option_id_fkey"
            columns: ["winner_option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      v_poll_winner_by_us_state: {
        Row: {
          poll_id: string | null
          state_code: string | null
          total_votes: number | null
          winner_option_id: string | null
          winner_option_text: string | null
          winner_pct: number | null
          winner_votes: number | null
        }
        Relationships: [
          {
            foreignKeyName: "votes_option_id_fkey"
            columns: ["winner_option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      v_votes_aggregated: {
        Row: {
          city_aggregated: string | null
          country: string | null
          country_code: string | null
          option_id: string | null
          poll_id: string | null
          state_code: string | null
          vote_date: string | null
          votes_by_country: number | null
        }
        Relationships: [
          {
            foreignKeyName: "votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      vote_statistics: {
        Row: {
          country_code: string | null
          first_vote_at: string | null
          last_vote_at: string | null
          option_id: string | null
          poll_id: string | null
          state_code: string | null
          vote_count: number | null
        }
        Relationships: [
          {
            foreignKeyName: "votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      advanced_search_polls: {
        Args: {
          category_filter?: Database["public"]["Enums"]["poll_category"]
          date_from?: string
          date_to?: string
          limit_count?: number
          offset_param?: number
          poll_type_filter?: Database["public"]["Enums"]["poll_type"]
          search_query?: string
          sort_by?: string
        }
        Returns: {
          category: Database["public"]["Enums"]["poll_category"]
          comments_count: number
          created_at: string
          description: string
          expires_at: string
          id: string
          image_url: string
          is_active: boolean
          is_global: boolean
          is_sponsored: boolean
          likes_count: number
          shares_count: number
          title: string
          trending_score: number
          type: Database["public"]["Enums"]["poll_type"]
          updated_at: string
          user_id: string
          votes_count: number
        }[]
      }
      assign_user_role: {
        Args: {
          new_role: Database["public"]["Enums"]["user_role"]
          target_user_id: string
        }
        Returns: undefined
      }
      audit_poll_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          actual_comments: number
          difference: number
          expected_comments: number
          poll_id: string
          poll_title: string
        }[]
      }
      award_points_and_achievements: {
        Args: {
          action_type: string
          points_to_award?: number
          target_user_id: string
        }
        Returns: undefined
      }
      ban_user: {
        Args: {
          ban_duration?: string
          ban_reason?: string
          target_user_id: string
        }
        Returns: undefined
      }
      check_and_award_badges: {
        Args: { target_user_id: string }
        Returns: undefined
      }
      check_guest_daily_votes: {
        Args: { guest_device_id: string }
        Returns: Json
      }
      check_guest_vote_limit: {
        Args: { guest_device_id: string }
        Returns: Json
      }
      check_vote_rate_limit: {
        Args: {
          p_device_id?: string
          p_ip_address?: unknown
          p_user_id?: string
        }
        Returns: Json
      }
      cleanup_email_verification_inconsistencies: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_expired_typing_indicators: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_admin_notification: {
        Args: {
          p_admin_user_id?: string
          p_expires_at?: string
          p_message?: string
          p_metadata?: Json
          p_notification_type?: string
          p_priority?: string
          p_title?: string
        }
        Returns: string
      }
      create_notification: {
        Args: {
          from_user_id?: string
          notification_message?: string
          notification_title: string
          notification_type: Database["public"]["Enums"]["notification_type"]
          poll_id?: string
          target_user_id: string
        }
        Returns: string
      }
      enhanced_guest_vote_check: {
        Args: {
          fingerprint_data?: Json
          guest_device_id: string
          ip_addr?: string
          user_agent_info?: string
        }
        Returns: Json
      }
      export_compliance_data: {
        Args: {
          p_date_from?: string
          p_date_to?: string
          p_export_type: string
        }
        Returns: Json
      }
      fn_poll_choropleth_geojson: {
        Args: { p_poll_id: string }
        Returns: Json
      }
      fn_poll_region_details: {
        Args: {
          p_is_us_state?: boolean
          p_poll_id: string
          p_region_code: string
        }
        Returns: Json
      }
      get_active_global_poll_with_countdown: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          ends_at: string
          id: string
          image_url: string
          options: Json
          starts_at: string
          time_left_seconds: number
          title: string
          vote_count: number
        }[]
      }
      get_admin_notification_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_backup_statistics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_campaign_statistics: {
        Args: { campaign_uuid: string }
        Returns: Json
      }
      get_current_global_poll: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          ends_at: string
          id: string
          image_url: string
          options: Json
          starts_at: string
          title: string
          vote_count: number
        }[]
      }
      get_or_create_conversation: {
        Args: { recipient_id: string }
        Returns: string
      }
      get_poll_statistics: {
        Args: { poll_uuid: string }
        Returns: {
          guest_votes: number
          registered_votes: number
          total_votes: number
          unique_voters: number
          vote_distribution: Json
        }[]
      }
      get_system_health: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_system_health_admin: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_system_health_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_system_performance_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_trending_polls: {
        Args: {
          limit_count?: number
          offset_param?: number
          threshold_score?: number
        }
        Returns: {
          category: Database["public"]["Enums"]["poll_category"]
          comments_count: number
          created_at: string
          description: string
          expires_at: string
          id: string
          image_url: string
          is_active: boolean
          is_global: boolean
          is_sponsored: boolean
          likes_count: number
          shares_count: number
          title: string
          trending_score: number
          type: Database["public"]["Enums"]["poll_type"]
          updated_at: string
          user_id: string
          votes_count: number
        }[]
      }
      get_trending_polls_with_decay: {
        Args: { limit_count?: number; offset_param?: number }
        Returns: {
          category: Database["public"]["Enums"]["poll_category"]
          comments_count: number
          created_at: string
          description: string
          expires_at: string
          id: string
          image_url: string
          is_active: boolean
          is_global: boolean
          is_sponsored: boolean
          likes_count: number
          shares_count: number
          title: string
          trending_score: number
          type: Database["public"]["Enums"]["poll_type"]
          updated_at: string
          user_id: string
          votes_count: number
        }[]
      }
      get_user_roles: {
        Args: { target_user_id: string }
        Returns: {
          assigned_at: string
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      get_user_sponsored_poll_vote: {
        Args: { sponsored_poll_uuid: string; target_user_id?: string }
        Returns: string
      }
      get_user_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_user_subscription_status: {
        Args: { target_user_id?: string }
        Returns: Json
      }
      get_user_vote_on_poll: {
        Args: { poll_uuid: string; target_user_id?: string }
        Returns: string
      }
      has_device_voted_on_poll: {
        Args: { guest_device_id: string; poll_uuid: string }
        Returns: boolean
      }
      has_guest_voted_on_poll: {
        Args: { guest_device_id: string; poll_uuid: string }
        Returns: boolean
      }
      has_user_voted_on_poll: {
        Args: { poll_uuid: string; target_user_id?: string }
        Returns: boolean
      }
      increment_shares_count: {
        Args: { poll_id: string }
        Returns: undefined
      }
      increment_template_usage: {
        Args: { template_id: string }
        Returns: undefined
      }
      initiate_backup: {
        Args: {
          p_backup_scope: string
          p_backup_type: string
          p_scheduled_for?: string
        }
        Returns: string
      }
      insert_test_votes_for_choropleth: {
        Args: { p_poll_id: string; p_votes_per_region?: number }
        Returns: Json
      }
      is_user_admin: {
        Args: { user_uuid?: string }
        Returns: boolean
      }
      is_user_banned: {
        Args: { check_user_id: string }
        Returns: boolean
      }
      launch_campaign: {
        Args: { campaign_uuid: string }
        Returns: Json
      }
      log_admin_action: {
        Args: {
          p_action_type: string
          p_details?: Json
          p_resource: string
          p_target_id?: string
        }
        Returns: undefined
      }
      log_audit_action: {
        Args: {
          p_action_type: string
          p_additional_context?: Json
          p_admin_user_id: string
          p_new_values?: Json
          p_old_values?: Json
          p_target_id?: string
          p_target_resource: string
        }
        Returns: string
      }
      log_system_event: {
        Args: {
          p_details?: Json
          p_ip_address?: unknown
          p_log_level: string
          p_message: string
          p_session_id?: string
          p_source: string
          p_user_agent?: string
          p_user_id?: string
        }
        Returns: string
      }
      mark_admin_notification_read: {
        Args: { p_notification_id: string }
        Returns: boolean
      }
      mark_all_admin_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_conversation_as_read: {
        Args: { conversation_id: string }
        Returns: undefined
      }
      monitor_security_events: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      promote_user_to_admin: {
        Args: { target_user_id: string }
        Returns: undefined
      }
      promote_user_to_admin_by_admin: {
        Args: { target_user_id: string }
        Returns: undefined
      }
      recalculate_poll_counts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      record_guest_vote: {
        Args:
          | {
              country_code_param?: string
              device_id_param: string
              ip_address_param?: unknown
              option_id_param: string
              poll_id_param: string
            }
          | {
              guest_device_id: string
              selected_option_id: string
              target_poll_id: string
            }
        Returns: Json
      }
      record_guest_vote_on_global_poll: {
        Args: {
          guest_device_id: string
          ip_addr?: string
          selected_option_id: string
          target_poll_id: string
          user_agent_info?: string
        }
        Returns: Json
      }
      record_poll_analytics: {
        Args: {
          p_dimensions?: Json
          p_metric_type: string
          p_metric_value: number
          p_poll_id: string
        }
        Returns: string
      }
      record_production_metric: {
        Args: {
          p_metadata?: Json
          p_metric_type: string
          p_metric_value: number
        }
        Returns: string
      }
      record_security_event: {
        Args: {
          p_description: string
          p_event_type: string
          p_metadata?: Json
          p_risk_score?: number
          p_severity: string
          p_user_id?: string
        }
        Returns: string
      }
      record_system_metric: {
        Args: {
          p_metric_name: string
          p_metric_type: string
          p_metric_value: number
          p_tags?: Json
          p_threshold_critical?: number
          p_threshold_warning?: number
          p_unit?: string
        }
        Returns: string
      }
      refresh_vote_statistics: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      run_security_scan: {
        Args: { target_user_id?: string }
        Returns: Json
      }
      secure_guest_vote: {
        Args: {
          guest_device_id: string
          ip_addr?: string
          selected_option_id: string
          target_poll_id: string
          user_agent_info?: string
        }
        Returns: Json
      }
      send_message: {
        Args: {
          image_ref_url?: string
          message_content: string
          msg_type?: string
          poll_ref_id?: string
          recipient_id: string
        }
        Returns: string
      }
      send_push_notification: {
        Args: {
          notification_body: string
          notification_data?: Json
          notification_title: string
          target_user_id: string
        }
        Returns: string
      }
      sync_pro_verification: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      unban_user: {
        Args: { target_user_id: string }
        Returns: undefined
      }
      update_recipient_status: {
        Args: {
          p_campaign_id: string
          p_status: string
          p_tracking_data?: Json
          p_user_id: string
        }
        Returns: undefined
      }
      update_user_presence: {
        Args: { new_status?: string; target_user_id: string }
        Returns: undefined
      }
      validate_mfa_token: {
        Args: {
          token_param: string
          token_type?: string
          user_id_param: string
        }
        Returns: boolean
      }
      verify_user: {
        Args: { target_user_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      badge_type: "bronze" | "silver" | "gold" | "platinum"
      notification_type:
        | "vote"
        | "comment"
        | "like"
        | "badge"
        | "security"
        | "message"
      poll_category:
        | "general"
        | "entertainment"
        | "sports"
        | "tech"
        | "lifestyle"
        | "politics"
        | "brands"
      poll_type: "poll" | "versus"
      user_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      badge_type: ["bronze", "silver", "gold", "platinum"],
      notification_type: [
        "vote",
        "comment",
        "like",
        "badge",
        "security",
        "message",
      ],
      poll_category: [
        "general",
        "entertainment",
        "sports",
        "tech",
        "lifestyle",
        "politics",
        "brands",
      ],
      poll_type: ["poll", "versus"],
      user_role: ["admin", "moderator", "user"],
    },
  },
} as const
