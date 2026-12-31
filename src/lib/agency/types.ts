// Shared client-safe shapes for the Agency Console + Billing page.

import type {
  BillingJson,
  BillingMethod,
  BillingStatus,
  SuspensionReason,
} from './billing';

export interface AgencyAccountUsage {
  members: number;
  contacts: number;
  conversations: number;
  messages30d: number;
}

export interface AgencyAccountOwner {
  userId: string;
  name: string | null;
  email: string | null;
}

export interface AgencyAccountSummary {
  id: string;
  name: string;
  createdAt: string;
  owner: AgencyAccountOwner | null;
  billing: BillingJson;
  usage: AgencyAccountUsage;
}

export interface AgencyAccountMember {
  userId: string;
  name: string | null;
  email: string | null;
  accountRole: string | null;
}

export interface AgencyPayment {
  id: string;
  amount: number;
  currency: string;
  method: BillingMethod | string;
  reference: string | null;
  notes: string | null;
  paidAt: string;
  periodStart: string | null;
  periodEnd: string | null;
  createdAt: string | null;
}

export interface AgencyAccountDetail {
  account: {
    id: string;
    name: string;
    createdAt: string;
    ownerUserId: string;
    defaultCurrency: string | null;
  };
  owner: AgencyAccountOwner | null;
  billing: BillingJson;
  payments: AgencyPayment[];
  members: AgencyAccountMember[];
  usage: AgencyAccountUsage;
}

export interface AgencyAccountsResponse {
  accounts: AgencyAccountSummary[];
  generatedAt: string;
}

export type AgencyAccountDetailResponse = AgencyAccountDetail;

export interface BillingPaymentPublic {
  id: string;
  amount: number;
  currency: string;
  method: BillingMethod | string;
  reference: string | null;
  paid_at: string | null;
  period_start: string | null;
  period_end: string | null;
}

/** Client-facing billing state — internal agency notes are omitted. */
export type BillingPublicJson = Omit<BillingJson, 'notes'>;

export interface BillingResponse {
  billing: BillingPublicJson;
  payments: BillingPaymentPublic[];
}

export interface AgencyPaymentInput {
  amount: number;
  method: BillingMethod;
  reference?: string | null;
  notes?: string | null;
  paidAt?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  months?: number;
}

export interface AgencyBillingPatch {
  plan?: string | null;
  monthlyFee?: number;
  currency?: string;
  status?: BillingStatus;
  periodEnd?: string | null;
  graceDays?: number;
  notes?: string | null;
}

export interface AgencyResetPasswordResponse {
  email: string | null;
  password: string;
}

export interface AgencyCreateClientInput {
  workspaceName: string;
  ownerName: string;
  ownerEmail: string;
}

export interface AgencyCreateClientResponse {
  account: { id: string; name: string };
  owner: { name: string; email: string };
  password: string;
}

export interface AgencyDeleteClientResponse {
  ok: true;
  loginsDeleted: number;
}

export interface AgencyMeResponse {
  isAgencyAdmin: boolean;
}

export type { BillingJson, BillingMethod, BillingStatus, SuspensionReason };
