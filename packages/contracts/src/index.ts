export interface UserDto {
  id: string;
  email?: string;
  display_name: string;
  avatar_url?: string;
  is_private_member: boolean;
  scoped_workspace_id?: string;
  created_at: string;
}

export interface WorkspaceDto {
  id: string;
  name: string;
  slug: string;
  description?: string;
  owner_id: string;
  allow_private_members: boolean;
  default_timezone: string;
  created_at: string;
}

export interface ProjectDto {
  id: string;
  workspace_id: string;
  name: string;
  slug: string;
  short_description?: string;
  purpose?: string;
  status: "planned" | "active" | "paused" | "completed" | "archived";
  priority: "low" | "medium" | "high" | "urgent";
  progress_strategy: "manual" | "task_ratio" | "weighted_effort" | "milestone";
  manual_progress_percent?: number;
  collaboration_mode: "direct" | "review_required" | "branching" | "read_only";
  start_date?: string;
  target_date?: string;
  custom_field_values: Record<string, any>;
  created_by: string;
  created_at: string;
}

export interface TokenResponseDto {
  access_token: string;
  token_type: string;
  refresh_token: string;
  expires_in: number;
}
