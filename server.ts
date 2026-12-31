import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client (API key stays strictly on the server)
function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface IncomingMediaItem {
  id: string;
  fileName: string;
  mediaType: 'image' | 'video';
  caption?: string;
  dateLabel?: string;
  location?: string;
  tags?: string[];
  durationSec?: number;
  width?: number;
  height?: number;
  thumbnailDataUrl?: string;
}

interface IncomingSceneItem {
  id: string;
  sceneType: string;
  chapterLabel?: string;
  title: string;
  subtitle?: string;
}

interface IncomingMemoryItem {
  id: string;
  title: string;
  dateLabel: string;
  location?: string;
  customLabel?: string;
}

interface AiAssignment {
  mediaId: string;
  sceneIds: string[];
  memoryIds: string[];
  location: string;
  caption: string;
  dateLabel: string;
  tags: string[];
  reason: string;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  // Cap individual inline thumbnails at ~600KB base64 to keep payloads fast
  if (match[2].length > 820_000) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  return { mimeType, data: match[2] };
}

async function runOrganizeWithRetry(
  ai: GoogleGenAI,
  params: Parameters<typeof ai.interactions.create>[0]
) {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.interactions.create(params);
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /\b(429|500|502|503|504|timeout|overloaded)\b/i.test(msg);
      if (!isTransient || attempt === 1) throw err;
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastErr;
}

const app = express();
app.use(express.json({ limit: '15mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Server-side Gemini AI Media Organizer
app.post('/api/ai/organize-media', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      media?: IncomingMediaItem[];
      scenes?: IncomingSceneItem[];
      memories?: IncomingMemoryItem[];
    };

    const media = Array.isArray(body?.media) ? body.media.slice(0, 40) : [];
    const scenes = Array.isArray(body?.scenes) ? body.scenes.slice(0, 30) : [];
    const memories = Array.isArray(body?.memories) ? body.memories.slice(0, 40) : [];

    if (media.length === 0) {
      res.status(400).json({ error: 'No media items found to organize. Upload some photos or videos first.' });
      return;
    }

    const ai = createGeminiClient();

    const validMediaIds = new Set(media.map((m) => String(m.id)));
    const validSceneIds = new Set(scenes.map((s) => String(s.id)));
    const validMemoryIds = new Set(memories.map((m) => String(m.id)));

    const sceneSummary = scenes
      .map((s) => `- ID: "${s.id}" | Type: ${s.sceneType} | Chapter: ${s.chapterLabel || ''} | Title: "${s.title}" | Subtitle: "${s.subtitle || ''}"`)
      .join('\n');

    const memorySummary = memories
      .map((m) => `- ID: "${m.id}" | Label: "${m.customLabel || ''}" | Date: "${m.dateLabel}" | Title: "${m.title}" | Location: "${m.location || ''}"`)
      .join('\n');

    // Build multimodal input array so Gemini actually sees image thumbnails
    const inputBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
    > = [];

    inputBlocks.push({
      type: 'text',
      text: [
        'You are the creative film editor & archivist for a romantic New Year 2027 love-story website called "Our Little Universe" for Ashu.',
        '',
        'AVAILABLE SCENES (only use these exact scene IDs):',
        sceneSummary || '(none)',
        '',
        'AVAILABLE TIMELINE MEMORIES (only use these exact memory IDs):',
        memorySummary || '(none)',
        '',
        'KNOWN REAL LOCATIONS (prefer exact city names when relevant):',
        '- Islamabad (12 Aug 2026 first visit, city lights, Margalla hills, cafes, night drives)',
        '- Bahawalnagar (1st–4th, 6th, 7th meetups in Nov–Dec 2025, cozy dates, hometown warmth)',
        '- Bahawalpur (16–18 Nov 2025 trip, heritage palaces/architecture, outings)',
        '- Murree (mountains, pine trees, fog, cold breeze, scenic hills, road trip)',
        '',
        'RULES:',
        '1. Assign EVERY single media item below to at least 1 relevant sceneId (usually 1–2 scenes; put most memories/videos into memory_world AND also the best matching chapter like journeys, islamabad_visit, or first_meetings).',
        '2. Assign each media item to 0–1 best matching memoryId when it fits a meetup/trip/city milestone (spread them gracefully instead of stacking all on one meetup).',
        '3. Choose a clean `location` string (Islamabad, Bahawalnagar, Bahawalpur, or Murree — keep existing location if already set and accurate).',
        '4. Write a short, warm, natural romantic `caption` (max 10 words, no hashtags, keep existing good caption if already written).',
        '5. Add 2–4 short lowercase `tags` (e.g., ["murree", "mountains", "trip"]).',
        '6. Do NOT invent fake dates. Only set `dateLabel` if clearly hinted by existing metadata or filename (otherwise return empty string "").',
        '7. Return concise `reason` explaining why you placed each photo/video there.',
        '8. Use ONLY exact IDs provided above.',
        '',
        `MEDIA ITEMS TO ORGANIZE (${media.length} total):`,
      ].join('\n'),
    });

    for (let i = 0; i < media.length; i++) {
      const m = media[i];
      const metaLine = [
        `#${i + 1} ID: "${m.id}"`,
        `Type: ${m.mediaType}`,
        `File: "${m.fileName}"`,
        m.caption ? `Caption: "${m.caption}"` : '',
        m.dateLabel ? `Date: "${m.dateLabel}"` : '',
        m.location ? `Location: "${m.location}"` : '',
        m.tags?.length ? `Tags: [${m.tags.join(', ')}]` : '',
        m.width && m.height ? `Size: ${m.width}x${m.height}` : '',
        m.durationSec ? `Duration: ${m.durationSec}s` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      inputBlocks.push({ type: 'text', text: metaLine });

      if (m.mediaType === 'image' && typeof m.thumbnailDataUrl === 'string') {
        const parsed = parseDataUrl(m.thumbnailDataUrl);
        if (parsed) {
          inputBlocks.push({
            type: 'image',
            mime_type: parsed.mimeType,
            data: parsed.data,
          });
        }
      }
    }

    const interaction = await runOrganizeWithRetry(ai, {
      model: 'gemini-helium',
      system_instruction:
        'You are a careful, romantic film curator. Output only valid JSON matching the schema. Respect real story dates and never invent dates.',
      input: inputBlocks,
      store: false,
      stream: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            assignments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  mediaId: { type: 'string' },
                  sceneIds: { type: 'array', items: { type: 'string' } },
                  memoryIds: { type: 'array', items: { type: 'string' } },
                  location: { type: 'string' },
                  caption: { type: 'string' },
                  dateLabel: { type: 'string' },
                  tags: { type: 'array', items: { type: 'string' } },
                  reason: { type: 'string' },
                },
                required: [
                  'mediaId',
                  'sceneIds',
                  'memoryIds',
                  'location',
                  'caption',
                  'dateLabel',
                  'tags',
                  'reason',
                ],
              },
            },
          },
          required: ['summary', 'assignments'],
        },
      },
    });

    const rawText = 'output_text' in interaction ? interaction.output_text?.trim() || '' : '';
    if (!rawText) {
      throw new Error('AI returned an empty response. Please try again.');
    }

    const parsed = JSON.parse(rawText) as { summary?: string; assignments?: AiAssignment[] };
    const safeAssignments: AiAssignment[] = (Array.isArray(parsed.assignments) ? parsed.assignments : [])
      .filter((a) => validMediaIds.has(String(a.mediaId)))
      .map((a) => ({
        mediaId: String(a.mediaId),
        sceneIds: (Array.isArray(a.sceneIds) ? a.sceneIds : [])
          .map(String)
          .filter((id) => validSceneIds.has(id)),
        memoryIds: (Array.isArray(a.memoryIds) ? a.memoryIds : [])
          .map(String)
          .filter((id) => validMemoryIds.has(id)),
        location: String(a.location || '').slice(0, 100),
        caption: String(a.caption || '').slice(0, 200),
        dateLabel: String(a.dateLabel || '').slice(0, 80),
        tags: (Array.isArray(a.tags) ? a.tags : [])
          .map((t) => String(t).trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 8),
        reason: String(a.reason || '').slice(0, 240),
      }));

    res.json({
      summary:
        String(parsed.summary || '').trim() ||
        `Organized ${safeAssignments.length} media item${safeAssignments.length === 1 ? '' : 's'} across scenes, map cities, and timeline memories.`,
      assignments: safeAssignments,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI organization failed.';
    const status = /GEMINI_API_KEY|API_KEY_INVALID/i.test(message) ? 400 : 500;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Our Little Universe server listening on http://localhost:${PORT}`);
  });
}

void startServer();
