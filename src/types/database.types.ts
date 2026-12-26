export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.2';
  };
  public: {
    Tables: {
      addresses: {
        Row: {
          address_line: string;
          address_type: Database['public']['Enums']['address_type_enum'];
          area: string | null;
          city: string;
          country: string;
          created_at: string;
          district: string;
          division: string | null;
          full_name: string;
          id: string;
          is_default: boolean;
          phone: string;
          postal_code: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          address_line: string;
          address_type?: Database['public']['Enums']['address_type_enum'];
          area?: string | null;
          city: string;
          country?: string;
          created_at?: string;
          district: string;
          division?: string | null;
          full_name: string;
          id?: string;
          is_default?: boolean;
          phone: string;
          postal_code?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          address_line?: string;
          address_type?: Database['public']['Enums']['address_type_enum'];
          area?: string | null;
          city?: string;
          country?: string;
          created_at?: string;
          district?: string;
          division?: string | null;
          full_name?: string;
          id?: string;
          is_default?: boolean;
          phone?: string;
          postal_code?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'addresses_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      admin_activity_logs: {
        Row: {
          action: string;
          admin_id: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          ip_address: unknown;
          metadata: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          admin_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          ip_address?: unknown;
          metadata?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          admin_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          ip_address?: unknown;
          metadata?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'admin_activity_logs_admin_id_fkey';
            columns: ['admin_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      banners: {
        Row: {
          created_at: string;
          cta_label: string | null;
          end_at: string | null;
          id: string;
          image_url: string;
          is_active: boolean;
          link_url: string | null;
          mobile_image_url: string | null;
          placement: Database['public']['Enums']['banner_placement_enum'];
          sort_order: number;
          start_at: string | null;
          subtitle: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          cta_label?: string | null;
          end_at?: string | null;
          id?: string;
          image_url: string;
          is_active?: boolean;
          link_url?: string | null;
          mobile_image_url?: string | null;
          placement?: Database['public']['Enums']['banner_placement_enum'];
          sort_order?: number;
          start_at?: string | null;
          subtitle?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          cta_label?: string | null;
          end_at?: string | null;
          id?: string;
          image_url?: string;
          is_active?: boolean;
          link_url?: string | null;
          mobile_image_url?: string | null;
          placement?: Database['public']['Enums']['banner_placement_enum'];
          sort_order?: number;
          start_at?: string | null;
          subtitle?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      brands: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          logo_url: string | null;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          logo_url?: string | null;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          logo_url?: string | null;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          cart_id: string;
          created_at: string;
          id: string;
          product_id: string;
          quantity: number;
          updated_at: string;
          variant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cart_id: string;
          created_at?: string;
          id?: string;
          product_id: string;
          quantity: number;
          updated_at?: string;
          variant_id?: string | null;
        };
        Update: {
          cart_id?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          quantity?: number;
          updated_at?: string;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'cart_items_cart_id_fkey';
            columns: ['cart_id'];
            isOneToOne: false;
            referencedRelation: 'carts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cart_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cart_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cart_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      carts: {
        Row: {
          created_at: string;
          id: string;
          session_id: string | null;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          session_id?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          session_id?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'carts_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      categories: {
        Row: {
          category_type: Database['public']['Enums']['category_type_enum'];
          created_at: string;
          description: string | null;
          id: string;
          image_url: string | null;
          is_active: boolean;
          name: string;
          parent_id: string | null;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_type?: Database['public']['Enums']['category_type_enum'];
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name: string;
          parent_id?: string | null;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          category_type?: Database['public']['Enums']['category_type_enum'];
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name?: string;
          parent_id?: string | null;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'categories_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      contact_messages: {
        Row: {
          admin_note: string | null;
          created_at: string;
          email: string;
          id: string;
          message: string;
          name: string;
          phone: string | null;
          status: Database['public']['Enums']['contact_status_enum'];
          subject: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          admin_note?: string | null;
          created_at?: string;
          email: string;
          id?: string;
          message: string;
          name: string;
          phone?: string | null;
          status?: Database['public']['Enums']['contact_status_enum'];
          subject?: string | null;
          updated_at?: string;
        };
        Update: {
          admin_note?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          message?: string;
          name?: string;
          phone?: string | null;
          status?: Database['public']['Enums']['contact_status_enum'];
          subject?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      coupon_redemptions: {
        Row: {
          coupon_id: string;
          discount_amount: number;
          id: string;
          order_id: string;
          redeemed_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          coupon_id: string;
          discount_amount: number;
          id?: string;
          order_id: string;
          redeemed_at?: string;
          user_id?: string | null;
        };
        Update: {
          coupon_id?: string;
          discount_amount?: number;
          id?: string;
          order_id?: string;
          redeemed_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'coupon_redemptions_coupon_id_fkey';
            columns: ['coupon_id'];
            isOneToOne: false;
            referencedRelation: 'coupons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coupon_redemptions_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coupon_redemptions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      coupons: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          discount_type: Database['public']['Enums']['discount_type_enum'];
          discount_value: number;
          expires_at: string | null;
          id: string;
          is_active: boolean;
          is_public: boolean;
          max_discount: number | null;
          min_order_amount: number;
          per_user_limit: number | null;
          start_at: string | null;
          updated_at: string;
          usage_limit: number | null;
          used_count: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          discount_type: Database['public']['Enums']['discount_type_enum'];
          discount_value: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          is_public?: boolean;
          max_discount?: number | null;
          min_order_amount?: number;
          per_user_limit?: number | null;
          start_at?: string | null;
          updated_at?: string;
          usage_limit?: number | null;
          used_count?: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string | null;
          discount_type?: Database['public']['Enums']['discount_type_enum'];
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          is_public?: boolean;
          max_discount?: number | null;
          min_order_amount?: number;
          per_user_limit?: number | null;
          start_at?: string | null;
          updated_at?: string;
          usage_limit?: number | null;
          used_count?: number;
        };
        Relationships: [];
      };
      faqs: {
        Row: {
          answer: string;
          category: string;
          created_at: string;
          id: string;
          is_active: boolean;
          question: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          answer: string;
          category?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          question: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          answer?: string;
          category?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          question?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      inventory: {
        Row: {
          available_quantity: number | null;
          id: string;
          low_stock_threshold: number;
          product_id: string;
          reserved_quantity: number;
          stock_quantity: number;
          updated_at: string;
          variant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          available_quantity?: never;
          id?: string;
          low_stock_threshold?: number;
          product_id: string;
          reserved_quantity?: number;
          stock_quantity?: number;
          updated_at?: string;
          variant_id?: string | null;
        };
        Update: {
          available_quantity?: never;
          id?: string;
          low_stock_threshold?: number;
          product_id?: string;
          reserved_quantity?: number;
          stock_quantity?: number;
          updated_at?: string;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'inventory_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inventory_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inventory_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      inventory_transactions: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          inventory_id: string;
          note: string | null;
          quantity: number;
          reference_id: string | null;
          reference_type: string | null;
          transaction_type: Database['public']['Enums']['inventory_tx_type_enum'];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          inventory_id: string;
          note?: string | null;
          quantity: number;
          reference_id?: string | null;
          reference_type?: string | null;
          transaction_type: Database['public']['Enums']['inventory_tx_type_enum'];
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          inventory_id?: string;
          note?: string | null;
          quantity?: number;
          reference_id?: string | null;
          reference_type?: string | null;
          transaction_type?: Database['public']['Enums']['inventory_tx_type_enum'];
        };
        Relationships: [
          {
            foreignKeyName: 'inventory_transactions_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inventory_transactions_inventory_id_fkey';
            columns: ['inventory_id'];
            isOneToOne: false;
            referencedRelation: 'inventory';
            referencedColumns: ['id'];
          },
        ];
      };
      navigation_menus: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          label: string;
          menu_location: Database['public']['Enums']['menu_location_enum'];
          parent_id: string | null;
          sort_order: number;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label: string;
          menu_location?: Database['public']['Enums']['menu_location_enum'];
          parent_id?: string | null;
          sort_order?: number;
          updated_at?: string;
          url: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label?: string;
          menu_location?: Database['public']['Enums']['menu_location_enum'];
          parent_id?: string | null;
          sort_order?: number;
          updated_at?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'navigation_menus_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'navigation_menus';
            referencedColumns: ['id'];
          },
        ];
      };
      newsletter_subscribers: {
        Row: {
          email: string;
          id: string;
          status: Database['public']['Enums']['subscriber_status_enum'];
          subscribed_at: string;
          unsubscribed_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          email: string;
          id?: string;
          status?: Database['public']['Enums']['subscriber_status_enum'];
          subscribed_at?: string;
          unsubscribed_at?: string | null;
        };
        Update: {
          email?: string;
          id?: string;
          status?: Database['public']['Enums']['subscriber_status_enum'];
          subscribed_at?: string;
          unsubscribed_at?: string | null;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          email_enabled: boolean;
          id: string;
          order_updates: boolean;
          promo_updates: boolean;
          sms_enabled: boolean;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          email_enabled?: boolean;
          id?: string;
          order_updates?: boolean;
          promo_updates?: boolean;
          sms_enabled?: boolean;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          email_enabled?: boolean;
          id?: string;
          order_updates?: boolean;
          promo_updates?: boolean;
          sms_enabled?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_preferences_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          action_url: string | null;
          created_at: string;
          id: string;
          is_read: boolean;
          message: string;
          read_at: string | null;
          title: string;
          type: Database['public']['Enums']['notification_type_enum'];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          action_url?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message: string;
          read_at?: string | null;
          title: string;
          type?: Database['public']['Enums']['notification_type_enum'];
          user_id: string;
        };
        Update: {
          action_url?: string | null;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message?: string;
          read_at?: string | null;
          title?: string;
          type?: Database['public']['Enums']['notification_type_enum'];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      order_addresses: {
        Row: {
          address_line: string;
          address_type: Database['public']['Enums']['order_address_type_enum'];
          area: string | null;
          city: string;
          country: string;
          created_at: string;
          delivery_instructions: string | null;
          district: string;
          division: string | null;
          email: string | null;
          full_name: string;
          id: string;
          order_id: string;
          phone: string;
          postal_code: string | null;
        };
        ComputedFields: never;
        Insert: {
          address_line: string;
          address_type?: Database['public']['Enums']['order_address_type_enum'];
          area?: string | null;
          city: string;
          country?: string;
          created_at?: string;
          delivery_instructions?: string | null;
          district: string;
          division?: string | null;
          email?: string | null;
          full_name: string;
          id?: string;
          order_id: string;
          phone: string;
          postal_code?: string | null;
        };
        Update: {
          address_line?: string;
          address_type?: Database['public']['Enums']['order_address_type_enum'];
          area?: string | null;
          city?: string;
          country?: string;
          created_at?: string;
          delivery_instructions?: string | null;
          district?: string;
          division?: string | null;
          email?: string | null;
          full_name?: string;
          id?: string;
          order_id?: string;
          phone?: string;
          postal_code?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'order_addresses_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      order_internal_notes: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          note: string;
          order_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          note: string;
          order_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          note?: string;
          order_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_internal_notes_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_internal_notes_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      order_items: {
        Row: {
          created_at: string;
          id: string;
          image_url_snapshot: string | null;
          line_total: number;
          order_id: string;
          product_id: string | null;
          product_name_snapshot: string;
          quantity: number;
          sku_snapshot: string | null;
          unit_price: number;
          variant_id: string | null;
          variant_snapshot: Json | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          image_url_snapshot?: string | null;
          line_total: number;
          order_id: string;
          product_id?: string | null;
          product_name_snapshot: string;
          quantity: number;
          sku_snapshot?: string | null;
          unit_price: number;
          variant_id?: string | null;
          variant_snapshot?: Json | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          image_url_snapshot?: string | null;
          line_total?: number;
          order_id?: string;
          product_id?: string | null;
          product_name_snapshot?: string;
          quantity?: number;
          sku_snapshot?: string | null;
          unit_price?: number;
          variant_id?: string | null;
          variant_snapshot?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      order_status_history: {
        Row: {
          changed_by: string | null;
          created_at: string;
          id: string;
          new_status: Database['public']['Enums']['order_status_enum'];
          note: string | null;
          old_status: Database['public']['Enums']['order_status_enum'] | null;
          order_id: string;
        };
        ComputedFields: never;
        Insert: {
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          new_status: Database['public']['Enums']['order_status_enum'];
          note?: string | null;
          old_status?: Database['public']['Enums']['order_status_enum'] | null;
          order_id: string;
        };
        Update: {
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          new_status?: Database['public']['Enums']['order_status_enum'];
          note?: string | null;
          old_status?: Database['public']['Enums']['order_status_enum'] | null;
          order_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_status_history_changed_by_fkey';
            columns: ['changed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_status_history_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      orders: {
        Row: {
          coupon_code_snapshot: string | null;
          coupon_id: string | null;
          created_at: string;
          currency: string;
          customer_note: string | null;
          discount_amount: number;
          guest_email: string | null;
          guest_phone: string | null;
          id: string;
          idempotency_key: string | null;
          inventory_committed: boolean;
          inventory_released: boolean;
          order_number: string;
          order_status: Database['public']['Enums']['order_status_enum'];
          payment_method: Database['public']['Enums']['payment_method_enum'];
          payment_status: Database['public']['Enums']['payment_status_enum'];
          shipping_amount: number;
          shipping_method_id: string | null;
          shipping_zone_id: string | null;
          subtotal: number;
          tax_amount: number;
          total_amount: number;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          coupon_code_snapshot?: string | null;
          coupon_id?: string | null;
          created_at?: string;
          currency?: string;
          customer_note?: string | null;
          discount_amount?: number;
          guest_email?: string | null;
          guest_phone?: string | null;
          id?: string;
          idempotency_key?: string | null;
          inventory_committed?: boolean;
          inventory_released?: boolean;
          order_number: string;
          order_status?: Database['public']['Enums']['order_status_enum'];
          payment_method: Database['public']['Enums']['payment_method_enum'];
          payment_status?: Database['public']['Enums']['payment_status_enum'];
          shipping_amount?: number;
          shipping_method_id?: string | null;
          shipping_zone_id?: string | null;
          subtotal: number;
          tax_amount?: number;
          total_amount: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          coupon_code_snapshot?: string | null;
          coupon_id?: string | null;
          created_at?: string;
          currency?: string;
          customer_note?: string | null;
          discount_amount?: number;
          guest_email?: string | null;
          guest_phone?: string | null;
          id?: string;
          idempotency_key?: string | null;
          inventory_committed?: boolean;
          inventory_released?: boolean;
          order_number?: string;
          order_status?: Database['public']['Enums']['order_status_enum'];
          payment_method?: Database['public']['Enums']['payment_method_enum'];
          payment_status?: Database['public']['Enums']['payment_status_enum'];
          shipping_amount?: number;
          shipping_method_id?: string | null;
          shipping_zone_id?: string | null;
          subtotal?: number;
          tax_amount?: number;
          total_amount?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'orders_coupon_id_fkey';
            columns: ['coupon_id'];
            isOneToOne: false;
            referencedRelation: 'coupons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_shipping_method_id_fkey';
            columns: ['shipping_method_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_methods';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_shipping_zone_id_fkey';
            columns: ['shipping_zone_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_zones';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      pages: {
        Row: {
          content: string;
          created_at: string;
          id: string;
          is_published: boolean;
          meta_description: string | null;
          meta_title: string | null;
          published_at: string | null;
          slug: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          content?: string;
          created_at?: string;
          id?: string;
          is_published?: boolean;
          meta_description?: string | null;
          meta_title?: string | null;
          published_at?: string | null;
          slug: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          id?: string;
          is_published?: boolean;
          meta_description?: string | null;
          meta_title?: string | null;
          published_at?: string | null;
          slug?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_methods: {
        Row: {
          account_number: string | null;
          code: Database['public']['Enums']['payment_method_enum'];
          created_at: string;
          id: string;
          instructions: string | null;
          is_active: boolean;
          logo_url: string | null;
          mode: Database['public']['Enums']['payment_mode_enum'];
          name: string;
          provider: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_number?: string | null;
          code: Database['public']['Enums']['payment_method_enum'];
          created_at?: string;
          id?: string;
          instructions?: string | null;
          is_active?: boolean;
          logo_url?: string | null;
          mode: Database['public']['Enums']['payment_mode_enum'];
          name: string;
          provider: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          account_number?: string | null;
          code?: Database['public']['Enums']['payment_method_enum'];
          created_at?: string;
          id?: string;
          instructions?: string | null;
          is_active?: boolean;
          logo_url?: string | null;
          mode?: Database['public']['Enums']['payment_mode_enum'];
          name?: string;
          provider?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_reconciliations: {
        Row: {
          amount_matched: boolean | null;
          created_at: string;
          currency_matched: boolean | null;
          gateway: Database['public']['Enums']['payment_method_enum'];
          gateway_status_raw: string | null;
          id: string;
          note: string | null;
          order_id: string;
          payment_id: string;
          previous_status: Database['public']['Enums']['payment_status_enum'];
          resolved_status: Database['public']['Enums']['payment_status_enum'];
          trigger_source: string;
          triggered_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount_matched?: boolean | null;
          created_at?: string;
          currency_matched?: boolean | null;
          gateway: Database['public']['Enums']['payment_method_enum'];
          gateway_status_raw?: string | null;
          id?: string;
          note?: string | null;
          order_id: string;
          payment_id: string;
          previous_status: Database['public']['Enums']['payment_status_enum'];
          resolved_status: Database['public']['Enums']['payment_status_enum'];
          trigger_source: string;
          triggered_by?: string | null;
        };
        Update: {
          amount_matched?: boolean | null;
          created_at?: string;
          currency_matched?: boolean | null;
          gateway?: Database['public']['Enums']['payment_method_enum'];
          gateway_status_raw?: string | null;
          id?: string;
          note?: string | null;
          order_id?: string;
          payment_id?: string;
          previous_status?: Database['public']['Enums']['payment_status_enum'];
          resolved_status?: Database['public']['Enums']['payment_status_enum'];
          trigger_source?: string;
          triggered_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_reconciliations_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_reconciliations_payment_id_fkey';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_reconciliations_triggered_by_fkey';
            columns: ['triggered_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_webhook_events: {
        Row: {
          created_at: string;
          error_message: string | null;
          event_id: string;
          gateway: Database['public']['Enums']['payment_method_enum'];
          http_headers_redacted: NonNullable<Json>;
          id: string;
          order_id: string | null;
          payload: NonNullable<Json>;
          payment_id: string | null;
          processed_at: string | null;
          processing_status: Database['public']['Enums']['webhook_status_enum'];
          signature_valid: boolean | null;
          transaction_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          error_message?: string | null;
          event_id: string;
          gateway: Database['public']['Enums']['payment_method_enum'];
          http_headers_redacted?: NonNullable<Json>;
          id?: string;
          order_id?: string | null;
          payload?: NonNullable<Json>;
          payment_id?: string | null;
          processed_at?: string | null;
          processing_status?: Database['public']['Enums']['webhook_status_enum'];
          signature_valid?: boolean | null;
          transaction_id?: string | null;
        };
        Update: {
          created_at?: string;
          error_message?: string | null;
          event_id?: string;
          gateway?: Database['public']['Enums']['payment_method_enum'];
          http_headers_redacted?: NonNullable<Json>;
          id?: string;
          order_id?: string | null;
          payload?: NonNullable<Json>;
          payment_id?: string | null;
          processed_at?: string | null;
          processing_status?: Database['public']['Enums']['webhook_status_enum'];
          signature_valid?: boolean | null;
          transaction_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_webhook_events_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_webhook_events_payment_id_fkey';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          attempt_number: number;
          created_at: string;
          currency: string;
          environment: string;
          failure_reason: string | null;
          gateway: Database['public']['Enums']['payment_method_enum'];
          gateway_redirect_url: string | null;
          gateway_response: Json | null;
          gateway_session_id: string | null;
          gateway_transaction_id: string | null;
          id: string;
          idempotency_key: string | null;
          order_id: string;
          paid_at: string | null;
          payment_status: Database['public']['Enums']['payment_status_enum'];
          proof_note: string | null;
          reconciled_at: string | null;
          reconciled_by: string | null;
          sender_number: string | null;
          transaction_id: string;
          updated_at: string;
          user_id: string | null;
          verified_at: string | null;
          verified_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          attempt_number?: number;
          created_at?: string;
          currency?: string;
          environment?: string;
          failure_reason?: string | null;
          gateway: Database['public']['Enums']['payment_method_enum'];
          gateway_redirect_url?: string | null;
          gateway_response?: Json | null;
          gateway_session_id?: string | null;
          gateway_transaction_id?: string | null;
          id?: string;
          idempotency_key?: string | null;
          order_id: string;
          paid_at?: string | null;
          payment_status?: Database['public']['Enums']['payment_status_enum'];
          proof_note?: string | null;
          reconciled_at?: string | null;
          reconciled_by?: string | null;
          sender_number?: string | null;
          transaction_id: string;
          updated_at?: string;
          user_id?: string | null;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          amount?: number;
          attempt_number?: number;
          created_at?: string;
          currency?: string;
          environment?: string;
          failure_reason?: string | null;
          gateway?: Database['public']['Enums']['payment_method_enum'];
          gateway_redirect_url?: string | null;
          gateway_response?: Json | null;
          gateway_session_id?: string | null;
          gateway_transaction_id?: string | null;
          id?: string;
          idempotency_key?: string | null;
          order_id?: string;
          paid_at?: string | null;
          payment_status?: Database['public']['Enums']['payment_status_enum'];
          proof_note?: string | null;
          reconciled_at?: string | null;
          reconciled_by?: string | null;
          sender_number?: string | null;
          transaction_id?: string;
          updated_at?: string;
          user_id?: string | null;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_reconciled_by_fkey';
            columns: ['reconciled_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_verified_by_fkey';
            columns: ['verified_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      product_images: {
        Row: {
          alt_text: string | null;
          created_at: string;
          id: string;
          image_url: string;
          is_primary: boolean;
          product_id: string;
          sort_order: number;
          storage_path: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          created_at?: string;
          id?: string;
          image_url: string;
          is_primary?: boolean;
          product_id: string;
          sort_order?: number;
          storage_path?: string | null;
        };
        Update: {
          alt_text?: string | null;
          created_at?: string;
          id?: string;
          image_url?: string;
          is_primary?: boolean;
          product_id?: string;
          sort_order?: number;
          storage_path?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'product_images_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_images_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_tag_assignments: {
        Row: {
          created_at: string;
          product_id: string;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          product_id: string;
          tag_id: string;
        };
        Update: {
          created_at?: string;
          product_id?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_tag_assignments_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_tag_assignments_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_tag_assignments_tag_id_fkey';
            columns: ['tag_id'];
            isOneToOne: false;
            referencedRelation: 'product_tags';
            referencedColumns: ['id'];
          },
        ];
      };
      product_tags: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          color: string | null;
          created_at: string;
          id: string;
          is_active: boolean;
          price_adjustment: number;
          product_id: string;
          size: string | null;
          sku: string;
          updated_at: string;
          variant_name: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          price_adjustment?: number;
          product_id: string;
          size?: string | null;
          sku: string;
          updated_at?: string;
          variant_name: string;
        };
        Update: {
          color?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          price_adjustment?: number;
          product_id?: string;
          size?: string | null;
          sku?: string;
          updated_at?: string;
          variant_name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_variants_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_variants_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
        ];
      };
      products: {
        Row: {
          brand_id: string | null;
          category_id: string | null;
          compare_at_price: number | null;
          cost_price: number | null;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          is_best_seller: boolean;
          is_featured: boolean;
          is_new_arrival: boolean;
          meta_description: string | null;
          meta_title: string | null;
          name: string;
          price: number;
          short_description: string | null;
          sku: string;
          slug: string;
          thumbnail_url: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          brand_id?: string | null;
          category_id?: string | null;
          compare_at_price?: number | null;
          cost_price?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          is_best_seller?: boolean;
          is_featured?: boolean;
          is_new_arrival?: boolean;
          meta_description?: string | null;
          meta_title?: string | null;
          name: string;
          price: number;
          short_description?: string | null;
          sku: string;
          slug: string;
          thumbnail_url?: string | null;
          updated_at?: string;
        };
        Update: {
          brand_id?: string | null;
          category_id?: string | null;
          compare_at_price?: number | null;
          cost_price?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          is_best_seller?: boolean;
          is_featured?: boolean;
          is_new_arrival?: boolean;
          meta_description?: string | null;
          meta_title?: string | null;
          name?: string;
          price?: number;
          short_description?: string | null;
          sku?: string;
          slug?: string;
          thumbnail_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'products_brand_id_fkey';
            columns: ['brand_id'];
            isOneToOne: false;
            referencedRelation: 'brands';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      account_deletion_requests: {
        Row: {
          admin_note: string | null;
          id: string;
          reason: string | null;
          requested_at: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          admin_note?: string | null;
          id?: string;
          reason?: string | null;
          requested_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          admin_note?: string | null;
          id?: string;
          reason?: string | null;
          requested_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      auth_activity_logs: {
        Row: {
          auth_method: string;
          created_at: string;
          event_type: string;
          id: string;
          metadata: Json;
          status: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          auth_method?: string;
          created_at?: string;
          event_type: string;
          id?: string;
          metadata?: Json;
          status?: string;
          user_id?: string | null;
        };
        Update: {
          auth_method?: string;
          created_at?: string;
          event_type?: string;
          id?: string;
          metadata?: Json;
          status?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          date_of_birth: string | null;
          email: string | null;
          full_name: string | null;
          id: string;
          phone: string | null;
          phone_verified_at: string | null;
          preferred_language: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          date_of_birth?: string | null;
          email?: string | null;
          full_name?: string | null;
          id: string;
          phone?: string | null;
          phone_verified_at?: string | null;
          preferred_language?: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          date_of_birth?: string | null;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          phone_verified_at?: string | null;
          preferred_language?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      promotions: {
        Row: {
          banner_url: string | null;
          created_at: string;
          description: string | null;
          discount_label: string | null;
          end_at: string | null;
          id: string;
          is_active: boolean;
          slug: string;
          start_at: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          banner_url?: string | null;
          created_at?: string;
          description?: string | null;
          discount_label?: string | null;
          end_at?: string | null;
          id?: string;
          is_active?: boolean;
          slug: string;
          start_at?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          banner_url?: string | null;
          created_at?: string;
          description?: string | null;
          discount_label?: string | null;
          end_at?: string | null;
          id?: string;
          is_active?: boolean;
          slug?: string;
          start_at?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recently_viewed_products: {
        Row: {
          id: string;
          product_id: string;
          user_id: string;
          viewed_at: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          product_id: string;
          user_id: string;
          viewed_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          user_id?: string;
          viewed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recently_viewed_products_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'recently_viewed_products_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'recently_viewed_products_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      refunds: {
        Row: {
          amount: number;
          created_at: string;
          currency: string;
          gateway_refund_id: string | null;
          id: string;
          order_id: string;
          payment_id: string;
          processed_at: string | null;
          processed_by: string | null;
          reason: string;
          status: Database['public']['Enums']['refund_status_enum'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          currency?: string;
          gateway_refund_id?: string | null;
          id?: string;
          order_id: string;
          payment_id: string;
          processed_at?: string | null;
          processed_by?: string | null;
          reason: string;
          status?: Database['public']['Enums']['refund_status_enum'];
          updated_at?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          currency?: string;
          gateway_refund_id?: string | null;
          id?: string;
          order_id?: string;
          payment_id?: string;
          processed_at?: string | null;
          processed_by?: string | null;
          reason?: string;
          status?: Database['public']['Enums']['refund_status_enum'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'refunds_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'refunds_payment_id_fkey';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'refunds_processed_by_fkey';
            columns: ['processed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      return_request_items: {
        Row: {
          created_at: string;
          id: string;
          order_item_id: string;
          quantity: number;
          return_request_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          order_item_id: string;
          quantity: number;
          return_request_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          order_item_id?: string;
          quantity?: number;
          return_request_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'return_request_items_order_item_id_fkey';
            columns: ['order_item_id'];
            isOneToOne: false;
            referencedRelation: 'order_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'return_request_items_return_request_id_fkey';
            columns: ['return_request_id'];
            isOneToOne: false;
            referencedRelation: 'return_requests';
            referencedColumns: ['id'];
          },
        ];
      };
      return_requests: {
        Row: {
          admin_note: string | null;
          created_at: string;
          description: string | null;
          id: string;
          order_id: string;
          reason: string;
          status: Database['public']['Enums']['return_status_enum'];
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          admin_note?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          order_id: string;
          reason: string;
          status?: Database['public']['Enums']['return_status_enum'];
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          admin_note?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          order_id?: string;
          reason?: string;
          status?: Database['public']['Enums']['return_status_enum'];
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'return_requests_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'return_requests_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      review_images: {
        Row: {
          created_at: string;
          id: string;
          image_url: string;
          review_id: string;
          sort_order: number;
          storage_path: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          image_url: string;
          review_id: string;
          sort_order?: number;
          storage_path?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          image_url?: string;
          review_id?: string;
          sort_order?: number;
          storage_path?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'review_images_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          comment: string | null;
          created_at: string;
          id: string;
          is_verified_purchase: boolean;
          order_item_id: string | null;
          product_id: string;
          rating: number;
          status: Database['public']['Enums']['review_status_enum'];
          title: string | null;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          comment?: string | null;
          created_at?: string;
          id?: string;
          is_verified_purchase?: boolean;
          order_item_id?: string | null;
          product_id: string;
          rating: number;
          status?: Database['public']['Enums']['review_status_enum'];
          title?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          comment?: string | null;
          created_at?: string;
          id?: string;
          is_verified_purchase?: boolean;
          order_item_id?: string | null;
          product_id?: string;
          rating?: number;
          status?: Database['public']['Enums']['review_status_enum'];
          title?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_order_item_id_fkey';
            columns: ['order_item_id'];
            isOneToOne: false;
            referencedRelation: 'order_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      shipments: {
        Row: {
          courier_name: string | null;
          created_at: string;
          delivered_at: string | null;
          id: string;
          order_id: string;
          shipment_status: Database['public']['Enums']['shipment_status_enum'];
          shipped_at: string | null;
          tracking_number: string | null;
          tracking_url: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          courier_name?: string | null;
          created_at?: string;
          delivered_at?: string | null;
          id?: string;
          order_id: string;
          shipment_status?: Database['public']['Enums']['shipment_status_enum'];
          shipped_at?: string | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          updated_at?: string;
        };
        Update: {
          courier_name?: string | null;
          created_at?: string;
          delivered_at?: string | null;
          id?: string;
          order_id?: string;
          shipment_status?: Database['public']['Enums']['shipment_status_enum'];
          shipped_at?: string | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shipments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      shipping_methods: {
        Row: {
          base_fee: number;
          code: string;
          created_at: string;
          description: string | null;
          estimated_days: string | null;
          id: string;
          is_active: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          base_fee?: number;
          code: string;
          created_at?: string;
          description?: string | null;
          estimated_days?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          base_fee?: number;
          code?: string;
          created_at?: string;
          description?: string | null;
          estimated_days?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      shipping_zones: {
        Row: {
          created_at: string;
          delivery_fee: number;
          districts: string[];
          estimated_days: string | null;
          free_shipping_threshold: number | null;
          id: string;
          is_active: boolean;
          updated_at: string;
          zone_name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          delivery_fee: number;
          districts?: string[];
          estimated_days?: string | null;
          free_shipping_threshold?: number | null;
          id?: string;
          is_active?: boolean;
          updated_at?: string;
          zone_name: string;
        };
        Update: {
          created_at?: string;
          delivery_fee?: number;
          districts?: string[];
          estimated_days?: string | null;
          free_shipping_threshold?: number | null;
          id?: string;
          is_active?: boolean;
          updated_at?: string;
          zone_name?: string;
        };
        Relationships: [];
      };
      social_links: {
        Row: {
          created_at: string;
          icon_name: string | null;
          id: string;
          is_active: boolean;
          label: string;
          platform: string;
          sort_order: number;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          icon_name?: string | null;
          id?: string;
          is_active?: boolean;
          label: string;
          platform: string;
          sort_order?: number;
          updated_at?: string;
          url: string;
        };
        Update: {
          created_at?: string;
          icon_name?: string | null;
          id?: string;
          is_active?: boolean;
          label?: string;
          platform?: string;
          sort_order?: number;
          updated_at?: string;
          url?: string;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          description: string | null;
          id: string;
          is_public: boolean;
          setting_key: string;
          setting_value: NonNullable<Json>;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          id?: string;
          is_public?: boolean;
          setting_key: string;
          setting_value?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          description?: string | null;
          id?: string;
          is_public?: boolean;
          setting_key?: string;
          setting_value?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'store_settings_updated_by_fkey';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database['public']['Enums']['app_role'];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          role?: Database['public']['Enums']['app_role'];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database['public']['Enums']['app_role'];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_roles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      wishlist_items: {
        Row: {
          created_at: string;
          id: string;
          product_id: string;
          wishlist_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          product_id: string;
          wishlist_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          product_id?: string;
          wishlist_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wishlist_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'wishlist_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'storefront_products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'wishlist_items_wishlist_id_fkey';
            columns: ['wishlist_id'];
            isOneToOne: false;
            referencedRelation: 'wishlists';
            referencedColumns: ['id'];
          },
        ];
      };
      wishlists: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wishlists_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      storefront_products: {
        Row: {
          brand_id: string | null;
          category_id: string | null;
          compare_at_price: number | null;
          created_at: string | null;
          description: string | null;
          id: string | null;
          is_active: boolean | null;
          is_best_seller: boolean | null;
          is_featured: boolean | null;
          is_new_arrival: boolean | null;
          meta_description: string | null;
          meta_title: string | null;
          name: string | null;
          price: number | null;
          short_description: string | null;
          sku: string | null;
          slug: string | null;
          thumbnail_url: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          brand_id?: string | null;
          category_id?: string | null;
          compare_at_price?: number | null;
          created_at?: string | null;
          description?: string | null;
          id?: string | null;
          is_active?: boolean | null;
          is_best_seller?: boolean | null;
          is_featured?: boolean | null;
          is_new_arrival?: boolean | null;
          meta_description?: string | null;
          meta_title?: string | null;
          name?: string | null;
          price?: number | null;
          short_description?: string | null;
          sku?: string | null;
          slug?: string | null;
          thumbnail_url?: string | null;
          updated_at?: string | null;
        };
        Update: {
          brand_id?: string | null;
          category_id?: string | null;
          compare_at_price?: number | null;
          created_at?: string | null;
          description?: string | null;
          id?: string | null;
          is_active?: boolean | null;
          is_best_seller?: boolean | null;
          is_featured?: boolean | null;
          is_new_arrival?: boolean | null;
          meta_description?: string | null;
          meta_title?: string | null;
          name?: string | null;
          price?: number | null;
          short_description?: string | null;
          sku?: string | null;
          slug?: string | null;
          thumbnail_url?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'products_brand_id_fkey';
            columns: ['brand_id'];
            isOneToOne: false;
            referencedRelation: 'brands';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      _compute_coupon_discount: {
        Args: {
          p_coupon: Omit<
            Database['public']['Tables']['coupons']['Row'],
            Database['public']['Tables']['coupons']['ComputedFields']
          >;
          p_subtotal: number;
        };
        Returns: number;
      };
      _redact_sensitive_json: { Args: { p_input: Json }; Returns: Json };
      log_auth_event: {
        Args: {
          p_auth_method?: string;
          p_event_type: string;
          p_metadata?: Json;
          p_status?: string;
        };
        Returns: undefined;
      };
      admin_record_refund: {
        Args: {
          p_amount: number;
          p_gateway_refund_id?: string;
          p_payment_id: string;
          p_reason: string;
        };
        Returns: Json;
      };
      admin_update_order_status: {
        Args: {
          p_new_status: Database['public']['Enums']['order_status_enum'];
          p_note?: string;
          p_order_id: string;
          p_payment_status?: Database['public']['Enums']['payment_status_enum'];
        };
        Returns: Json;
      };
      cancel_own_order: {
        Args: { p_order_id: string; p_reason?: string };
        Returns: Json;
      };
      commit_inventory_sale: {
        Args: {
          p_from_reserved?: boolean;
          p_order_id: string;
          p_product_id: string;
          p_quantity: number;
          p_variant_id: string;
        };
        Returns: string;
      };
      current_user_has_role: {
        Args: { _role: Database['public']['Enums']['app_role'] };
        Returns: boolean;
      };
      finalize_verified_payment: {
        Args: {
          p_actor_id?: string;
          p_failure_reason?: string;
          p_gateway_response: Json;
          p_gateway_transaction_id: string;
          p_payment_id: string;
          p_target_status: Database['public']['Enums']['payment_status_enum'];
          p_trigger_source?: string;
          p_verified_amount: number;
          p_verified_currency: string;
        };
        Returns: Json;
      };
      get_admin_payment_gateway_response: {
        Args: { p_payment_id: string };
        Returns: Json;
      };
      get_admin_product_costs: {
        Args: { p_product_ids?: string[] };
        Returns: {
          cost_price: number;
          product_id: string;
        }[];
      };
      get_customer_payment_status: {
        Args: { p_order_id?: string; p_transaction_id?: string };
        Returns: Json;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_admin_or_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      place_order: {
        Args: {
          p_address_id?: string;
          p_coupon_code?: string;
          p_customer_note?: string;
          p_delivery_instructions?: string;
          p_idempotency_key: string;
          p_payment_method?: Database['public']['Enums']['payment_method_enum'];
          p_shipping_address_line?: string;
          p_shipping_area?: string;
          p_shipping_city?: string;
          p_shipping_district?: string;
          p_shipping_division?: string;
          p_shipping_email?: string;
          p_shipping_full_name?: string;
          p_shipping_method_code?: string;
          p_shipping_phone?: string;
          p_shipping_postal_code?: string;
        };
        Returns: Json;
      };
      record_payment_attempt: {
        Args: {
          p_environment?: string;
          p_gateway: Database['public']['Enums']['payment_method_enum'];
          p_idempotency_key: string;
          p_order_id: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      release_inventory_item: {
        Args: {
          p_order_id: string;
          p_product_id: string;
          p_quantity: number;
          p_reason?: string;
          p_variant_id: string;
        };
        Returns: string;
      };
      reserve_inventory_item: {
        Args: {
          p_order_id: string;
          p_product_id: string;
          p_quantity: number;
          p_variant_id: string;
        };
        Returns: string;
      };
      validate_checkout_coupon: { Args: { p_code: string }; Returns: Json };
    };
    Enums: {
      address_type_enum: 'home' | 'office' | 'other';
      app_role: 'customer' | 'staff' | 'admin';
      banner_placement_enum:
        'hero' | 'secondary' | 'category_women' | 'category_kids' | 'promo_strip' | 'popup';
      category_type_enum: 'women' | 'kids' | 'general';
      contact_status_enum: 'new' | 'in_progress' | 'resolved' | 'spam';
      discount_type_enum: 'percentage' | 'fixed';
      inventory_tx_type_enum:
        'restock' | 'sale' | 'reservation' | 'release' | 'return' | 'adjustment' | 'damage';
      menu_location_enum: 'header' | 'footer_shop' | 'footer_help' | 'footer_company' | 'mobile';
      notification_type_enum: 'order' | 'payment' | 'shipping' | 'promotion' | 'system';
      order_address_type_enum: 'shipping' | 'billing';
      order_status_enum:
        | 'pending'
        | 'confirmed'
        | 'processing'
        | 'packed'
        | 'shipped'
        | 'out_for_delivery'
        | 'delivered'
        | 'cancelled'
        | 'returned';
      payment_method_enum:
        'cod' | 'sslcommerz' | 'bkash_manual' | 'nagad_manual' | 'bkash' | 'nagad' | 'aamarpay';
      payment_mode_enum: 'offline' | 'manual_verification' | 'gateway';
      payment_status_enum:
        | 'pending'
        | 'awaiting_verification'
        | 'paid'
        | 'failed'
        | 'cancelled'
        | 'refunded'
        | 'partially_refunded';
      refund_status_enum: 'pending' | 'processing' | 'completed' | 'failed' | 'rejected';
      return_status_enum:
        'requested' | 'approved' | 'rejected' | 'received' | 'refunded' | 'exchanged' | 'closed';
      review_status_enum: 'pending' | 'approved' | 'rejected';
      shipment_status_enum:
        | 'pending'
        | 'picked_up'
        | 'in_transit'
        | 'out_for_delivery'
        | 'delivered'
        | 'failed'
        | 'returned';
      subscriber_status_enum: 'subscribed' | 'unsubscribed';
      webhook_status_enum: 'received' | 'processed' | 'ignored' | 'failed';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      address_type_enum: ['home', 'office', 'other'],
      app_role: ['customer', 'staff', 'admin'],
      banner_placement_enum: [
        'hero',
        'secondary',
        'category_women',
        'category_kids',
        'promo_strip',
        'popup',
      ],
      category_type_enum: ['women', 'kids', 'general'],
      contact_status_enum: ['new', 'in_progress', 'resolved', 'spam'],
      discount_type_enum: ['percentage', 'fixed'],
      inventory_tx_type_enum: [
        'restock',
        'sale',
        'reservation',
        'release',
        'return',
        'adjustment',
        'damage',
      ],
      menu_location_enum: ['header', 'footer_shop', 'footer_help', 'footer_company', 'mobile'],
      notification_type_enum: ['order', 'payment', 'shipping', 'promotion', 'system'],
      order_address_type_enum: ['shipping', 'billing'],
      order_status_enum: [
        'pending',
        'confirmed',
        'processing',
        'packed',
        'shipped',
        'out_for_delivery',
        'delivered',
        'cancelled',
        'returned',
      ],
      payment_method_enum: [
        'cod',
        'sslcommerz',
        'bkash_manual',
        'nagad_manual',
        'bkash',
        'nagad',
        'aamarpay',
      ],
      payment_mode_enum: ['offline', 'manual_verification', 'gateway'],
      payment_status_enum: [
        'pending',
        'awaiting_verification',
        'paid',
        'failed',
        'cancelled',
        'refunded',
        'partially_refunded',
      ],
      refund_status_enum: ['pending', 'processing', 'completed', 'failed', 'rejected'],
      return_status_enum: [
        'requested',
        'approved',
        'rejected',
        'received',
        'refunded',
        'exchanged',
        'closed',
      ],
      review_status_enum: ['pending', 'approved', 'rejected'],
      shipment_status_enum: [
        'pending',
        'picked_up',
        'in_transit',
        'out_for_delivery',
        'delivered',
        'failed',
        'returned',
      ],
      subscriber_status_enum: ['subscribed', 'unsubscribed'],
      webhook_status_enum: ['received', 'processed', 'ignored', 'failed'],
    },
  },
} as const;
