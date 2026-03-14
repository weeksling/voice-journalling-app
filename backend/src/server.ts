import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import {
  JOURNAL_EXTRACTION_SYSTEM_PROMPT,
  JOURNAL_EXTRACTION_USER_PROMPT,
} from './prompts';

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const upload = multer({ dest: 'uploads/' });

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

/**
 * POST /transcribe
 * Receives an audio file (multipart), sends it to OpenAI Whisper,
 * and returns the transcript text.
 */
app.post('/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No audio file provided' });
      return;
    }

    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(req.file.path),
      model: 'whisper-1',
      response_format: 'text',
    });

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({ transcript: transcription });
  } catch (err) {
    console.error('Transcription error:', err);
    // Clean up uploaded file on error
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch {}
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Transcription failed',
    });
  }
});

/**
 * POST /process
 * Receives a transcript string, sends it to Claude for structured extraction,
 * and returns the parsed JSON result.
 */
app.post('/process', async (req, res) => {
  try {
    const { transcript } = req.body;
    if (!transcript || typeof transcript !== 'string') {
      res.status(400).json({ error: 'Missing transcript field' });
      return;
    }

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: JOURNAL_EXTRACTION_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: JOURNAL_EXTRACTION_USER_PROMPT(transcript),
        },
      ],
    });

    // Extract the text content from Claude's response
    const textBlock = message.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('No text response from Claude');
    }

    // Parse the JSON response
    const result = JSON.parse(textBlock.text);
    res.json(result);
  } catch (err) {
    console.error('Processing error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Processing failed',
    });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Voice Journal backend running on port ${PORT}`);
});
