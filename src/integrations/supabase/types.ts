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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          created_at: string
          id: string
          key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      article_ratings: {
        Row: {
          article_id: string
          created_at: string
          entry_title: string
          rater_hash: string | null
          rating: number
          user_id: string | null
          voter: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          entry_title: string
          rater_hash?: string | null
          rating: number
          user_id?: string | null
          voter: string
        }
        Update: {
          article_id?: string
          created_at?: string
          entry_title?: string
          rater_hash?: string | null
          rating?: number
          user_id?: string | null
          voter?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_ratings_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          author_id: string | null
          byline: string
          category: string
          created_at: string
          dek: string
          entries: NonNullable<Json>
          genres: string[]
          id: string
          image_url: string
          published: boolean
          published_at: string | null
          reviews: NonNullable<Json>
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          byline?: string
          category?: string
          created_at?: string
          dek?: string
          entries?: NonNullable<Json>
          genres?: string[]
          id?: string
          image_url?: string
          published?: boolean
          published_at?: string | null
          reviews?: NonNullable<Json>
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          byline?: string
          category?: string
          created_at?: string
          dek?: string
          entries?: NonNullable<Json>
          genres?: string[]
          id?: string
          image_url?: string
          published?: boolean
          published_at?: string | null
          reviews?: NonNullable<Json>
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      classic_games_import_stage: {
        Row: {
          genre: string
          genres: string[]
          key: string
          platforms: string[]
          summary: string
          title: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          genre: string
          genres: string[]
          key: string
          platforms: string[]
          summary: string
          title: string
          year?: number | null
        }
        Update: {
          genre?: string
          genres?: string[]
          key?: string
          platforms?: string[]
          summary?: string
          title?: string
          year?: number | null
        }
        Relationships: []
      }
      comment_reports: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          reason: string
          resolved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          reason: string
          resolved?: boolean
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          reason?: string
          resolved?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      comments: {
        Row: {
          body: string
          created_at: string
          hidden: boolean
          id: string
          list_id: string | null
          log_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          hidden?: boolean
          id?: string
          list_id?: string | null
          log_id?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          hidden?: boolean
          id?: string
          list_id?: string | null
          log_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "community_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: false
            referencedRelation: "game_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      community_lists: {
        Row: {
          description: string
          game_ids: string[]
          id: string
          is_public: boolean
          show_steam_achievements: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          game_ids?: string[]
          id?: string
          is_public?: boolean
          show_steam_achievements?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          description?: string
          game_ids?: string[]
          id?: string
          is_public?: boolean
          show_steam_achievements?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_lists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      community_members: {
        Row: {
          avatar_path: string | null
          bio: string
          created_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          bio?: string
          created_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_path?: string | null
          bio?: string
          created_at?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_reports: {
        Row: {
          created_at: string
          id: string
          log_id: string
          reason: string
          resolved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          log_id: string
          reason: string
          resolved?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          log_id?: string
          reason?: string
          resolved?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reports_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: false
            referencedRelation: "game_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          reply_email: string
          status: string
          subject: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          reply_email?: string
          status?: string
          subject: string
          username?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          reply_email?: string
          status?: string
          subject?: string
          username?: string
        }
        Relationships: []
      }
      directory_requests: {
        Row: {
          created_at: string
          game_id: string | null
          id: string
          requested_by: string
          resolved_at: string | null
          resolver_name: string
          status: string
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id?: string | null
          id?: string
          requested_by?: string
          resolved_at?: string | null
          resolver_name?: string
          status?: string
          title: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          game_id?: string | null
          id?: string
          requested_by?: string
          resolved_at?: string | null
          resolver_name?: string
          status?: string
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "directory_requests_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "directory_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorite_games: {
        Row: {
          created_at: string
          game_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_games_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_games_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorite_lists: {
        Row: {
          article_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          article_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_lists_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_lists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          requester_id: string
          responded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          requester_id: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          requester_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey"
            columns: ["addressee_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      game_art_import: {
        Row: {
          id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          id: string
          url: string
        }
        Update: {
          id?: string
          url?: string
        }
        Relationships: []
      }
      game_genres_import_stage: {
        Row: {
          genres: string[]
          steam_app_id: number
        }
        ComputedFields: never
        Insert: {
          genres: string[]
          steam_app_id: number
        }
        Update: {
          genres?: string[]
          steam_app_id?: number
        }
        Relationships: []
      }
      game_logs: {
        Row: {
          game_id: string
          hidden: boolean
          id: string
          is_public: boolean
          played_on: string | null
          rating: number | null
          review: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          game_id: string
          hidden?: boolean
          id?: string
          is_public?: boolean
          played_on?: string | null
          rating?: number | null
          review?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          game_id?: string
          hidden?: boolean
          id?: string
          is_public?: boolean
          played_on?: string | null
          rating?: number | null
          review?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_logs_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      game_suggestions: {
        Row: {
          article_id: string
          created_at: string
          device: string
          game_id: string | null
          id: string
          notice_seen_at: string | null
          platforms: string
          reason: string
          requester_hash: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_name: string
          status: string
          store_url: string
          suggested_by: string
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          device: string
          game_id?: string | null
          id?: string
          notice_seen_at?: string | null
          platforms?: string
          reason?: string
          requester_hash?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_name?: string
          status?: string
          store_url?: string
          suggested_by?: string
          title: string
          user_id?: string | null
        }
        Update: {
          article_id?: string
          created_at?: string
          device?: string
          game_id?: string | null
          id?: string
          notice_seen_at?: string | null
          platforms?: string
          reason?: string
          requester_hash?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_name?: string
          status?: string
          store_url?: string
          suggested_by?: string
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_suggestions_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_suggestions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_suggestions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          active: boolean
          art_checked_at: string | null
          cover_focus: number | null
          cover_url: string | null
          cover_zoom: number | null
          directory_approved_at: string | null
          genre: string
          genres: string[]
          genres_checked_at: string | null
          genres_source: string | null
          id: string
          image_url: string | null
          platforms: string[]
          play_checked_at: string | null
          play_tags: string[] | null
          release_year: number | null
          slug: string
          source: string | null
          steam_app_id: number | null
          store_url: string | null
          summary: string
          title: string
          trending_pin: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          art_checked_at?: string | null
          cover_focus?: number | null
          cover_url?: string | null
          cover_zoom?: number | null
          directory_approved_at?: string | null
          genre?: string
          genres?: string[]
          genres_checked_at?: string | null
          genres_source?: string | null
          id?: string
          image_url?: string | null
          platforms?: string[]
          play_checked_at?: string | null
          play_tags?: string[] | null
          release_year?: number | null
          slug: string
          source?: string | null
          steam_app_id?: number | null
          store_url?: string | null
          summary?: string
          title: string
          trending_pin?: number | null
        }
        Update: {
          active?: boolean
          art_checked_at?: string | null
          cover_focus?: number | null
          cover_url?: string | null
          cover_zoom?: number | null
          directory_approved_at?: string | null
          genre?: string
          genres?: string[]
          genres_checked_at?: string | null
          genres_source?: string | null
          id?: string
          image_url?: string | null
          platforms?: string[]
          play_checked_at?: string | null
          play_tags?: string[] | null
          release_year?: number | null
          slug?: string
          source?: string | null
          steam_app_id?: number | null
          store_url?: string | null
          summary?: string
          title?: string
          trending_pin?: number | null
        }
        Relationships: []
      }
      image_checks: {
        Row: {
          checked_at: string | null
          failing_since: string | null
          failures: number
          flagged: boolean
          http_status: number | null
          result: string
          seen_at: string
          url: string
          uses: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          failing_since?: string | null
          failures?: number
          flagged?: boolean
          http_status?: number | null
          result?: string
          seen_at?: string
          url: string
          uses?: NonNullable<Json>
        }
        Update: {
          checked_at?: string | null
          failing_since?: string | null
          failures?: number
          flagged?: boolean
          http_status?: number | null
          result?: string
          seen_at?: string
          url?: string
          uses?: NonNullable<Json>
        }
        Relationships: []
      }
      list_ratings: {
        Row: {
          article_id: string
          created_at: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          rating: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          article_id?: string
          created_at?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_ratings_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_blocks: {
        Row: {
          blocked_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          user_id: string
        }
        Update: {
          blocked_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "member_blocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      member_follows: {
        Row: {
          followed_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          followed_id: string
          user_id: string
        }
        Update: {
          followed_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_follows_followed_id_fkey"
            columns: ["followed_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "member_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "community_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      platforms: {
        Row: {
          aliases: string[]
          family: string
          family_position: number
          name: string
          position: number
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          family: string
          family_position: number
          name: string
          position: number
        }
        Update: {
          aliases?: string[]
          family?: string
          family_position?: number
          name?: string
          position?: number
        }
        Relationships: []
      }
      privacy_requests: {
        Row: {
          created_at: string
          device: string | null
          erased_at: string | null
          id: string
          kind: string
          message: string
          reply_to: string
          requester_hash: string | null
          resolved_at: string | null
          resolved_by: string | null
          resolver_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device?: string | null
          erased_at?: string | null
          id?: string
          kind: string
          message: string
          reply_to?: string
          requester_hash?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolver_name?: string
          status?: string
        }
        Update: {
          created_at?: string
          device?: string | null
          erased_at?: string | null
          id?: string
          kind?: string
          message?: string
          reply_to?: string
          requester_hash?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolver_name?: string
          status?: string
        }
        Relationships: []
      }
      profile_settings: {
        Row: {
          dashboard_accent: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dashboard_accent?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          dashboard_accent?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string
          created_at: string
          dashboard_accent: string
          display_name: string
          id: string
          role_title: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          created_at?: string
          dashboard_accent?: string
          display_name?: string
          id: string
          role_title?: string
        }
        Update: {
          bio?: string
          created_at?: string
          dashboard_accent?: string
          display_name?: string
          id?: string
          role_title?: string
        }
        Relationships: []
      }
      santa_runs: {
        Row: {
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          started_at?: string
          user_id: string
        }
        Update: {
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "santa_runs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      steam_achievements: {
        Row: {
          api_name: string
          app_id: number
          description: string
          game_title: string
          title: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          api_name: string
          app_id: number
          description?: string
          game_title?: string
          title: string
          unlocked_at: string
          user_id: string
        }
        Update: {
          api_name?: string
          app_id?: number
          description?: string
          game_title?: string
          title?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "steam_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "steam_links"
            referencedColumns: ["user_id"]
          },
        ]
      }
      steam_games: {
        Row: {
          app_id: number
          owned: boolean
          playtime_minutes: number
          user_id: string
          wishlisted: boolean
        }
        ComputedFields: never
        Insert: {
          app_id: number
          owned?: boolean
          playtime_minutes?: number
          user_id: string
          wishlisted?: boolean
        }
        Update: {
          app_id?: number
          owned?: boolean
          playtime_minutes?: number
          user_id?: string
          wishlisted?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "steam_games_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "steam_links"
            referencedColumns: ["user_id"]
          },
        ]
      }
      steam_links: {
        Row: {
          achievement_apps: number[]
          achievements_mode: string
          achievements_public: boolean
          achievements_status: string
          achievements_synced_at: string | null
          avatar_url: string | null
          library_status: string
          linked_at: string
          owned_total: number
          persona_name: string
          show_on_profile: boolean
          steam_id: string
          synced_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_apps?: number[]
          achievements_mode?: string
          achievements_public?: boolean
          achievements_status?: string
          achievements_synced_at?: string | null
          avatar_url?: string | null
          library_status?: string
          linked_at?: string
          owned_total?: number
          persona_name?: string
          show_on_profile?: boolean
          steam_id: string
          synced_at?: string | null
          user_id: string
        }
        Update: {
          achievement_apps?: number[]
          achievements_mode?: string
          achievements_public?: boolean
          achievements_status?: string
          achievements_synced_at?: string | null
          avatar_url?: string | null
          library_status?: string
          linked_at?: string
          owned_total?: number
          persona_name?: string
          show_on_profile?: boolean
          steam_id?: string
          synced_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "steam_links_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      steam_play_import: {
        Row: {
          play_tags: string[]
          steam_app_id: number
        }
        ComputedFields: never
        Insert: {
          play_tags: string[]
          steam_app_id: number
        }
        Update: {
          play_tags?: string[]
          steam_app_id?: number
        }
        Relationships: []
      }
      team_activity: {
        Row: {
          action: string
          actor_id: string | null
          actor_name: string
          created_at: string
          details: string
          id: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_name?: string
          created_at?: string
          details?: string
          id?: string
          subject?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_name?: string
          created_at?: string
          details?: string
          id?: string
          subject?: string
        }
        Relationships: []
      }
      team_invite_links: {
        Row: {
          can_publish: boolean
          created_at: string
          created_by: string
          expires_at: string
          token: string
        }
        ComputedFields: never
        Insert: {
          can_publish?: boolean
          created_at?: string
          created_by: string
          expires_at?: string
          token?: string
        }
        Update: {
          can_publish?: boolean
          created_at?: string
          created_by?: string
          expires_at?: string
          token?: string
        }
        Relationships: []
      }
      team_invites: {
        Row: {
          can_manage_team: boolean
          can_publish: boolean
          created_at: string
          email: string
          invited_by: string | null
        }
        ComputedFields: never
        Insert: {
          can_manage_team?: boolean
          can_publish?: boolean
          created_at?: string
          email: string
          invited_by?: string | null
        }
        Update: {
          can_manage_team?: boolean
          can_publish?: boolean
          created_at?: string
          email?: string
          invited_by?: string | null
        }
        Relationships: []
      }
      twitch_links: {
        Row: {
          display_name: string
          linked_at: string
          login: string
          show_on_profile: boolean
          twitch_user_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          display_name?: string
          linked_at?: string
          login: string
          show_on_profile?: boolean
          twitch_user_id: string
          user_id: string
        }
        Update: {
          display_name?: string
          linked_at?: string
          login?: string
          show_on_profile?: boolean
          twitch_user_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "twitch_links_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_team_invite_link: { Args: { _token: string }; Returns: string }
      add_directory_game: { Args: { _game: Json; _lists: Json }; Returns: Json }
      add_team_member: {
        Args: {
          _can_manage_team: boolean
          _can_publish: boolean
          _email: string
        }
        Returns: string
      }
      approve_directory_game: { Args: { _game: string }; Returns: Json }
      article_scores: {
        Args: { _article: string }
        Returns: {
          average: number
          entry_title: string
          votes: number
        }[]
      }
      award_profile_achievements: {
        Args: { actor: string }
        Returns: undefined
      }
      community_favorites: {
        Args: { _limit?: number }
        Returns: {
          active: boolean
          average: number
          cover_url: string
          genre: string
          genres: string[]
          id: string
          image_url: string
          ratings: number
          release_year: number
          slug: string
          steam_app_id: number
          store_url: string
          summary: string
          title: string
        }[]
      }
      create_team_invite_link: {
        Args: { _can_publish: boolean }
        Returns: string
      }
      directory_list_candidates: {
        Args: { _game: Json; _search?: string }
        Returns: {
          already_added: boolean
          category: string
          id: string
          published: boolean
          score: number
          slug: string
          title: string
          updated_at: string
        }[]
      }
      dismiss_directory_request: { Args: { _id: string }; Returns: undefined }
      dismiss_suggestion_notice: { Args: { _id: string }; Returns: undefined }
      friend_stream: {
        Args: { _limit?: number }
        Returns: {
          at: string
          body: string
          comment_count: number
          game_ids: string[]
          kind: string
          rating: number
          ref_id: string
          slug: string
          title: string
          user_id: string
          username: string
        }[]
      }
      game_community_rating: {
        Args: { _game: string }
        Returns: {
          average: number
          ratings: number
        }[]
      }
      game_genres: {
        Args: Record<PropertyKey, never>
        Returns: {
          genre: string
        }[]
      }
      game_lists: {
        Args: { _game: string }
        Returns: {
          category: string
          dek: string
          slug: string
          title: string
        }[]
      }
      game_platforms: {
        Args: Record<PropertyKey, never>
        Returns: {
          family: string
          family_position: number
          games: number
          platform: string
          platform_position: number
        }[]
      }
      games_browse: {
        Args: { _genres?: string[]; _match_all?: boolean }
        Returns: {
          active: boolean
          cover_url: string
          genre: string
          id: string
          image_url: string
          list_count: number
          reader_score: number
          reader_votes: number
          release_year: number
          slug: string
          steam_app_id: number
          store_url: string
          summary: string
          title: string
        }[]
      }
      games_by_genres: {
        Args: { _genres: string[]; _match_all?: boolean }
        Returns: {
          active: boolean
          art_checked_at: string | null
          cover_focus: number | null
          cover_url: string | null
          cover_zoom: number | null
          directory_approved_at: string | null
          genre: string
          genres: string[]
          genres_checked_at: string | null
          genres_source: string | null
          id: string
          image_url: string | null
          platforms: string[]
          play_checked_at: string | null
          play_tags: string[] | null
          release_year: number | null
          slug: string
          source: string | null
          steam_app_id: number | null
          store_url: string | null
          summary: string
          title: string
          trending_pin: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "games"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      games_catalog: {
        Args: {
          _family?: string
          _genres?: string[]
          _limit?: number
          _match_all?: boolean
          _offset?: number
          _platform?: string
          _q?: string
          _sort?: string
        }
        Returns: {
          active: boolean
          cover_url: string
          genre: string
          genres: string[]
          id: string
          image_url: string
          list_count: number
          platforms: string[]
          reader_score: number
          reader_votes: number
          release_year: number
          slug: string
          steam_app_id: number
          store_url: string
          summary: string
          title: string
          total: number
        }[]
      }
      games_directory: {
        Args: { _genres?: string[]; _match_all?: boolean }
        Returns: {
          active: boolean
          cover_url: string
          genre: string
          genres: string[]
          id: string
          image_url: string
          list_count: number
          reader_score: number
          reader_votes: number
          release_year: number
          slug: string
          steam_app_id: number
          store_url: string
          summary: string
          title: string
        }[]
      }
      handle_privacy_request: {
        Args: { _action: string; _id: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      image_check_sources: {
        Args: { _limit: number; _offset: number }
        Returns: {
          game_title: string
          image_url: string
          page_slug: string
          page_title: string
          place: number
          source: string
          steam_app_id: number
          store_url: string
        }[]
      }
      is_writer: { Args: { _user_id: string }; Returns: boolean }
      list_score: {
        Args: { _article: string }
        Returns: {
          average: number
          votes: number
        }[]
      }
      list_steam_achievements: {
        Args: { _list: string }
        Returns: {
          game_id: string
          latest: string[]
          unlocked: number
        }[]
      }
      member_report: {
        Args: { _page?: number; _search?: string }
        Returns: Json
      }
      member_steam_achievements: {
        Args: { _user: string }
        Returns: {
          api_name: string
          app_id: number
          description: string
          game_title: string
          title: string
          unlocked_at: string
        }[]
      }
      member_steam_badge: {
        Args: { _user: string }
        Returns: {
          avatar_url: string
          persona_name: string
          steam_id: string
        }[]
      }
      member_twitch_badge: {
        Args: { _user: string }
        Returns: {
          display_name: string
          login: string
        }[]
      }
      merge_platforms: {
        Args: { _a: string[]; _b: string[] }
        Returns: string[]
      }
      my_blocked_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
          username: string
        }[]
      }
      my_list_ratings: {
        Args: { _article: string }
        Returns: {
          entry_title: string
          rating: number
        }[]
      }
      my_suggestion_notices: {
        Args: Record<PropertyKey, never>
        Returns: {
          approved_at: string
          game_title: string
          id: string
          list_slug: string
          list_title: string
        }[]
      }
      pending_directory_games: {
        Args: Record<PropertyKey, never>
        Returns: {
          genres: string[]
          id: string
          image_url: string
          slug: string
          steam_app_id: number
          store_url: string
          title: string
        }[]
      }
      platform_names: { Args: { _text: string }; Returns: string[] }
      privacy_requests_for_team: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          erased_at: string
          has_device: boolean
          id: string
          kind: string
          message: string
          rating_count: number
          reply_to: string
          resolved_at: string
          resolver_name: string
          status: string
          suggestion_count: number
        }[]
      }
      recommended_games: {
        Args: { _limit?: number }
        Returns: {
          active: boolean
          cover_url: string
          genre: string
          genres: string[]
          id: string
          image_url: string
          matched: string[]
          release_year: number
          slug: string
          steam_app_id: number
          store_url: string
          summary: string
          title: string
        }[]
      }
      record_image_results: { Args: { _rows: Json }; Returns: undefined }
      record_santa_hit: { Args: Record<PropertyKey, never>; Returns: string }
      record_team_activity: {
        Args: { _action: string; _details?: string; _subject: string }
        Returns: undefined
      }
      restore_game_suggestion: { Args: { _id: string }; Returns: string }
      review_game_suggestion: {
        Args: {
          _approve: boolean
          _blurb?: string
          _id: string
          _image_url?: string
          _platforms?: string
          _store_url?: string
          _title?: string
        }
        Returns: string
      }
      save_game_genres: { Args: { _rows: Json }; Returns: number }
      save_steam_achievements: {
        Args: {
          _apps: number[]
          _mode: string
          _rows: Json
          _status: string
          _user: string
        }
        Returns: number
      }
      save_steam_artwork: { Args: { _rows: Json }; Returns: number }
      save_steam_library: {
        Args: { _games: Json; _user: string; _wishlist: number[] }
        Returns: number
      }
      set_team_permission: {
        Args: {
          _enabled: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user: string
        }
        Returns: undefined
      }
      start_santa_run: { Args: Record<PropertyKey, never>; Returns: undefined }
      steam_art_pending: {
        Args: { _limit?: number; _user: string }
        Returns: {
          app_id: number
        }[]
      }
      sync_image_uses: {
        Args: { _rows: Json; _seen: string }
        Returns: undefined
      }
      sync_list_games: { Args: Record<PropertyKey, never>; Returns: undefined }
      sync_profile_achievements: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      team_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          can_manage_team: boolean
          can_publish: boolean
          display_name: string
          email: string
          user_id: string
        }[]
      }
      trending_games: {
        Args: { _limit?: number }
        Returns: {
          active: boolean
          average: number
          cover_url: string
          genre: string
          genres: string[]
          id: string
          image_url: string
          ratings: number
          release_year: number
          slug: string
          steam_app_id: number
          store_url: string
          summary: string
          title: string
        }[]
      }
    }
    Enums: {
      app_role: "writer" | "publisher" | "team_manager"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["writer", "publisher", "team_manager"],
    },
  },
} as const
