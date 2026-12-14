// Conversations, kept on the device that made them.
//
// A finished chat is stored as two keys: a small record in the index
// (`tinymodel.conversations`) and its message body in
// `tinymodel.conversation.<id>`. Deleting a chat removes both, so "delete"
// never leaves an orphaned transcript behind. Nothing here is sent anywhere;
// these keys are written only when local history is on.

export type ConversationRole = 'user' | 'assistant';

export interface StoredMessage {
  role: ConversationRole;
  text: string;
}

export interface ConversationRecord {
  id: string;
  title: string;
  model: string;
  createdAt: number;
  updatedAt: number;
}

export interface ConversationGroup {
  label: string;
  records: ConversationRecord[];
}

export const CONVERSATIONS_KEY = 'tinymodel.conversations';
export const CONVERSATION_PREFIX = 'tinymodel.conversation.';
export const CONVERSATION_LIMIT = 40;

const MESSAGE_LIMIT = 40;
const TITLE_LIMIT = 52;

export function conversationKey(id: string): string {
  return `${CONVERSATION_PREFIX}${id}`;
}

function store(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function cleanTitle(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, TITLE_LIMIT);
}

function makeId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Older browsers: fall through to a timestamp id.
  }
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** The first thing the person typed, or a neutral label. */
export function deriveTitle(messages: StoredMessage[]): string {
  const first = messages.find((message) => message.role === 'user');
  return (first ? cleanTitle(first.text) : '') || 'New chat';
}

export function readRecords(): ConversationRecord[] {
  const storage = store();
  if (!storage) return [];
  try {
    const raw = storage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const records: ConversationRecord[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const value = entry as Partial<ConversationRecord>;
      if (typeof value.id !== 'string' || value.id.length === 0) continue;
      records.push({
        id: value.id,
        title: typeof value.title === 'string' && value.title ? value.title : 'New chat',
        model: typeof value.model === 'string' ? value.model : '',
        createdAt: Number(value.createdAt) || 0,
        updatedAt: Number(value.updatedAt) || 0,
      });
    }
    return records.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function writeRecords(records: ConversationRecord[]): void {
  try {
    store()?.setItem(CONVERSATIONS_KEY, JSON.stringify(records));
  } catch {
    // Storage full or disabled: the rail simply shows what it can.
  }
}

export function readMessages(id: string): StoredMessage[] {
  const storage = store();
  if (!storage) return [];
  try {
    const raw = storage.getItem(conversationKey(id));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is StoredMessage =>
          Boolean(entry) &&
          typeof entry === 'object' &&
          ((entry as StoredMessage).role === 'user' ||
            (entry as StoredMessage).role === 'assistant') &&
          typeof (entry as StoredMessage).text === 'string',
      )
      .slice(-MESSAGE_LIMIT);
  } catch {
    return [];
  }
}

/**
 * Write a conversation and its messages. A new id is created when `id` is null
 * or no longer in the index. Returns the record that was written, or null when
 * there is nothing worth keeping.
 */
export function saveConversation(
  id: string | null,
  messages: StoredMessage[],
  model: string,
): ConversationRecord | null {
  const storage = store();
  if (!storage) return null;
  const trimmed = messages
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .map((message) => ({ role: message.role, text: String(message.text ?? '') }))
    .filter((message) => message.text.trim().length > 0)
    .slice(-MESSAGE_LIMIT);
  if (!trimmed.some((message) => message.role === 'user')) return null;

  const records = readRecords();
  const now = Date.now();
  let record = id ? records.find((entry) => entry.id === id) : undefined;
  if (!record) {
    record = {
      id: id ?? makeId(),
      title: deriveTitle(trimmed),
      model,
      createdAt: now,
      updatedAt: now,
    };
    records.push(record);
  } else {
    record.updatedAt = now;
    if (model) record.model = model;
  }

  try {
    storage.setItem(conversationKey(record.id), JSON.stringify(trimmed));
  } catch {
    return null;
  }

  const kept = records.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, CONVERSATION_LIMIT);
  for (const entry of records) {
    if (kept.includes(entry)) continue;
    try {
      storage.removeItem(conversationKey(entry.id));
    } catch {
      // Ignore a failed prune; the index still stops listing it.
    }
  }
  writeRecords(kept);
  return record;
}

export function renameConversation(id: string, title: string): void {
  const records = readRecords();
  const record = records.find((entry) => entry.id === id);
  if (!record) return;
  const next = cleanTitle(title);
  if (next) record.title = next;
  writeRecords(records);
}

/** Remove the index record and the message body together. */
export function deleteConversation(id: string): void {
  const storage = store();
  if (!storage) return;
  writeRecords(readRecords().filter((entry) => entry.id !== id));
  try {
    storage.removeItem(conversationKey(id));
  } catch {
    // Ignore: the record is gone, which is what the list shows.
  }
}

/** Remove every conversation key; used when local history is switched off. */
export function purgeConversations(): void {
  const storage = store();
  if (!storage) return;
  try {
    for (const key of Object.keys(storage)) {
      if (key === CONVERSATIONS_KEY || key.startsWith(CONVERSATION_PREFIX)) {
        storage.removeItem(key);
      }
    }
  } catch {
    // Ignore.
  }
}

/** Today / 7 days / Older, in that order. */
export function groupRecords(
  records: ConversationRecord[],
  now = Date.now(),
): ConversationGroup[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const today = start.getTime();
  const weekAgo = today - 6 * 24 * 60 * 60 * 1000;
  const groups: ConversationGroup[] = [
    { label: 'Today', records: [] },
    { label: '7 days', records: [] },
    { label: 'Older', records: [] },
  ];
  for (const record of records) {
    if (record.updatedAt >= today) groups[0].records.push(record);
    else if (record.updatedAt >= weekAgo) groups[1].records.push(record);
    else groups[2].records.push(record);
  }
  return groups.filter((group) => group.records.length > 0);
}
