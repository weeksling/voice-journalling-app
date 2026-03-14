import { JournalEntry } from '../db/types';
import * as db from '../db/database';
import { transcribeAudio, processTranscript } from './api';

type StatusCallback = (id: string, updates: Partial<JournalEntry>) => void;

/**
 * Runs the full processing pipeline for a recorded audio file.
 *
 * Flow: create entry → transcribe → LLM process → save
 *
 * Each step saves its output to the database before proceeding,
 * so partial results are preserved if later steps fail.
 *
 * @param audioUri - local file URI of the recorded audio
 * @param onUpdate - callback fired after each step so UI can update
 * @returns the completed journal entry
 */
export async function runPipeline(
  audioUri: string,
  onUpdate: StatusCallback
): Promise<JournalEntry> {
  // Step 1: Create the entry in the database
  const entry = await db.createEntry(audioUri);
  onUpdate(entry.id, entry);

  try {
    // Step 2: Transcribe the audio
    const transcript = await transcribeAudio(audioUri);
    await db.updateEntry(entry.id, {
      transcript,
      processingStatus: 'processing',
    });
    onUpdate(entry.id, { transcript, processingStatus: 'processing' });

    // Step 3: Process the transcript with LLM
    const result = await processTranscript(transcript);
    const updates: Partial<JournalEntry> = {
      title: result.title,
      journalEntry: result.journalEntry,
      summary: result.summary,
      topics: result.topics,
      extractedTodos: result.todos,
      extractedFollowups: result.followups,
      extractedPeople: result.people,
      extractedProjects: result.projects,
      extractedEvents: result.events,
      processingStatus: 'complete',
      error: null,
    };

    await db.updateEntry(entry.id, updates);
    onUpdate(entry.id, updates);

    return { ...entry, transcript, ...updates } as JournalEntry;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    await db.updateEntry(entry.id, {
      processingStatus: 'error',
      error: errorMessage,
    });
    onUpdate(entry.id, { processingStatus: 'error', error: errorMessage });
    throw err;
  }
}

/**
 * Retries processing for an entry that failed.
 * If the entry already has a transcript, skips transcription.
 */
export async function retryPipeline(
  entry: JournalEntry,
  onUpdate: StatusCallback
): Promise<JournalEntry> {
  try {
    let transcript = entry.transcript;

    if (!transcript) {
      // Need to re-transcribe
      await db.updateEntry(entry.id, {
        processingStatus: 'transcribing',
        error: null,
      });
      onUpdate(entry.id, { processingStatus: 'transcribing', error: null });

      transcript = await transcribeAudio(entry.audioUri);
      await db.updateEntry(entry.id, {
        transcript,
        processingStatus: 'processing',
      });
      onUpdate(entry.id, { transcript, processingStatus: 'processing' });
    } else {
      // Already have transcript, just re-process
      await db.updateEntry(entry.id, {
        processingStatus: 'processing',
        error: null,
      });
      onUpdate(entry.id, { processingStatus: 'processing', error: null });
    }

    const result = await processTranscript(transcript);
    const updates: Partial<JournalEntry> = {
      title: result.title,
      journalEntry: result.journalEntry,
      summary: result.summary,
      topics: result.topics,
      extractedTodos: result.todos,
      extractedFollowups: result.followups,
      extractedPeople: result.people,
      extractedProjects: result.projects,
      extractedEvents: result.events,
      processingStatus: 'complete',
      error: null,
    };

    await db.updateEntry(entry.id, updates);
    onUpdate(entry.id, updates);

    return { ...entry, transcript, ...updates } as JournalEntry;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    await db.updateEntry(entry.id, {
      processingStatus: 'error',
      error: errorMessage,
    });
    onUpdate(entry.id, { processingStatus: 'error', error: errorMessage });
    throw err;
  }
}
