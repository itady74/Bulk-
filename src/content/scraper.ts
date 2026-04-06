/**
 * Contact Scraping Engine
 * Extracts phone numbers and names from WhatsApp groups and chats.
 * Uses resilient DOM selectors and React Fiber node traversal.
 */

import type { Contact } from "../utils/types";
import { extractGroupContacts, extractChatListContacts } from "../utils/whatsapp-api";

/**
 * Attempt to extract contacts from React Fiber internal state.
 * This is more reliable than DOM scraping for getting phone numbers.
 */
const extractFromReactFiber = (): Contact[] => {
  const contacts: Contact[] = [];

  try {
    // Find React root and traverse fiber tree for participant data
    const appEl = document.getElementById("app");
    if (!appEl) return contacts;

    // Access React internal instance
    const fiberKey = Object.keys(appEl).find((key) =>
      key.startsWith("__reactFiber$") || key.startsWith("__reactInternalInstance$")
    );

    if (!fiberKey) return contacts;

    const fiber = (appEl as any)[fiberKey];
    if (!fiber) return contacts;

    // Walk the fiber tree looking for participant/contact data
    const visited = new Set<any>();
    const walk = (node: any, depth = 0): void => {
      if (!node || depth > 50 || visited.has(node)) return;
      visited.add(node);

      // Look for memoizedProps containing participant data
      const props = node.memoizedProps;
      if (props) {
        // Common patterns for contact data in WhatsApp React components
        if (props.contact && props.contact.id) {
          const c = props.contact;
          const phone = c.id?.split("@")[0] || "";
          if (phone && /^\d+$/.test(phone)) {
            contacts.push({
              id: `fiber-${Date.now()}-${Math.random().toString(36).slice(2)}`,
              phone: "+" + phone,
              name: c.pushname || c.name || c.shortName || phone,
              groupName: "",
              segments: [],
              extractedAt: Date.now(),
            });
          }
        }

        // Pattern for group participant lists
        if (props.participants && Array.isArray(props.participants)) {
          for (const p of props.participants) {
            const pPhone = p.id?.split("@")[0] || "";
            if (pPhone && /^\d+$/.test(pPhone)) {
              contacts.push({
                id: `fiber-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                phone: "+" + pPhone,
                name: p.pushname || p.name || p.shortName || pPhone,
                groupName: "",
                segments: [],
                extractedAt: Date.now(),
              });
            }
          }
        }
      }

      // Continue walking
      if (node.child) walk(node.child, depth + 1);
      if (node.sibling) walk(node.sibling, depth + 1);
    };

    walk(fiber);
  } catch {
    // Fiber extraction failed, fall back to DOM
  }

  return contacts;
};

/**
 * Main extraction function — combines multiple strategies.
 * Returns deduplicated contacts.
 */
export const scrapeContacts = async (
  mode: "group" | "chatlist" | "auto"
): Promise<Contact[]> => {
  let contacts: Contact[] = [];

  if (mode === "group" || mode === "auto") {
    // Try React Fiber first (most accurate for phone numbers)
    const fiberContacts = extractFromReactFiber();
    contacts.push(...fiberContacts);

    // Also try DOM extraction
    const domContacts = await extractGroupContacts();
    contacts.push(...domContacts);
  }

  if (mode === "chatlist" || mode === "auto") {
    const chatContacts = await extractChatListContacts();
    contacts.push(...chatContacts);
  }

  // Deduplicate by phone number
  const seen = new Map<string, Contact>();
  for (const contact of contacts) {
    const key = contact.phone || contact.name;
    if (!seen.has(key)) {
      seen.set(key, contact);
    } else {
      // Merge: prefer entry with more data
      const existing = seen.get(key)!;
      if (!existing.name && contact.name) existing.name = contact.name;
      if (!existing.phone && contact.phone) existing.phone = contact.phone;
      if (!existing.groupName && contact.groupName)
        existing.groupName = contact.groupName;
    }
  }

  return Array.from(seen.values());
};
