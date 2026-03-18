const mockExecAsync = jest.fn().mockResolvedValue(undefined);
const mockRunAsync = jest.fn().mockResolvedValue({ changes: 1 });
const mockGetFirstAsync = jest.fn().mockResolvedValue(null);
const mockGetAllAsync = jest.fn().mockResolvedValue([]);

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn().mockResolvedValue({
    execAsync: mockExecAsync,
    runAsync: mockRunAsync,
    getFirstAsync: mockGetFirstAsync,
    getAllAsync: mockGetAllAsync,
  }),
}));

jest.mock('uuid', () => ({
  v4: jest.fn().mockReturnValue('mock-uuid-1234'),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createEntry, getAllEntries, getEntry, deleteEntry } = require('../../db/database');

describe('database', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockExecAsync.mockResolvedValue(undefined);
    mockRunAsync.mockResolvedValue({ changes: 1 });
    mockGetFirstAsync.mockResolvedValue(null);
    mockGetAllAsync.mockResolvedValue([]);
  });

  describe('createEntry', () => {
    it('inserts a new entry and returns it', async () => {
      const entry = await createEntry('file:///test/audio.m4a');

      expect(entry.id).toBe('mock-uuid-1234');
      expect(entry.audioUri).toBe('file:///test/audio.m4a');
      expect(entry.processingStatus).toBe('transcribing');
      expect(entry.transcript).toBeNull();
      expect(entry.title).toBeNull();
      expect(entry.topics).toEqual([]);
    });
  });

  describe('getAllEntries', () => {
    it('returns parsed entries from database rows', async () => {
      mockGetAllAsync.mockResolvedValueOnce([
        {
          id: 'entry-1',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          title: 'Test',
          audioUri: 'file:///audio.m4a',
          transcript: 'Hello',
          journalEntry: 'Dear diary...',
          summary: 'A test',
          topics: '["coding","testing"]',
          extractedTodos: '["Write tests"]',
          extractedFollowups: '[]',
          extractedPeople: '["Alice"]',
          extractedProjects: '[]',
          extractedEvents: '[]',
          processingStatus: 'complete',
          error: null,
        },
      ]);

      const entries = await getAllEntries();
      expect(entries).toHaveLength(1);
      expect(entries[0].title).toBe('Test');
      expect(entries[0].topics).toEqual(['coding', 'testing']);
      expect(entries[0].extractedTodos).toEqual(['Write tests']);
      expect(entries[0].extractedPeople).toEqual(['Alice']);
    });

    it('returns empty array when no entries', async () => {
      mockGetAllAsync.mockResolvedValueOnce([]);
      const entries = await getAllEntries();
      expect(entries).toEqual([]);
    });
  });

  describe('getEntry', () => {
    it('returns null when entry not found', async () => {
      mockGetFirstAsync.mockResolvedValueOnce(null);
      const entry = await getEntry('nonexistent');
      expect(entry).toBeNull();
    });

    it('returns parsed entry when found', async () => {
      mockGetFirstAsync.mockResolvedValueOnce({
        id: 'entry-1',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        title: null,
        audioUri: 'file:///audio.m4a',
        transcript: null,
        journalEntry: null,
        summary: null,
        topics: '[]',
        extractedTodos: '[]',
        extractedFollowups: '[]',
        extractedPeople: '[]',
        extractedProjects: '[]',
        extractedEvents: '[]',
        processingStatus: 'transcribing',
        error: null,
      });

      const entry = await getEntry('entry-1');
      expect(entry).not.toBeNull();
      expect(entry!.id).toBe('entry-1');
      expect(entry!.processingStatus).toBe('transcribing');
    });
  });

  describe('deleteEntry', () => {
    it('deletes the entry from database', async () => {
      await deleteEntry('entry-1');
      expect(mockRunAsync).toHaveBeenCalledWith(
        'DELETE FROM entries WHERE id = ?',
        'entry-1'
      );
    });
  });
});
