import Constants from 'expo-constants';
import { ProcessingResult } from '../db/types';

const API_URL = Constants.expoConfig?.extra?.apiUrl || 'http://localhost:3001';

/**
 * Sends audio file to backend for transcription via Whisper.
 * Uses React Native's FormData which handles file:// URIs natively.
 */
export async function transcribeAudio(audioUri: string): Promise<string> {
  const formData = new FormData();
  // React Native's FormData accepts this shape for file uploads
  formData.append('audio', {
    uri: audioUri,
    type: 'audio/m4a',
    name: 'recording.m4a',
  } as unknown as Blob);

  const response = await fetch(`${API_URL}/transcribe`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Transcription failed (${response.status}): ${text}`);
  }

  const data = await response.json();
  return data.transcript;
}

/**
 * Sends transcript to backend for LLM processing.
 * Returns structured extraction result.
 */
export async function processTranscript(
  transcript: string
): Promise<ProcessingResult> {
  const response = await fetch(`${API_URL}/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Processing failed (${response.status}): ${text}`);
  }

  return response.json();
}
