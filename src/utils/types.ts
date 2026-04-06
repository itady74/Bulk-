/** Extracted contact from WhatsApp */
export interface Contact {
  id: string;
  phone: string;
  name: string;
  groupName?: string;
  segments: string[];
  extractedAt: number;
}

/** Message template */
export interface Template {
  id: string;
  name: string;
  body: string;
  mediaType?: MediaType;
  mediaUrl?: string;
  createdAt: number;
  updatedAt: number;
}

/** Contact segment/tag */
export interface Segment {
  id: string;
  name: string;
  color: string;
  contactIds: string[];
  createdAt: number;
}

/** Bulk campaign */
export interface Campaign {
  id: string;
  name: string;
  message: string;
  mediaType?: MediaType;
  mediaData?: string;
  mediaFileName?: string;
  contactIds: string[];
  status: CampaignStatus;
  progress: CampaignProgress;
  settings: CampaignSettings;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
}

export interface CampaignProgress {
  total: number;
  sent: number;
  failed: number;
  pending: number;
  failedContacts: string[];
}

export interface CampaignSettings {
  minDelay: number;
  maxDelay: number;
  dailyLimit: number;
  personalizeByName: boolean;
  smartSigns: boolean;
  invisibleChars: boolean;
  spintax: boolean;
}

export type CampaignStatus =
  | "draft"
  | "running"
  | "paused"
  | "completed"
  | "failed";

export type MediaType = "image" | "video" | "document";

export type AppView =
  | "dashboard"
  | "contacts"
  | "campaigns"
  | "templates"
  | "segments"
  | "settings";

export type Language = "en" | "ar";

/** Messages between content script and background */
export interface ExtMessage {
  type: string;
  payload?: unknown;
}

export interface ExtractResult {
  contacts: Contact[];
  groupName: string;
}

export interface SendMessagePayload {
  phone: string;
  message: string;
  mediaType?: MediaType;
  mediaData?: string;
  mediaFileName?: string;
}
