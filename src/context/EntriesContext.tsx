import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { JournalEntry } from '../db/types';
import * as db from '../db/database';

interface EntriesContextValue {
  entries: JournalEntry[];
  loading: boolean;
  refresh: () => Promise<void>;
  getEntryById: (id: string) => JournalEntry | undefined;
  addEntry: (entry: JournalEntry) => void;
  updateEntryInState: (id: string, updates: Partial<JournalEntry>) => void;
  removeEntry: (id: string) => Promise<void>;
}

const EntriesContext = createContext<EntriesContextValue | null>(null);

export function EntriesProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const all = await db.getAllEntries();
    setEntries(all);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getEntryById = useCallback(
    (id: string) => entries.find((e) => e.id === id),
    [entries]
  );

  const addEntry = useCallback((entry: JournalEntry) => {
    setEntries((prev) => [entry, ...prev]);
  }, []);

  const updateEntryInState = useCallback(
    (id: string, updates: Partial<JournalEntry>) => {
      setEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...updates } : e))
      );
    },
    []
  );

  const removeEntry = useCallback(async (id: string) => {
    await db.deleteEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return (
    <EntriesContext.Provider
      value={{
        entries,
        loading,
        refresh,
        getEntryById,
        addEntry,
        updateEntryInState,
        removeEntry,
      }}
    >
      {children}
    </EntriesContext.Provider>
  );
}

export function useEntries() {
  const ctx = useContext(EntriesContext);
  if (!ctx) throw new Error('useEntries must be used within EntriesProvider');
  return ctx;
}
