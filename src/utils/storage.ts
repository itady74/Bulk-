import { openDB, type IDBPDatabase } from "idb";
import type {
  Contact,
  Template,
  Segment,
  Campaign,
  CampaignSettings,
} from "./types";

const DB_NAME = "bulkplus_db";
const DB_VERSION = 1;

let dbInstance: IDBPDatabase | null = null;

const getDB = async (): Promise<IDBPDatabase> => {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Contacts store
      if (!db.objectStoreNames.contains("contacts")) {
        const contactStore = db.createObjectStore("contacts", {
          keyPath: "id",
        });
        contactStore.createIndex("phone", "phone", { unique: false });
        contactStore.createIndex("groupName", "groupName", { unique: false });
      }

      // Templates store
      if (!db.objectStoreNames.contains("templates")) {
        db.createObjectStore("templates", { keyPath: "id" });
      }

      // Segments store
      if (!db.objectStoreNames.contains("segments")) {
        db.createObjectStore("segments", { keyPath: "id" });
      }

      // Campaigns store
      if (!db.objectStoreNames.contains("campaigns")) {
        db.createObjectStore("campaigns", { keyPath: "id" });
      }
    },
  });

  return dbInstance;
};

// --- Contacts ---

export const getAllContacts = async (): Promise<Contact[]> => {
  const db = await getDB();
  return db.getAll("contacts");
};

export const saveContacts = async (contacts: Contact[]): Promise<void> => {
  const db = await getDB();
  const tx = db.transaction("contacts", "readwrite");
  for (const contact of contacts) {
    await tx.store.put(contact);
  }
  await tx.done;
};

export const deleteContact = async (id: string): Promise<void> => {
  const db = await getDB();
  await db.delete("contacts", id);
};

export const clearContacts = async (): Promise<void> => {
  const db = await getDB();
  await db.clear("contacts");
};

// --- Templates ---

export const getAllTemplates = async (): Promise<Template[]> => {
  const db = await getDB();
  return db.getAll("templates");
};

export const saveTemplate = async (template: Template): Promise<void> => {
  const db = await getDB();
  await db.put("templates", template);
};

export const deleteTemplate = async (id: string): Promise<void> => {
  const db = await getDB();
  await db.delete("templates", id);
};

// --- Segments ---

export const getAllSegments = async (): Promise<Segment[]> => {
  const db = await getDB();
  return db.getAll("segments");
};

export const saveSegment = async (segment: Segment): Promise<void> => {
  const db = await getDB();
  await db.put("segments", segment);
};

export const deleteSegment = async (id: string): Promise<void> => {
  const db = await getDB();
  await db.delete("segments", id);
};

// --- Campaigns ---

export const getAllCampaigns = async (): Promise<Campaign[]> => {
  const db = await getDB();
  return db.getAll("campaigns");
};

export const saveCampaign = async (campaign: Campaign): Promise<void> => {
  const db = await getDB();
  await db.put("campaigns", campaign);
};

export const deleteCampaign = async (id: string): Promise<void> => {
  const db = await getDB();
  await db.delete("campaigns", id);
};

// --- Settings ---

const DEFAULT_SETTINGS: CampaignSettings = {
  minDelay: 5,
  maxDelay: 15,
  dailyLimit: 200,
  personalizeByName: true,
  smartSigns: false,
  invisibleChars: false,
  spintax: false,
};

export const getSettings = async (): Promise<CampaignSettings> => {
  try {
    const result = await chrome.storage.local.get("bulkplus_settings");
    return { ...DEFAULT_SETTINGS, ...result.bulkplus_settings };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = async (
  settings: CampaignSettings
): Promise<void> => {
  await chrome.storage.local.set({ bulkplus_settings: settings });
};

// --- Export Utilities ---

export const exportToCSV = (contacts: Contact[]): string => {
  const header = "Name,Phone,Group,Segments";
  const rows = contacts.map(
    (c) =>
      `"${c.name.replace(/"/g, '""')}","${c.phone}","${c.groupName || ""}","${c.segments.join("; ")}"`
  );
  return [header, ...rows].join("\n");
};

export const downloadFile = (
  content: string,
  filename: string,
  mimeType: string
): void => {
  const blob = new Blob(["\uFEFF" + content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
