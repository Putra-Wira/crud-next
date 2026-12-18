export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type StudentGender = "L" | "P";
export type ActivityAction = "CREATE" | "UPDATE" | "DELETE";
export type ActivityStatus = "SUCCESS" | "FAILED";

export interface Database {
  public: {
    Tables: {
      students: {
        Row: {
          id: string;
          nis: string;
          name: string;
          class_name: string;
          gender: StudentGender;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nis: string;
          name: string;
          class_name: string;
          gender: StudentGender;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          nis?: string;
          name?: string;
          class_name?: string;
          gender?: StudentGender;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      activity_logs: {
        Row: {
          id: string;
          action: ActivityAction;
          status: ActivityStatus;
          student_id: string | null;
          student_name: string | null;
          payload: Json | null;
          error_message: string | null;
          telegram_sent: boolean;
          telegram_error: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          action: ActivityAction;
          status: ActivityStatus;
          student_id?: string | null;
          student_name?: string | null;
          payload?: Json | null;
          error_message?: string | null;
          telegram_sent?: boolean;
          telegram_error?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          action?: ActivityAction;
          status?: ActivityStatus;
          student_id?: string | null;
          student_name?: string | null;
          payload?: Json | null;
          error_message?: string | null;
          telegram_sent?: boolean;
          telegram_error?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
