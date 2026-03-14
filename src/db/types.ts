export type ProcessingStatus =
  | 'recording'
  | 'transcribing'
  | 'processing'
  | 'complete'
  | 'error';

export interface JournalEntry {
  id: string;
  createdAt: string;
  updatedAt: string;
  title: string | null;
  audioUri: string;
  transcript: string | null;
  journalEntry: string | null;
  summary: string | null;
  topics: string[];
  extractedTodos: string[];
  extractedFollowups: string[];
  extractedPeople: string[];
  extractedProjects: string[];
  extractedEvents: string[];
  processingStatus: ProcessingStatus;
  error: string | null;
}

/** The shape returned by the LLM processing call. */
export interface ProcessingResult {
  title: string;
  journalEntry: string;
  summary: string;
  topics: string[];
  todos: string[];
  followups: string[];
  people: string[];
  projects: string[];
  events: string[];
}
