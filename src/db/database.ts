import * as SQLite from 'expo-sqlite';
import { JournalEntry, ProcessingStatus } from './types';
import { v4 as uuid } from 'uuid';

let db: SQLite.SQLiteDatabase;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('voice-journal.db');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS entries (
        id TEXT PRIMARY KEY NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        title TEXT,
        audioUri TEXT NOT NULL,
        transcript TEXT,
        journalEntry TEXT,
        summary TEXT,
        topics TEXT DEFAULT '[]',
        extractedTodos TEXT DEFAULT '[]',
        extractedFollowups TEXT DEFAULT '[]',
        extractedPeople TEXT DEFAULT '[]',
        extractedProjects TEXT DEFAULT '[]',
        extractedEvents TEXT DEFAULT '[]',
        processingStatus TEXT NOT NULL DEFAULT 'recording',
        error TEXT
      );
    `);
  }
  return db;
}

function parseJSON(val: string | null): string[] {
  if (!val) return [];
  try {
    return JSON.parse(val);
  } catch {
    return [];
  }
}

function rowToEntry(row: Record<string, unknown>): JournalEntry {
  return {
    id: row.id as string,
    createdAt: row.createdAt as string,
    updatedAt: row.updatedAt as string,
    title: row.title as string | null,
    audioUri: row.audioUri as string,
    transcript: row.transcript as string | null,
    journalEntry: row.journalEntry as string | null,
    summary: row.summary as string | null,
    topics: parseJSON(row.topics as string | null),
    extractedTodos: parseJSON(row.extractedTodos as string | null),
    extractedFollowups: parseJSON(row.extractedFollowups as string | null),
    extractedPeople: parseJSON(row.extractedPeople as string | null),
    extractedProjects: parseJSON(row.extractedProjects as string | null),
    extractedEvents: parseJSON(row.extractedEvents as string | null),
    processingStatus: row.processingStatus as ProcessingStatus,
    error: row.error as string | null,
  };
}

export async function createEntry(audioUri: string): Promise<JournalEntry> {
  const database = await getDatabase();
  const now = new Date().toISOString();
  const id = uuid();

  await database.runAsync(
    `INSERT INTO entries (id, createdAt, updatedAt, audioUri, processingStatus)
     VALUES (?, ?, ?, ?, ?)`,
    id, now, now, audioUri, 'transcribing'
  );

  return {
    id,
    createdAt: now,
    updatedAt: now,
    title: null,
    audioUri,
    transcript: null,
    journalEntry: null,
    summary: null,
    topics: [],
    extractedTodos: [],
    extractedFollowups: [],
    extractedPeople: [],
    extractedProjects: [],
    extractedEvents: [],
    processingStatus: 'transcribing',
    error: null,
  };
}

export async function updateEntry(
  id: string,
  updates: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>
): Promise<void> {
  const database = await getDatabase();
  const sets: string[] = ['updatedAt = ?'];
  const values: (string | number | null)[] = [new Date().toISOString()];

  const fieldMap: Record<string, string> = {
    title: 'title',
    audioUri: 'audioUri',
    transcript: 'transcript',
    journalEntry: 'journalEntry',
    summary: 'summary',
    processingStatus: 'processingStatus',
    error: 'error',
  };

  const jsonFields = [
    'topics', 'extractedTodos', 'extractedFollowups',
    'extractedPeople', 'extractedProjects', 'extractedEvents',
  ] as const;

  for (const [key, col] of Object.entries(fieldMap)) {
    if (key in updates) {
      sets.push(`${col} = ?`);
      values.push((updates as Record<string, string | null>)[key]);
    }
  }

  for (const key of jsonFields) {
    if (key in updates) {
      sets.push(`${key} = ?`);
      values.push(JSON.stringify((updates as Record<string, unknown>)[key]));
    }
  }

  values.push(id);
  await database.runAsync(
    `UPDATE entries SET ${sets.join(', ')} WHERE id = ?`,
    ...values
  );
}

export async function getEntry(id: string): Promise<JournalEntry | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync(
    'SELECT * FROM entries WHERE id = ?',
    id
  );
  return row ? rowToEntry(row as Record<string, unknown>) : null;
}

export async function getAllEntries(): Promise<JournalEntry[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync(
    'SELECT * FROM entries ORDER BY createdAt DESC'
  );
  return (rows as Record<string, unknown>[]).map(rowToEntry);
}

export async function deleteEntry(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM entries WHERE id = ?', id);
}
