import { runPipeline, retryPipeline } from '../../services/pipeline';
import * as db from '../../db/database';
import * as api from '../../services/api';
import { JournalEntry } from '../../db/types';

jest.mock('../../db/database');
jest.mock('../../services/api');

const mockDb = db as jest.Mocked<typeof db>;
const mockApi = api as jest.Mocked<typeof api>;

const mockProcessingResult = {
  title: 'Test Entry',
  journalEntry: 'Processed journal content',
  summary: 'A test summary',
  topics: ['testing'],
  todos: ['Write more tests'],
  followups: [],
  people: ['Alice'],
  projects: ['Voice Journal'],
  events: [],
};

const mockEntry: JournalEntry = {
  id: 'test-id-123',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  title: null,
  audioUri: 'file:///test/recording.m4a',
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

describe('runPipeline', () => {
  const onUpdate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.createEntry.mockResolvedValue(mockEntry);
    mockDb.updateEntry.mockResolvedValue(undefined);
    mockApi.transcribeAudio.mockResolvedValue('Hello, this is a test transcript.');
    mockApi.processTranscript.mockResolvedValue(mockProcessingResult);
  });

  it('creates an entry and runs the full pipeline', async () => {
    const result = await runPipeline('file:///test/recording.m4a', onUpdate);

    expect(mockDb.createEntry).toHaveBeenCalledWith('file:///test/recording.m4a');
    expect(mockApi.transcribeAudio).toHaveBeenCalledWith('file:///test/recording.m4a');
    expect(mockApi.processTranscript).toHaveBeenCalledWith('Hello, this is a test transcript.');
    expect(result.title).toBe('Test Entry');
    expect(result.processingStatus).toBe('complete');
  });

  it('calls onUpdate after each step', async () => {
    await runPipeline('file:///test/recording.m4a', onUpdate);

    // Called 3 times: after create, after transcribe, after process
    expect(onUpdate).toHaveBeenCalledTimes(3);
    expect(onUpdate).toHaveBeenNthCalledWith(1, 'test-id-123', mockEntry);
    expect(onUpdate).toHaveBeenNthCalledWith(2, 'test-id-123', expect.objectContaining({
      transcript: 'Hello, this is a test transcript.',
      processingStatus: 'processing',
    }));
    expect(onUpdate).toHaveBeenNthCalledWith(3, 'test-id-123', expect.objectContaining({
      processingStatus: 'complete',
    }));
  });

  it('handles transcription errors gracefully', async () => {
    mockApi.transcribeAudio.mockRejectedValue(new Error('Network error'));

    await expect(runPipeline('file:///test/recording.m4a', onUpdate)).rejects.toThrow('Network error');
    expect(mockDb.updateEntry).toHaveBeenCalledWith('test-id-123', expect.objectContaining({
      processingStatus: 'error',
      error: 'Network error',
    }));
  });

  it('handles processing errors gracefully', async () => {
    mockApi.processTranscript.mockRejectedValue(new Error('LLM unavailable'));

    await expect(runPipeline('file:///test/recording.m4a', onUpdate)).rejects.toThrow('LLM unavailable');
    expect(mockDb.updateEntry).toHaveBeenLastCalledWith('test-id-123', expect.objectContaining({
      processingStatus: 'error',
      error: 'LLM unavailable',
    }));
  });
});

describe('retryPipeline', () => {
  const onUpdate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.updateEntry.mockResolvedValue(undefined);
    mockApi.transcribeAudio.mockResolvedValue('Re-transcribed text');
    mockApi.processTranscript.mockResolvedValue(mockProcessingResult);
  });

  it('skips transcription if transcript already exists', async () => {
    const entryWithTranscript = { ...mockEntry, transcript: 'Existing transcript' };
    await retryPipeline(entryWithTranscript, onUpdate);

    expect(mockApi.transcribeAudio).not.toHaveBeenCalled();
    expect(mockApi.processTranscript).toHaveBeenCalledWith('Existing transcript');
  });

  it('re-transcribes if no transcript exists', async () => {
    await retryPipeline(mockEntry, onUpdate);

    expect(mockApi.transcribeAudio).toHaveBeenCalledWith(mockEntry.audioUri);
    expect(mockApi.processTranscript).toHaveBeenCalledWith('Re-transcribed text');
  });
});
