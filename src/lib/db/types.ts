/**
 * Row types mirror supabase/migrations/*.sql. Keep both in sync.
 * Money is always integer minor units + ISO currency code.
 */

export type StaffRole = "admin" | "project_manager" | "team_member";

export const PROJECT_STATUSES = [
  "submitted",
  "under_review",
  "awaiting_clarification",
  "quote_prepared",
  "quote_sent",
  "awaiting_payment",
  "paid",
  "in_progress",
  "awaiting_feedback",
  "completed",
  "cancelled",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export type PaymentStatus = "none" | "pending" | "paid" | "failed" | "refunded";
export type ProposalStatus = "none" | "draft" | "sent" | "accepted" | "expired" | "declined";
export type QuoteVersionStatus = "draft" | "sent" | "superseded" | "accepted" | "expired";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMembership {
  id: string;
  profile_id: string;
  role: StaffRole;
  active: boolean;
  created_at: string;
}

export interface AuthToken {
  id: string;
  token_hash: string;
  purpose: "magic_link" | "proposal";
  email: string;
  project_id: string | null;
  quote_version_id: string | null;
  redirect_to: string | null;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export interface SessionRow {
  id: string;
  profile_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
}

export interface ChatTurn {
  role: "customer" | "norq";
  content: string; // customer text, or JSON of the assessment for norq turns
  at: string;
}

export interface PreviewSession {
  id: string;
  token_hash: string;
  ip_hash: string | null;
  turns: ChatTurn[];
  refinement_count: number;
  latest_assessment: unknown | null;
  is_sample: boolean;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  reference: string;
  customer_id: string | null;
  customer_email: string;
  customer_name: string;
  company: string | null;
  website: string | null;
  phone: string | null;
  desired_deadline: string | null;
  additional_requirements: string | null;
  budget_range: string | null;
  marketing_consent: boolean;
  privacy_consent_at: string;
  title: string;
  category: string | null;
  original_prompt: string;
  assessment: unknown | null;
  assessment_is_sample: boolean;
  status: ProjectStatus;
  proposal_status: ProposalStatus;
  payment_status: PaymentStatus;
  assigned_to: string | null;
  quoted_amount_minor: number | null;
  currency: string | null;
  delivery_timeline: string | null;
  customer_status_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectConversation {
  id: string;
  project_id: string;
  turns: ChatTurn[];
  created_at: string;
}

export interface ProjectAssignment {
  id: string;
  project_id: string;
  profile_id: string;
  assigned_by: string | null;
  created_at: string;
}

export interface InternalNote {
  id: string;
  project_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface Attachment {
  id: string;
  project_id: string;
  uploaded_by: string | null;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  scan_status: "pending" | "clean" | "rejected";
  created_at: string;
}

export interface Quote {
  id: string;
  project_id: string;
  current_version_id: string | null;
  accepted_version_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuoteVersion {
  id: string;
  quote_id: string;
  project_id: string;
  version: number;
  status: QuoteVersionStatus;
  title: string;
  scope: string;
  deliverables: string[];
  exclusions: string[];
  pricing_mode: "fixed" | "itemized";
  currency: string;
  subtotal_minor: number;
  tax_label: string | null;
  tax_rate_bps: number;
  tax_minor: number;
  total_minor: number;
  timeline: string;
  revision_terms: string | null;
  payment_terms: string | null;
  expires_at: string;
  created_by: string;
  sent_at: string | null;
  accepted_at: string | null;
  accepted_by_email: string | null;
  created_at: string;
}

export interface QuoteItem {
  id: string;
  quote_version_id: string;
  position: number;
  description: string;
  quantity: number;
  unit_amount_minor: number;
  amount_minor: number;
}

export interface Payment {
  id: string;
  project_id: string;
  quote_version_id: string;
  provider: "stripe" | "dev_simulated";
  checkout_session_id: string;
  payment_intent_id: string | null;
  amount_minor: number;
  currency: string;
  status: "open" | "paid" | "failed" | "expired" | "cancelled";
  receipt_url: string | null;
  customer_email: string;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProcessedEvent {
  id: string; // provider event id
  provider: string;
  type: string;
  created_at: string;
}

export interface StatusHistory {
  id: string;
  project_id: string;
  from_status: ProjectStatus | null;
  to_status: ProjectStatus;
  changed_by: string | null;
  note: string | null;
  created_at: string;
}

export interface CustomerMessage {
  id: string;
  project_id: string;
  author_id: string | null;
  author_role: "customer" | "staff";
  body: string;
  created_at: string;
}

export interface Deliverable {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  kind: "file" | "link";
  storage_path: string | null;
  url: string | null;
  file_name: string | null;
  created_by: string;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  project_id: string | null;
  recipient: string;
  template: string;
  subject: string;
  status: "sent" | "dev_outbox" | "failed" | "skipped";
  provider_id: string | null;
  error: string | null;
  body_html: string | null; // kept only for the dev outbox
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AppSetting {
  key: string;
  value: unknown;
  updated_by: string | null;
  updated_at: string;
}

export interface Tables {
  profiles: Profile;
  team_memberships: TeamMembership;
  auth_tokens: AuthToken;
  sessions: SessionRow;
  preview_sessions: PreviewSession;
  projects: Project;
  project_conversations: ProjectConversation;
  project_assignments: ProjectAssignment;
  internal_notes: InternalNote;
  attachments: Attachment;
  quotes: Quote;
  quote_versions: QuoteVersion;
  quote_items: QuoteItem;
  payments: Payment;
  processed_events: ProcessedEvent;
  project_status_history: StatusHistory;
  customer_messages: CustomerMessage;
  deliverables: Deliverable;
  notifications: NotificationRow;
  audit_logs: AuditLog;
  app_settings: AppSetting;
}

export type TableName = keyof Tables;
