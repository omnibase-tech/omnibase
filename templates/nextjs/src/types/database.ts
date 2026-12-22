export type Json =
	| string
	| number
	| boolean
	| null
	| { [key: string]: Json | undefined }
	| Json[];

export type Database = {
	public: {
		Tables: {
			projects: {
				Row: {
					id: string;
					tenant_id: string;
					name: string;
					description: string | null;
					status: string;
					created_by: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					tenant_id: string;
					name: string;
					description?: string | null;
					status?: string;
					created_by?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					id?: string;
					tenant_id?: string;
					name?: string;
					description?: string | null;
					status?: string;
					created_by?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
		};
		Views: Record<string, never>;
		Functions: Record<string, never>;
		Enums: Record<string, never>;
		CompositeTypes: Record<string, never>;
	};
	storage: {
		Tables: {
			objects: {
				Row: {
					id: string;
					bucket_name: string;
					path: string;
					tenant_id: string | null;
					user_id: string;
					metadata: Json;
					is_public: boolean;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					bucket_name: string;
					path: string;
					tenant_id?: string | null;
					user_id: string;
					metadata?: Json;
					is_public?: boolean;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					id?: string;
					bucket_name?: string;
					path?: string;
					tenant_id?: string | null;
					user_id?: string;
					metadata?: Json;
					is_public?: boolean;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
		};
		Views: Record<string, never>;
		Functions: Record<string, never>;
		Enums: Record<string, never>;
		CompositeTypes: Record<string, never>;
	};
};
