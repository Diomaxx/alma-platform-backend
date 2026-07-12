declare class EnvironmentVariables {
    DATABASE_URL: string;
    DIRECT_URL?: string;
    SUPABASE_URL: string;
    SUPABASE_PROJECT_REF?: string;
    SUPABASE_ANON_KEY: string;
    SUPABASE_SERVICE_ROLE_KEY: string;
    SUPABASE_JWT_SECRET?: string;
    SUPABASE_JWT_AUDIENCE?: string;
    FRONTEND_URL?: string;
    PORT?: number;
    ADMIN_EMAILS?: string;
}
export declare function validate(config: Record<string, unknown>): EnvironmentVariables;
export {};
