import { ENV_CONFIG, isSupabaseConfigured } from '../lib/envConfig.ts';
import {
  buildDefaultPublicPayload,
  BUNDLED_ROMANTIC_AUDIO_TITLE,
  BUNDLED_ROMANTIC_AUDIO_URL,
  createDefaultAudioTracks,
  createDefaultCollections,
  createDefaultMemories,
  createDefaultProject,
  createDefaultScenes,
} from '../lib/defaultData.ts';
import { DEFAULT_LOVE_REASONS } from '../lib/defaultReasons.ts';
import {
  deleteLocalMediaBlob,
  isSafeMediaUrl,
  saveLocalMediaBlob,
} from '../lib/localMediaStore.ts';
import { supabase } from '../lib/supabase.ts';
import type {
  AdminUserSession,
  AudioTrackDoc,
  BackupExportFile,
  BucketItemDoc,
  CollectionDoc,
  LetterConfig,
  LoveNotificationDoc,
  LoveReasonDoc,
  MediaAssetDoc,
  MemoryDoc,
  ProjectDoc,
  ProjectVersionDoc,
  PublicPublishedPayload,
  QuizQuestionDoc,
  SceneDoc,
  TimeCapsuleDoc,
} from '../types/universe.ts';

export const DEFAULT_PROJECT_ID = 'main';
const LOCAL_WORKSPACE_KEY = 'our_little_universe_local_workspace_v2';

export interface FullWorkspaceData {
  project: ProjectDoc;
  scenes: SceneDoc[];
  memories: MemoryDoc[];
  collections: CollectionDoc[];
  media: MediaAssetDoc[];
  audioTracks: AudioTrackDoc[];
  versions: ProjectVersionDoc[];
}

export function sanitizeId(raw: string, prefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return cleaned.length > 0 ? cleaned : `${prefix}_${Date.now()}`;
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}_${Date.now().toString(36)}_${rand}`, prefix);
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}

// --- Row mappers (snake_case <-> camelCase) ---
function mapSceneRow(r: Record<string, unknown>): SceneDoc {
  return {
    id: String(r.id),
    projectId: DEFAULT_PROJECT_ID,
    sceneType: (r.scene_type as SceneDoc['sceneType']) || 'custom',
    chapterLabel: String(r.chapter_label || ''),
    title: String(r.title || ''),
    subtitle: String(r.subtitle || ''),
    lines: Array.isArray(r.lines) ? r.lines.map(String) : [],
    bodyText: String(r.body_text || ''),
    alignment: (r.alignment as SceneDoc['alignment']) || 'center',
    backgroundColor: String(r.background_color || '#08050d'),
    backgroundUrl: String(r.background_url || ''),
    backgroundType: (r.background_type as SceneDoc['backgroundType']) || 'image',
    orderIndex: Number(r.order_index || 0),
    durationSec: Number(r.duration_sec || 14),
    transitionType: (r.transition_type as SceneDoc['transitionType']) || 'dissolve',
    transitionDurationSec: Number(r.transition_duration_sec || 1.2),
    animationPreset: (r.animation_preset as SceneDoc['animationPreset']) || 'gentle',
    textEntranceSec: Number(r.text_entrance_sec || 0.6),
    textExitSec: Number(r.text_exit_sec || 0.6),
    audioTrackId: String(r.audio_track_id || ''),
    audioVolume: Number(r.audio_volume ?? 0.45),
    enabled: r.enabled !== false,
    mediaIds: Array.isArray(r.media_ids) ? r.media_ids.map(String) : [],
    updatedAt: r.updated_at ? String(r.updated_at) : null,
  };
}

function sceneToRow(s: SceneDoc): Record<string, unknown> {
  return {
    id: s.id,
    scene_type: s.sceneType,
    chapter_label: s.chapterLabel,
    title: s.title,
    subtitle: s.subtitle,
    lines: s.lines || [],
    body_text: s.bodyText || '',
    alignment: s.alignment,
    background_color: s.backgroundColor,
    background_url: s.backgroundUrl,
    background_type: s.backgroundType,
    order_index: s.orderIndex,
    duration_sec: Math.max(2, Math.min(600, Number(s.durationSec) || 12)),
    transition_type: s.transitionType,
    transition_duration_sec: s.transitionDurationSec,
    animation_preset: s.animationPreset,
    text_entrance_sec: s.textEntranceSec,
    text_exit_sec: s.textExitSec,
    audio_track_id: s.audioTrackId || '',
    audio_volume: s.audioVolume ?? 0.45,
    enabled: s.enabled !== false,
    media_ids: s.mediaIds || [],
    updated_at: new Date().toISOString(),
  };
}

function mapMemoryRow(r: Record<string, unknown>): MemoryDoc {
  return {
    id: String(r.id),
    projectId: DEFAULT_PROJECT_ID,
    title: String(r.title || ''),
    dateLabel: String(r.date_label || ''),
    sortDate: String(r.sort_date || ''),
    yearKnown: Boolean(r.year_known),
    customLabel: String(r.custom_label || ''),
    location: String(r.location || ''),
    description: String(r.description || ''),
    orderIndex: Number(r.order_index || 0),
    highlightInMeetings: Boolean(r.highlight_in_meetings),
    mediaIds: Array.isArray(r.media_ids) ? r.media_ids.map(String) : [],
    updatedAt: r.updated_at ? String(r.updated_at) : null,
  };
}

function memoryToRow(m: MemoryDoc): Record<string, unknown> {
  return {
    id: m.id,
    title: m.title,
    date_label: m.dateLabel,
    sort_date: m.sortDate || '',
    year_known: Boolean(m.yearKnown),
    custom_label: m.customLabel || '',
    location: m.location || '',
    description: m.description || '',
    order_index: m.orderIndex,
    highlight_in_meetings: Boolean(m.highlightInMeetings),
    media_ids: m.mediaIds || [],
    updated_at: new Date().toISOString(),
  };
}

function mapCollectionRow(r: Record<string, unknown>): CollectionDoc {
  return {
    id: String(r.id),
    projectId: DEFAULT_PROJECT_ID,
    title: String(r.title || ''),
    description: String(r.description || ''),
    orderIndex: Number(r.order_index || 0),
    isDefault: Boolean(r.is_default),
    updatedAt: r.updated_at ? String(r.updated_at) : null,
  };
}

function mapMediaRow(r: Record<string, unknown>): MediaAssetDoc {
  return {
    id: String(r.id),
    projectId: DEFAULT_PROJECT_ID,
    fileName: String(r.file_name || ''),
    storagePath: String(r.storage_path || ''),
    url: String(r.url || ''),
    storageProvider: (r.storage_provider as MediaAssetDoc['storageProvider']) || 'supabase',
    mediaType: r.media_type === 'video' ? 'video' : 'image',
    mimeType: String(r.mime_type || 'image/jpeg'),
    sizeBytes: Number(r.size_bytes || 0),
    width: Number(r.width || 0),
    height: Number(r.height || 0),
    durationSec: Number(r.duration_sec || 0),
    caption: String(r.caption || ''),
    dateLabel: String(r.date_label || ''),
    location: String(r.location || ''),
    altText: String(r.alt_text || ''),
    focalX: Number(r.focal_x ?? 50),
    focalY: Number(r.focal_y ?? 50),
    displayMode: r.display_mode === 'contain' ? 'contain' : 'cover',
    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
    collectionIds: Array.isArray(r.collection_ids) ? r.collection_ids.map(String) : [],
    createdAt: r.created_at ? String(r.created_at) : null,
    updatedAt: r.updated_at ? String(r.updated_at) : null,
  };
}

function mapAudioRow(r: Record<string, unknown>): AudioTrackDoc {
  return {
    id: String(r.id),
    projectId: DEFAULT_PROJECT_ID,
    title: String(r.title || ''),
    category: (r.category as AudioTrackDoc['category']) || 'romantic-piano',
    url: String(r.url || ''),
    storagePath: String(r.storage_path || ''),
    storageProvider: (r.storage_provider as AudioTrackDoc['storageProvider']) || 'synthesized',
    mimeType: String(r.mime_type || 'audio/mpeg'),
    sizeBytes: Number(r.size_bytes || 0),
    durationSec: Number(r.duration_sec || 0),
    volume: Number(r.volume ?? 0.45),
    fadeInSec: Number(r.fade_in_sec ?? 2),
    fadeOutSec: Number(r.fade_out_sec ?? 2),
    startOffsetSec: Number(r.start_offset_sec ?? 0),
    endOffsetSec: Number(r.end_offset_sec ?? 0),
    loop: r.loop !== false,
    createdAt: r.created_at ? String(r.created_at) : null,
    updatedAt: r.updated_at ? String(r.updated_at) : null,
  };
}

// --- Local Preview Fallback Workspace ---
function loadLocalWorkspace(): FullWorkspaceData {
  try {
    const raw = localStorage.getItem(LOCAL_WORKSPACE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FullWorkspaceData;
      if (parsed?.project && Array.isArray(parsed?.scenes)) return parsed;
    }
  } catch {
    // Ignore storage issues
  }
  const fresh: FullWorkspaceData = {
    project: {
      ...createDefaultProject('local-admin', DEFAULT_PROJECT_ID),
      countdownLabel: ENV_CONFIG.countdownLabel,
      countdownTarget: ENV_CONFIG.countdownTarget,
      timeCapsuleDate: ENV_CONFIG.timeCapsuleDate,
      passcodeEnabled: ENV_CONFIG.enablePasscodeByDefault,
      passcodeHint: ENV_CONFIG.passcodeHint,
    },
    scenes: createDefaultScenes(DEFAULT_PROJECT_ID),
    memories: createDefaultMemories(DEFAULT_PROJECT_ID),
    collections: createDefaultCollections(DEFAULT_PROJECT_ID),
    media: [],
    audioTracks: createDefaultAudioTracks(DEFAULT_PROJECT_ID),
    versions: [],
  };
  saveLocalWorkspace(fresh);
  return fresh;
}

function saveLocalWorkspace(ws: FullWorkspaceData): void {
  try {
    localStorage.setItem(LOCAL_WORKSPACE_KEY, JSON.stringify(ws));
  } catch {
    // Ignore quota issues
  }
}

export function workspaceToPayload(ws: FullWorkspaceData): PublicPublishedPayload {
  return {
    title: ws.project.title,
    dedication: ws.project.dedication,
    status: ws.project.status === 'unpublished' ? 'unpublished' : 'published',
    versionNumber: ws.project.activeVersion || 1,
    relationshipStartDate: ws.project.relationshipStartDate,
    reducedMotionDefault: ws.project.reducedMotionDefault,
    autoAdvanceDefault: ws.project.autoAdvanceDefault,
    showEndScreen: ws.project.showEndScreen,
    filmGrainDefault: Boolean(ws.project.filmGrainDefault),
    passcodeEnabled: Boolean(ws.project.passcodeEnabled),
    passcodeHint: ws.project.passcodeHint || ENV_CONFIG.passcodeHint,
    countdownLabel: ws.project.countdownLabel || ENV_CONFIG.countdownLabel,
    countdownTarget: ws.project.countdownTarget || ENV_CONFIG.countdownTarget,
    timeCapsuleDate: ws.project.timeCapsuleDate || ENV_CONFIG.timeCapsuleDate,
    voiceNoteUrl: ws.project.voiceNoteUrl || '',
    voiceNoteTitle: ws.project.voiceNoteTitle || 'A Midnight Note for Ashu',
    scratchSecretText: ws.project.scratchSecretText || '',
    globalVoiceEnabled: ws.project.globalVoiceUrl?.trim()
      ? Boolean(ws.project.globalVoiceEnabled)
      : true,
    globalVoiceUrl: ws.project.globalVoiceUrl?.trim() || BUNDLED_ROMANTIC_AUDIO_URL,
    globalVoiceTitle: ws.project.globalVoiceUrl?.trim()
      ? ws.project.globalVoiceTitle || 'Our Story Voice'
      : BUNDLED_ROMANTIC_AUDIO_TITLE,
    globalVoiceStartSec: Number(ws.project.globalVoiceStartSec ?? 0),
    globalVoiceEndSec: Number(ws.project.globalVoiceEndSec ?? 0),
    globalVoiceVolume: Number(ws.project.globalVoiceVolume ?? 0.65),
    globalVoiceLoop: ws.project.globalVoiceLoop !== false,
    globalAudioTrackId: ws.project.globalAudioTrackId,
    globalAudioVolume: ws.project.globalAudioVolume,
    globalAudioCrossfadeMs: ws.project.globalAudioCrossfadeMs,
    letterConfig: ws.project.letterConfig,
    scenes: ws.scenes,
    memories: ws.memories,
    collections: ws.collections,
    media: ws.media,
    audioTracks: ws.audioTracks,
    publishedAt: ws.project.publishedAt || null,
  };
}

// --- Supabase Auth Helpers ---
export async function checkIsAdminUser(user: AdminUserSession | null): Promise<boolean> {
  if (!user) return false;
  if (!isSupabaseConfigured() || !supabase) {
    return user.email.toLowerCase() === ENV_CONFIG.adminEmail.toLowerCase();
  }
  const { data, error } = await supabase
    .from('admin_users')
    .select('email')
    .ilike('email', user.email)
    .maybeSingle();
  if (error) {
    console.warn('Admin verification check error:', error.message);
    return user.email.toLowerCase() === ENV_CONFIG.adminEmail.toLowerCase();
  }
  return Boolean(data);
}

// --- Public Site Load ---
export async function loadPublicPublishedSite(): Promise<{
  payload: PublicPublishedPayload;
  source: 'supabase' | 'local_preview';
}> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const [settingsRes, scenesRes, memRes, colRes, mediaRes, audioRes] = await Promise.all([
        supabase.from('site_settings').select('*').eq('id', 'main').maybeSingle(),
        supabase.from('scenes').select('*').order('order_index', { ascending: true }),
        supabase.from('memories').select('*').order('order_index', { ascending: true }),
        supabase.from('collections').select('*').order('order_index', { ascending: true }),
        supabase.from('media_assets').select('*').order('created_at', { ascending: false }),
        supabase.from('audio_tracks').select('*').order('created_at', { ascending: true }),
      ]);

      if (!settingsRes.error && settingsRes.data) {
        const s = settingsRes.data as Record<string, unknown>;
        const defaults = buildDefaultPublicPayload(DEFAULT_PROJECT_ID);
        return {
          source: 'supabase',
          payload: {
            title: String(s.title || defaults.title),
            dedication: String(s.dedication || defaults.dedication),
            status: s.status === 'unpublished' ? 'unpublished' : 'published',
            versionNumber: Number(s.version_number || 1),
            relationshipStartDate: String(s.relationship_start_date || ENV_CONFIG.storyStartDate),
            reducedMotionDefault: Boolean(s.reduced_motion_default),
            autoAdvanceDefault: Boolean(s.auto_advance_default),
            showEndScreen: s.show_end_screen !== false,
            filmGrainDefault: Boolean(s.film_grain_default),
            passcodeEnabled: Boolean(s.passcode_enabled ?? ENV_CONFIG.enablePasscodeByDefault),
            passcodeHint: String(s.passcode_hint || ENV_CONFIG.passcodeHint),
            countdownLabel: String(s.countdown_label || ENV_CONFIG.countdownLabel),
            countdownTarget: String(s.countdown_target || ENV_CONFIG.countdownTarget),
            timeCapsuleDate: String(s.time_capsule_date || ENV_CONFIG.timeCapsuleDate),
            voiceNoteUrl: String(s.voice_note_url || ''),
            voiceNoteTitle: String(s.voice_note_title || 'A Midnight Note for Ashu'),
            scratchSecretText: String(s.scratch_secret_text || ''),
            globalVoiceEnabled: String(s.global_voice_url || '').trim()
              ? Boolean(s.global_voice_enabled)
              : true,
            globalVoiceUrl: String(s.global_voice_url || '').trim() || BUNDLED_ROMANTIC_AUDIO_URL,
            globalVoiceTitle: String(s.global_voice_url || '').trim()
              ? String(s.global_voice_title || 'Our Story Voice')
              : BUNDLED_ROMANTIC_AUDIO_TITLE,
            globalVoiceStartSec: Number(s.global_voice_start_sec ?? 0),
            globalVoiceEndSec: Number(s.global_voice_end_sec ?? 0),
            globalVoiceVolume: Number(s.global_voice_volume ?? 0.65),
            globalVoiceLoop: s.global_voice_loop !== false,
            globalAudioTrackId: String(s.global_audio_track_id || defaults.globalAudioTrackId),
            globalAudioVolume: Number(s.global_audio_volume ?? 0.45),
            globalAudioCrossfadeMs: Number(s.global_audio_crossfade_ms ?? 1200),
            letterConfig: (s.letter_config as LetterConfig) || defaults.letterConfig,
            scenes: (scenesRes.data || []).map((r) => mapSceneRow(r as Record<string, unknown>)),
            memories: (memRes.data || []).map((r) => mapMemoryRow(r as Record<string, unknown>)),
            collections: (colRes.data || []).map((r) => mapCollectionRow(r as Record<string, unknown>)),
            media: (mediaRes.data || []).map((r) => mapMediaRow(r as Record<string, unknown>)),
            audioTracks: (audioRes.data || []).map((r) => mapAudioRow(r as Record<string, unknown>)),
            publishedAt: s.published_at ? String(s.published_at) : null,
          },
        };
      }
    } catch (err) {
      console.warn('Supabase read failed, using local fallback:', err);
    }
  }

  return {
    source: 'local_preview',
    payload: workspaceToPayload(loadLocalWorkspace()),
  };
}

// --- Admin Workspace Load ---
export async function loadWorkspace(projectId = DEFAULT_PROJECT_ID): Promise<FullWorkspaceData> {
  if (!isSupabaseConfigured() || !supabase) {
    return loadLocalWorkspace();
  }
  const [settingsRes, scenesRes, memRes, colRes, mediaRes, audioRes, versionsRes] = await Promise.all([
    supabase.from('site_settings').select('*').eq('id', 'main').maybeSingle(),
    supabase.from('scenes').select('*').order('order_index', { ascending: true }),
    supabase.from('memories').select('*').order('order_index', { ascending: true }),
    supabase.from('collections').select('*').order('order_index', { ascending: true }),
    supabase.from('media_assets').select('*').order('created_at', { ascending: false }),
    supabase.from('audio_tracks').select('*').order('created_at', { ascending: true }),
    supabase.from('site_versions').select('*').order('version_number', { ascending: false }).limit(20),
  ]);

  const s = (settingsRes.data || {}) as Record<string, unknown>;
  const defaults = createDefaultProject('', projectId);
  const project: ProjectDoc = {
    id: projectId,
    ownerId: 'admin',
    title: String(s.title || defaults.title),
    dedication: String(s.dedication || defaults.dedication),
    slug: 'our-little-universe',
    status: (s.status as ProjectDoc['status']) || 'published',
    activeVersion: Number(s.version_number || 1),
    relationshipStartDate: String(s.relationship_start_date || ENV_CONFIG.storyStartDate),
    reducedMotionDefault: Boolean(s.reduced_motion_default),
    autoAdvanceDefault: Boolean(s.auto_advance_default),
    showEndScreen: s.show_end_screen !== false,
    filmGrainDefault: Boolean(s.film_grain_default),
    passcodeEnabled: Boolean(s.passcode_enabled ?? ENV_CONFIG.enablePasscodeByDefault),
    passcodeHint: String(s.passcode_hint || ENV_CONFIG.passcodeHint),
    countdownLabel: String(s.countdown_label || ENV_CONFIG.countdownLabel),
    countdownTarget: String(s.countdown_target || ENV_CONFIG.countdownTarget),
    timeCapsuleDate: String(s.time_capsule_date || ENV_CONFIG.timeCapsuleDate),
    voiceNoteUrl: String(s.voice_note_url || ''),
    voiceNoteTitle: String(s.voice_note_title || 'A Midnight Note for Ashu'),
    scratchSecretText: String(s.scratch_secret_text || ''),
    globalVoiceEnabled: String(s.global_voice_url || '').trim()
      ? Boolean(s.global_voice_enabled)
      : true,
    globalVoiceUrl: String(s.global_voice_url || '').trim() || BUNDLED_ROMANTIC_AUDIO_URL,
    globalVoiceTitle: String(s.global_voice_url || '').trim()
      ? String(s.global_voice_title || 'Our Story Voice')
      : BUNDLED_ROMANTIC_AUDIO_TITLE,
    globalVoiceStartSec: Number(s.global_voice_start_sec ?? 0),
    globalVoiceEndSec: Number(s.global_voice_end_sec ?? 0),
    globalVoiceVolume: Number(s.global_voice_volume ?? 0.65),
    globalVoiceLoop: s.global_voice_loop !== false,
    globalAudioTrackId: String(s.global_audio_track_id || defaults.globalAudioTrackId),
    globalAudioVolume: Number(s.global_audio_volume ?? 0.45),
    globalAudioCrossfadeMs: Number(s.global_audio_crossfade_ms ?? 1200),
    letterConfig: (s.letter_config as LetterConfig) || defaults.letterConfig,
    publishedAt: s.published_at ? String(s.published_at) : null,
    updatedAt: s.updated_at ? String(s.updated_at) : null,
  };

  return {
    project,
    scenes: (scenesRes.data || []).map((r) => mapSceneRow(r as Record<string, unknown>)),
    memories: (memRes.data || []).map((r) => mapMemoryRow(r as Record<string, unknown>)),
    collections: (colRes.data || []).map((r) => mapCollectionRow(r as Record<string, unknown>)),
    media: (mediaRes.data || []).map((r) => mapMediaRow(r as Record<string, unknown>)),
    audioTracks: (audioRes.data || []).map((r) => mapAudioRow(r as Record<string, unknown>)),
    versions: (versionsRes.data || []).map((v) => {
      const x = v as Record<string, unknown>;
      return {
        id: String(x.id),
        projectId,
        versionNumber: Number(x.version_number || 1),
        label: String(x.label || ''),
        publishedBy: String(x.published_by || ''),
        snapshot: x.snapshot as PublicPublishedPayload,
        createdAt: x.created_at ? String(x.created_at) : null,
      };
    }),
  };
}

// --- Settings ---
export async function updateProjectSettings(
  _projectId: string,
  patch: Partial<Omit<ProjectDoc, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.project = { ...ws.project, ...patch, updatedAt: new Date().toISOString() };
    saveLocalWorkspace(ws);
    return;
  }
  const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.title !== undefined) dbPatch.title = patch.title;
  if (patch.dedication !== undefined) dbPatch.dedication = patch.dedication;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.relationshipStartDate !== undefined) dbPatch.relationship_start_date = patch.relationshipStartDate;
  if (patch.reducedMotionDefault !== undefined) dbPatch.reduced_motion_default = patch.reducedMotionDefault;
  if (patch.autoAdvanceDefault !== undefined) dbPatch.auto_advance_default = patch.autoAdvanceDefault;
  if (patch.showEndScreen !== undefined) dbPatch.show_end_screen = patch.showEndScreen;
  if (patch.filmGrainDefault !== undefined) dbPatch.film_grain_default = patch.filmGrainDefault;
  if (patch.passcodeEnabled !== undefined) dbPatch.passcode_enabled = patch.passcodeEnabled;
  if (patch.passcodeHint !== undefined) dbPatch.passcode_hint = patch.passcodeHint;
  if (patch.countdownLabel !== undefined) dbPatch.countdown_label = patch.countdownLabel;
  if (patch.countdownTarget !== undefined) dbPatch.countdown_target = patch.countdownTarget;
  if (patch.timeCapsuleDate !== undefined) dbPatch.time_capsule_date = patch.timeCapsuleDate;
  if (patch.voiceNoteUrl !== undefined) dbPatch.voice_note_url = patch.voiceNoteUrl;
  if (patch.voiceNoteTitle !== undefined) dbPatch.voice_note_title = patch.voiceNoteTitle;
  if (patch.scratchSecretText !== undefined) dbPatch.scratch_secret_text = patch.scratchSecretText;
  if (patch.globalVoiceEnabled !== undefined) dbPatch.global_voice_enabled = patch.globalVoiceEnabled;
  if (patch.globalVoiceUrl !== undefined) dbPatch.global_voice_url = patch.globalVoiceUrl;
  if (patch.globalVoiceTitle !== undefined) dbPatch.global_voice_title = patch.globalVoiceTitle;
  if (patch.globalVoiceStartSec !== undefined) dbPatch.global_voice_start_sec = Math.max(0, Number(patch.globalVoiceStartSec) || 0);
  if (patch.globalVoiceEndSec !== undefined) dbPatch.global_voice_end_sec = Math.max(0, Number(patch.globalVoiceEndSec) || 0);
  if (patch.globalVoiceVolume !== undefined) dbPatch.global_voice_volume = Math.max(0, Math.min(1, Number(patch.globalVoiceVolume ?? 0.75)));
  if (patch.globalVoiceLoop !== undefined) dbPatch.global_voice_loop = patch.globalVoiceLoop;
  if (patch.globalAudioTrackId !== undefined) dbPatch.global_audio_track_id = patch.globalAudioTrackId;
  if (patch.globalAudioVolume !== undefined) dbPatch.global_audio_volume = patch.globalAudioVolume;
  if (patch.globalAudioCrossfadeMs !== undefined) dbPatch.global_audio_crossfade_ms = patch.globalAudioCrossfadeMs;
  if (patch.letterConfig !== undefined) dbPatch.letter_config = patch.letterConfig;

  const { error } = await supabase.from('site_settings').update(dbPatch).eq('id', 'main');
  if (error) throw new Error(error.message);
}

// --- Scenes CRUD ---
export async function saveScene(scene: SceneDoc, isNew = false): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.scenes = isNew
      ? [...ws.scenes, scene]
      : ws.scenes.map((s) => (s.id === scene.id ? scene : s));
    saveLocalWorkspace(ws);
    return;
  }
  const { error } = await supabase.from('scenes').upsert(sceneToRow(scene));
  if (error) throw new Error(error.message);
}

export async function deleteScene(_projectId: string, sceneId: string): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.scenes = ws.scenes.filter((s) => s.id !== sceneId);
    saveLocalWorkspace(ws);
    return;
  }
  const { error } = await supabase.from('scenes').delete().eq('id', sceneId);
  if (error) throw new Error(error.message);
}

export async function reorderScenes(_projectId: string, orderedScenes: SceneDoc[]): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.scenes = orderedScenes.map((s, idx) => ({ ...s, orderIndex: idx }));
    saveLocalWorkspace(ws);
    return;
  }
  await Promise.all(
    orderedScenes.map((s, idx) => supabase!.from('scenes').update({ order_index: idx }).eq('id', s.id))
  );
}

// --- Memories CRUD ---
export async function saveMemory(memory: MemoryDoc, isNew = false): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.memories = isNew
      ? [...ws.memories, memory]
      : ws.memories.map((m) => (m.id === memory.id ? memory : m));
    saveLocalWorkspace(ws);
    return;
  }
  const { error } = await supabase.from('memories').upsert(memoryToRow(memory));
  if (error) throw new Error(error.message);
}

export async function deleteMemory(_projectId: string, memoryId: string): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.memories = ws.memories.filter((m) => m.id !== memoryId);
    saveLocalWorkspace(ws);
    return;
  }
  const { error } = await supabase.from('memories').delete().eq('id', memoryId);
  if (error) throw new Error(error.message);
}

export async function reorderMemories(_projectId: string, ordered: MemoryDoc[]): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.memories = ordered.map((m, idx) => ({ ...m, orderIndex: idx }));
    saveLocalWorkspace(ws);
    return;
  }
  await Promise.all(
    ordered.map((m, idx) => supabase!.from('memories').update({ order_index: idx }).eq('id', m.id))
  );
}

// --- Collections CRUD ---
export async function saveCollection(col: CollectionDoc, isNew = false): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.collections = isNew
      ? [...ws.collections, col]
      : ws.collections.map((c) => (c.id === col.id ? col : c));
    saveLocalWorkspace(ws);
    return;
  }
  const { error } = await supabase.from('collections').upsert({
    id: col.id,
    title: col.title,
    description: col.description,
    order_index: col.orderIndex,
    is_default: col.isDefault,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function deleteCollection(_projectId: string, collectionId: string): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.collections = ws.collections.filter((c) => c.id !== collectionId);
    saveLocalWorkspace(ws);
    return;
  }
  const { error } = await supabase.from('collections').delete().eq('id', collectionId);
  if (error) throw new Error(error.message);
}

// --- Media Upload (Supabase Storage first, IndexedDB local fallback) ---
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/x-m4a'];

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      resolve({ width: img.naturalWidth || 0, height: img.naturalHeight || 0 });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: 0, height: 0 });
    };
    img.src = url;
  });
}

function readMediaDuration(file: File, kind: 'video' | 'audio'): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement(kind);
    const url = URL.createObjectURL(file);
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      resolve(Number.isFinite(el.duration) ? Math.round(el.duration * 10) / 10 : 0);
      URL.revokeObjectURL(url);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    el.src = url;
  });
}

export interface UploadResult<T> {
  asset: T;
  warning?: string;
}

export async function uploadMediaAsset(
  projectId: string,
  file: File,
  onProgress: (percent: number) => void,
  collectionIds: string[] = []
): Promise<UploadResult<MediaAssetDoc>> {
  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type) || /\.(jpe?g|png|webp|gif|heic)$/i.test(file.name);
  const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type) || /\.(mp4|webm|mov)$/i.test(file.name);
  if (!isImage && !isVideo) {
    throw new Error('Unsupported file type. Use JPG, PNG, WebP, GIF, MP4, WebM, or MOV.');
  }
  const mediaId = makeId('media');
  const safeName = sanitizeFileName(file.name);
  const storagePath = `${mediaId}-${safeName}`;
  const mediaType = isVideo ? 'video' : 'image';
  const dims = isImage ? await readImageDimensions(file) : { width: 0, height: 0 };
  const durationSec = isVideo ? await readMediaDuration(file, 'video') : 0;

  let finalUrl = '';
  let storageProvider: MediaAssetDoc['storageProvider'] = 'supabase';
  let warning: string | undefined;

  onProgress(25);
  if (isSupabaseConfigured() && supabase) {
    const { error: upErr } = await supabase.storage
      .from(ENV_CONFIG.mediaBucket)
      .upload(storagePath, file, { contentType: file.type || undefined, upsert: true });
    if (!upErr) {
      const { data } = supabase.storage.from(ENV_CONFIG.mediaBucket).getPublicUrl(storagePath);
      finalUrl = data.publicUrl;
      onProgress(95);
    } else {
      await saveLocalMediaBlob(mediaId, file);
      finalUrl = `local://${mediaId}`;
      storageProvider = 'local';
      warning = `Saved in this browser only (${upErr.message}). Check Supabase Storage bucket "${ENV_CONFIG.mediaBucket}".`;
    }
  } else {
    await saveLocalMediaBlob(mediaId, file);
    finalUrl = `local://${mediaId}`;
    storageProvider = 'local';
    warning = 'Saved in this browser only. Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY to sync across devices.';
  }

  const asset: MediaAssetDoc = {
    id: mediaId,
    projectId,
    fileName: file.name.slice(0, 200),
    storagePath: storageProvider === 'supabase' ? storagePath : '',
    url: finalUrl,
    storageProvider,
    mediaType,
    mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
    sizeBytes: file.size,
    width: dims.width,
    height: dims.height,
    durationSec,
    caption: '',
    dateLabel: '',
    location: '',
    altText: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 200),
    focalX: 50,
    focalY: 50,
    displayMode: 'cover',
    tags: [],
    collectionIds: collectionIds.slice(0, 16),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured() && supabase && storageProvider === 'supabase') {
    await supabase.from('media_assets').upsert({
      id: asset.id,
      file_name: asset.fileName,
      storage_path: asset.storagePath,
      url: asset.url,
      storage_provider: asset.storageProvider,
      media_type: asset.mediaType,
      mime_type: asset.mimeType,
      size_bytes: asset.sizeBytes,
      width: asset.width,
      height: asset.height,
      duration_sec: asset.durationSec,
      caption: asset.caption,
      date_label: asset.dateLabel,
      location: asset.location,
      alt_text: asset.altText,
      focal_x: asset.focalX,
      focal_y: asset.focalY,
      display_mode: asset.displayMode,
      tags: asset.tags,
      collection_ids: asset.collectionIds,
    });
  } else {
    const ws = loadLocalWorkspace();
    ws.media = [asset, ...ws.media];
    saveLocalWorkspace(ws);
  }
  onProgress(100);
  return { asset, warning };
}

export async function addExternalMediaAsset(
  projectId: string,
  input: {
    url: string;
    fileName: string;
    mediaType: 'image' | 'video';
    caption?: string;
    dateLabel?: string;
    location?: string;
    altText?: string;
    collectionIds?: string[];
  }
): Promise<MediaAssetDoc> {
  if (!isSafeMediaUrl(input.url) || input.url.startsWith('local://')) {
    throw new Error('Please enter a valid http:// or https:// media URL.');
  }
  const asset: MediaAssetDoc = {
    id: makeId('media'),
    projectId,
    fileName: (input.fileName || 'External media').slice(0, 200),
    storagePath: '',
    url: input.url.trim().slice(0, 1024),
    storageProvider: 'external',
    mediaType: input.mediaType,
    mimeType: input.mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
    sizeBytes: 0,
    width: 0,
    height: 0,
    durationSec: 0,
    caption: (input.caption || '').slice(0, 300),
    dateLabel: (input.dateLabel || '').slice(0, 80),
    location: (input.location || '').slice(0, 100),
    altText: (input.altText || input.fileName || '').slice(0, 300),
    focalX: 50,
    focalY: 50,
    displayMode: 'cover',
    tags: [],
    collectionIds: (input.collectionIds || []).slice(0, 16),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured() && supabase) {
    const { error } = await supabase.from('media_assets').upsert({
      id: asset.id,
      file_name: asset.fileName,
      storage_path: '',
      url: asset.url,
      storage_provider: 'external',
      media_type: asset.mediaType,
      mime_type: asset.mimeType,
      caption: asset.caption,
      date_label: asset.dateLabel,
      location: asset.location,
      alt_text: asset.altText,
      collection_ids: asset.collectionIds,
    });
    if (error) throw new Error(error.message);
  } else {
    const ws = loadLocalWorkspace();
    ws.media = [asset, ...ws.media];
    saveLocalWorkspace(ws);
  }
  return asset;
}

export async function updateMediaAsset(asset: MediaAssetDoc): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.media = ws.media.map((m) => (m.id === asset.id ? asset : m));
    saveLocalWorkspace(ws);
    return;
  }
  const { error } = await supabase
    .from('media_assets')
    .update({
      caption: asset.caption,
      date_label: asset.dateLabel,
      location: asset.location,
      alt_text: asset.altText,
      focal_x: asset.focalX,
      focal_y: asset.focalY,
      display_mode: asset.displayMode,
      tags: asset.tags,
      collection_ids: asset.collectionIds,
      updated_at: new Date().toISOString(),
    })
    .eq('id', asset.id);
  if (error) throw new Error(error.message);
}

export interface AiMediaPlacement {
  mediaId: string;
  sceneIds: string[];
  memoryIds: string[];
  location: string;
  caption: string;
  dateLabel: string;
  tags: string[];
  reason: string;
}

export async function applyAiMediaAssignments(
  assignments: AiMediaPlacement[],
  media: MediaAssetDoc[],
  scenes: SceneDoc[],
  memories: MemoryDoc[]
): Promise<{ updatedMedia: number; updatedScenes: number; updatedMemories: number }> {
  const sceneMap = new Map(scenes.map((s) => [s.id, { ...s, mediaIds: [...(s.mediaIds || [])] }]));
  const memoryMap = new Map(memories.map((m) => [m.id, { ...m, mediaIds: [...(m.mediaIds || [])] }]));
  const mediaMap = new Map(media.map((m) => [m.id, { ...m }]));

  const touchedScenes = new Set<string>();
  const touchedMemories = new Set<string>();
  const touchedMedia: MediaAssetDoc[] = [];

  for (const a of assignments) {
    const asset = mediaMap.get(a.mediaId);
    if (!asset) continue;

    const mergedTags = Array.from(new Set([...(asset.tags || []), ...(a.tags || [])])).slice(0, 12);
    const nextAsset: MediaAssetDoc = {
      ...asset,
      location: a.location || asset.location,
      caption: asset.caption?.trim() ? asset.caption : a.caption || asset.caption,
      dateLabel: asset.dateLabel?.trim() ? asset.dateLabel : a.dateLabel || asset.dateLabel,
      altText: asset.altText?.trim() && asset.altText !== asset.fileName ? asset.altText : a.caption || asset.altText,
      tags: mergedTags,
      updatedAt: new Date().toISOString(),
    };
    mediaMap.set(a.mediaId, nextAsset);
    touchedMedia.push(nextAsset);

    for (const sid of a.sceneIds || []) {
      const sc = sceneMap.get(sid);
      if (sc && !sc.mediaIds.includes(a.mediaId)) {
        sc.mediaIds.push(a.mediaId);
        touchedScenes.add(sid);
      }
    }

    for (const mid of a.memoryIds || []) {
      const mem = memoryMap.get(mid);
      if (mem && !mem.mediaIds.includes(a.mediaId)) {
        mem.mediaIds.push(a.mediaId);
        touchedMemories.add(mid);
      }
    }
  }

  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.media = ws.media.map((m) => mediaMap.get(m.id) || m);
    ws.scenes = ws.scenes.map((s) => sceneMap.get(s.id) || s);
    ws.memories = ws.memories.map((m) => memoryMap.get(m.id) || m);
    saveLocalWorkspace(ws);
    return {
      updatedMedia: touchedMedia.length,
      updatedScenes: touchedScenes.size,
      updatedMemories: touchedMemories.size,
    };
  }

  await Promise.all([
    ...touchedMedia.map((asset) => updateMediaAsset(asset)),
    ...Array.from(touchedScenes).map((sid) => {
      const sc = sceneMap.get(sid)!;
      return supabase!
        .from('scenes')
        .update({ media_ids: sc.mediaIds, updated_at: new Date().toISOString() })
        .eq('id', sid);
    }),
    ...Array.from(touchedMemories).map((mid) => {
      const mem = memoryMap.get(mid)!;
      return supabase!
        .from('memories')
        .update({ media_ids: mem.mediaIds, updated_at: new Date().toISOString() })
        .eq('id', mid);
    }),
  ]);

  return {
    updatedMedia: touchedMedia.length,
    updatedScenes: touchedScenes.size,
    updatedMemories: touchedMemories.size,
  };
}

export async function deleteMediaAsset(asset: MediaAssetDoc): Promise<void> {
  if (asset.storageProvider === 'local') {
    await deleteLocalMediaBlob(asset.id);
  }
  if (isSupabaseConfigured() && supabase) {
    if (asset.storageProvider === 'supabase' && asset.storagePath) {
      await supabase.storage.from(ENV_CONFIG.mediaBucket).remove([asset.storagePath]);
    }
    await supabase.from('media_assets').delete().eq('id', asset.id);
  } else {
    const ws = loadLocalWorkspace();
    ws.media = ws.media.filter((m) => m.id !== asset.id);
    saveLocalWorkspace(ws);
  }
}

// --- Audio Upload ---
export async function uploadAudioTrack(
  projectId: string,
  file: File,
  title: string,
  category: AudioTrackDoc['category'],
  onProgress: (percent: number) => void
): Promise<UploadResult<AudioTrackDoc>> {
  const valid = ALLOWED_AUDIO_TYPES.includes(file.type) || /\.(mp3|wav|ogg|m4a|aac)$/i.test(file.name);
  if (!valid) {
    throw new Error('Unsupported audio format. Upload MP3, WAV, OGG, M4A, or AAC.');
  }
  const audioId = makeId('audio');
  const storagePath = `${audioId}-${sanitizeFileName(file.name)}`;
  const durationSec = await readMediaDuration(file, 'audio');

  let finalUrl = '';
  let storageProvider: AudioTrackDoc['storageProvider'] = 'supabase';
  let warning: string | undefined;

  onProgress(25);
  if (isSupabaseConfigured() && supabase) {
    const { error: upErr } = await supabase.storage
      .from(ENV_CONFIG.audioBucket)
      .upload(storagePath, file, { contentType: file.type || undefined, upsert: true });
    if (!upErr) {
      const { data } = supabase.storage.from(ENV_CONFIG.audioBucket).getPublicUrl(storagePath);
      finalUrl = data.publicUrl;
      onProgress(95);
    } else {
      await saveLocalMediaBlob(audioId, file);
      finalUrl = `local://${audioId}`;
      storageProvider = 'local';
      warning = `Saved in this browser only (${upErr.message}). Check Supabase Storage bucket "${ENV_CONFIG.audioBucket}".`;
    }
  } else {
    await saveLocalMediaBlob(audioId, file);
    finalUrl = `local://${audioId}`;
    storageProvider = 'local';
    warning = 'Audio saved locally. Connect Supabase keys to share across devices.';
  }

  const track: AudioTrackDoc = {
    id: audioId,
    projectId,
    title: (title || file.name.replace(/\.[^.]+$/, '')).slice(0, 140),
    category,
    url: finalUrl,
    storagePath: storageProvider === 'supabase' ? storagePath : '',
    storageProvider,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    durationSec,
    volume: 0.45,
    fadeInSec: 1.5,
    fadeOutSec: 2,
    startOffsetSec: 0,
    loop: category !== 'sound-effect' && category !== 'voice-note',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured() && supabase && storageProvider === 'supabase') {
    await supabase.from('audio_tracks').upsert({
      id: track.id,
      title: track.title,
      category: track.category,
      url: track.url,
      storage_path: track.storagePath,
      storage_provider: track.storageProvider,
      mime_type: track.mimeType,
      size_bytes: track.sizeBytes,
      duration_sec: track.durationSec,
      volume: track.volume,
      fade_in_sec: track.fadeInSec,
      fade_out_sec: track.fadeOutSec,
      start_offset_sec: track.startOffsetSec || 0,
      end_offset_sec: track.endOffsetSec || 0,
      loop: track.loop,
    });
  } else {
    const ws = loadLocalWorkspace();
    ws.audioTracks = [...ws.audioTracks, track];
    saveLocalWorkspace(ws);
  }
  onProgress(100);
  return { asset: track, warning };
}

export async function updateAudioTrack(track: AudioTrackDoc): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.audioTracks = ws.audioTracks.map((t) => (t.id === track.id ? track : t));
    saveLocalWorkspace(ws);
    return;
  }
  const { error } = await supabase
    .from('audio_tracks')
    .update({
      title: track.title,
      category: track.category,
      volume: track.volume,
      fade_in_sec: track.fadeInSec,
      fade_out_sec: track.fadeOutSec,
      start_offset_sec: track.startOffsetSec || 0,
      end_offset_sec: track.endOffsetSec || 0,
      loop: track.loop,
      updated_at: new Date().toISOString(),
    })
    .eq('id', track.id);
  if (error) throw new Error(error.message);
}

export async function deleteAudioTrack(track: AudioTrackDoc): Promise<void> {
  if (track.storageProvider === 'local') {
    await deleteLocalMediaBlob(track.id);
  }
  if (isSupabaseConfigured() && supabase) {
    if (track.storageProvider === 'supabase' && track.storagePath) {
      await supabase.storage.from(ENV_CONFIG.audioBucket).remove([track.storagePath]);
    }
    await supabase.from('audio_tracks').delete().eq('id', track.id);
  } else {
    const ws = loadLocalWorkspace();
    ws.audioTracks = ws.audioTracks.filter((t) => t.id !== track.id);
    saveLocalWorkspace(ws);
  }
}

// --- Publish, Version History, Sync & Backup ---
export async function publishProjectVersion(
  data: FullWorkspaceData,
  publishedByUid: string,
  label?: string
): Promise<number> {
  const nextVersion = Math.max(1, (data.project.activeVersion || 0) + 1);
  const snapshot = { ...workspaceToPayload(data), status: 'published' as const, versionNumber: nextVersion };

  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.project.status = 'published';
    ws.project.activeVersion = nextVersion;
    ws.project.publishedAt = new Date().toISOString();
    ws.versions = [
      {
        id: `v${nextVersion}`,
        projectId: data.project.id,
        versionNumber: nextVersion,
        label: label || `Published version ${nextVersion}`,
        publishedBy: publishedByUid,
        snapshot,
        createdAt: new Date().toISOString(),
      },
      ...ws.versions,
    ];
    saveLocalWorkspace(ws);
    return nextVersion;
  }

  await supabase
    .from('site_settings')
    .update({
      status: 'published',
      version_number: nextVersion,
      published_at: new Date().toISOString(),
    })
    .eq('id', 'main');

  await supabase.from('site_versions').insert({
    id: `v${nextVersion}_${Date.now()}`,
    version_number: nextVersion,
    label: (label || `Published version ${nextVersion}`).slice(0, 120),
    published_by: publishedByUid,
    snapshot,
  });

  return nextVersion;
}

export async function unpublishProject(_projectId: string): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.project.status = 'unpublished';
    saveLocalWorkspace(ws);
    return;
  }
  await supabase.from('site_settings').update({ status: 'unpublished' }).eq('id', 'main');
}

export async function restoreSnapshotToProject(
  _projectId: string,
  snapshot: PublicPublishedPayload,
  _currentData: FullWorkspaceData
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.scenes = snapshot.scenes || ws.scenes;
    ws.memories = snapshot.memories || ws.memories;
    ws.collections = snapshot.collections || ws.collections;
    ws.project.title = snapshot.title;
    ws.project.dedication = snapshot.dedication;
    ws.project.letterConfig = snapshot.letterConfig;
    saveLocalWorkspace(ws);
    return;
  }
  await Promise.all([
    updateProjectSettings('main', {
      title: snapshot.title,
      dedication: snapshot.dedication,
      relationshipStartDate: snapshot.relationshipStartDate,
      letterConfig: snapshot.letterConfig,
    }),
    ...snapshot.scenes.map((s) => supabase!.from('scenes').upsert(sceneToRow(s))),
    ...snapshot.memories.map((m) => supabase!.from('memories').upsert(memoryToRow(m))),
  ]);
}

export async function syncUpdatedStoryDates(
  projectId: string,
  currentMemories: MemoryDoc[],
  currentScenes: SceneDoc[]
): Promise<void> {
  const freshMemories = createDefaultMemories(projectId);
  const freshScenes = createDefaultScenes(projectId);
  const memById = new Map(currentMemories.map((m) => [m.id, m]));
  const sceneById = new Map(currentScenes.map((s) => [s.id, s]));

  const mergedMemories = freshMemories.map((m) => ({
    ...m,
    mediaIds: memById.get(m.id)?.mediaIds || [],
  }));
  const mergedScenes = freshScenes.map((s) => ({
    ...s,
    mediaIds: sceneById.get(s.id)?.mediaIds || [],
    backgroundUrl: sceneById.get(s.id)?.backgroundUrl || s.backgroundUrl,
  }));

  if (!isSupabaseConfigured() || !supabase) {
    const ws = loadLocalWorkspace();
    ws.memories = mergedMemories;
    ws.scenes = mergedScenes;
    ws.project.letterConfig = buildDefaultPublicPayload(projectId).letterConfig;
    saveLocalWorkspace(ws);
    return;
  }

  await Promise.all([
    ...mergedMemories.map((m) => supabase!.from('memories').upsert(memoryToRow(m))),
    ...mergedScenes.map((s) => supabase!.from('scenes').upsert(sceneToRow(s))),
    updateProjectSettings(projectId, {
      letterConfig: buildDefaultPublicPayload(projectId).letterConfig,
    }),
  ]);
}

export function mergeLegacySeedUpdates(payload: PublicPublishedPayload): PublicPublishedPayload {
  return payload;
}

export function buildBackupExport(data: FullWorkspaceData): BackupExportFile {
  const { id: _id, ownerId: _o, createdAt: _c, updatedAt: _u, publishedAt: _p, ...proj } = data.project;
  void _id; void _o; void _c; void _u; void _p;
  return {
    format: 'our-little-universe-backup',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    project: proj,
    scenes: data.scenes.map(({ updatedAt: _u2, ...rest }) => { void _u2; return rest; }),
    memories: data.memories.map(({ updatedAt: _u2, ...rest }) => { void _u2; return rest; }),
    collections: data.collections.map(({ updatedAt: _u2, ...rest }) => { void _u2; return rest; }),
    media: data.media.map(({ createdAt: _c2, updatedAt: _u2, ...rest }) => { void _c2; void _u2; return rest; }),
    audioTracks: data.audioTracks.map(({ createdAt: _c2, updatedAt: _u2, ...rest }) => { void _c2; void _u2; return rest; }),
  };
}

export function validateBackupJson(rawText: string): BackupExportFile {
  const parsed = JSON.parse(rawText) as Partial<BackupExportFile>;
  if (parsed.format !== 'our-little-universe-backup' || parsed.schemaVersion !== 1) {
    throw new Error('Invalid backup file format.');
  }
  if (!parsed.project || !Array.isArray(parsed.scenes) || !Array.isArray(parsed.memories)) {
    throw new Error('Backup is missing required project, scenes, or memories data.');
  }
  return parsed as BackupExportFile;
}

// --- Shared Interactive Feature Tables (Supabase + localStorage fallback) ---
const DEFAULT_BUCKET_LIST: BucketItemDoc[] = [
  { id: 'bl_nikah', title: 'Begin our life together — Nikah 2027 InshaAllah', category: '2027 Dream', completed: false, orderIndex: 0 },
  { id: 'bl_northern', title: 'Plan a Northern Areas road trip together', category: 'Travel', completed: false, orderIndex: 1 },
  { id: 'bl_murree', title: 'Return to Murree on a chilly morning', category: 'Memory', completed: false, orderIndex: 2 },
  { id: 'bl_chai', title: 'Late-night chai & long drive with no rush', category: 'Date Night', completed: false, orderIndex: 3 },
  { id: 'bl_matching', title: 'Wear matching outfits & take a Polaroid set', category: 'Fun', completed: false, orderIndex: 4 },
  { id: 'bl_sunrise', title: 'Watch a quiet sunrise side by side', category: 'Forever', completed: false, orderIndex: 5 },
];

const DEFAULT_REASONS: LoveReasonDoc[] = DEFAULT_LOVE_REASONS;

const DEFAULT_QUIZ: QuizQuestionDoc[] = [
  { id: 'q_01', question: 'When did our very first conversation begin?', options: ['18 April', '31 July 2023', '3 November 2025', '12 August 2026'], correctIndex: 1, rewardNote: '31 July 2023 — the day everything changed.', orderIndex: 0 },
  { id: 'q_02', question: 'When was our 1st meetup in Bahawalnagar?', options: ['3 November 2025', '4 November 2025', '5 November 2025', '10 November 2025'], correctIndex: 1, rewardNote: '4 November 2025 — finally face to face!', orderIndex: 1 },
  { id: 'q_03', question: 'Where did we spend 16–18 November 2025 together?', options: ['Murree', 'Islamabad', 'Bahawalpur (BWP)', 'Lahore'], correctIndex: 2, rewardNote: 'Those unforgettable days in Bahawalpur.', orderIndex: 2 },
  { id: 'q_04', question: 'Which date was our 7th meetup?', options: ['23 November 2025', '12 December 2025', '13 December 2025', '14 December 2025'], correctIndex: 2, rewardNote: '13 December 2025 — right before heading back to Islamabad.', orderIndex: 3 },
  { id: 'q_05', question: 'When did Ashu visit Islamabad for the very first time?', options: ['18 April', '14 November 2025', '13 December 2025', '12 August 2026'], correctIndex: 3, rewardNote: '12 August 2026 — one of my favourite chapters.', orderIndex: 4 },
];

export async function loadBucketList(): Promise<BucketItemDoc[]> {
  if (isSupabaseConfigured() && supabase) {
    const { data } = await supabase.from('couple_bucket_list').select('*').order('order_index', { ascending: true });
    if (data && data.length > 0) {
      return data.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        category: String(r.category || '2027 Dream'),
        completed: Boolean(r.completed),
        orderIndex: Number(r.order_index || 0),
      }));
    }
  }
  try {
    const raw = localStorage.getItem('olu_bucket_list_v1');
    if (raw) return JSON.parse(raw) as BucketItemDoc[];
  } catch { /* ignore */ }
  return DEFAULT_BUCKET_LIST;
}

export async function saveBucketItem(item: BucketItemDoc): Promise<void> {
  if (isSupabaseConfigured() && supabase) {
    await supabase.from('couple_bucket_list').upsert({
      id: item.id,
      title: item.title,
      category: item.category,
      completed: item.completed,
      order_index: item.orderIndex,
    });
    return;
  }
  const list = await loadBucketList();
  const exists = list.some((i) => i.id === item.id);
  const next = exists ? list.map((i) => (i.id === item.id ? item : i)) : [...list, item];
  try { localStorage.setItem('olu_bucket_list_v1', JSON.stringify(next)); } catch { /* ignore */ }
}

export async function loadLoveReasons(): Promise<LoveReasonDoc[]> {
  if (isSupabaseConfigured() && supabase) {
    const { data } = await supabase.from('love_reasons').select('*').order('order_index', { ascending: true });
    if (data && data.length > 0) {
      return data.map((r) => ({ id: String(r.id), text: String(r.text), orderIndex: Number(r.order_index || 0) }));
    }
  }
  try {
    const raw = localStorage.getItem('olu_love_reasons_v1');
    if (raw) {
      const saved = JSON.parse(raw) as LoveReasonDoc[];
      const customOnly = saved.filter((item) => item.id.startsWith('reason_'));
      if (saved.length >= DEFAULT_REASONS.length) return saved;
      return [...DEFAULT_REASONS, ...customOnly];
    }
  } catch { /* ignore */ }
  return DEFAULT_REASONS;
}

export async function addLoveReason(text: string): Promise<LoveReasonDoc> {
  const item: LoveReasonDoc = { id: makeId('reason'), text: text.trim().slice(0, 220), orderIndex: Date.now() % 100000 };
  if (isSupabaseConfigured() && supabase) {
    await supabase.from('love_reasons').insert({ id: item.id, text: item.text, order_index: item.orderIndex });
    return item;
  }
  const list = await loadLoveReasons();
  try { localStorage.setItem('olu_love_reasons_v1', JSON.stringify([...list, item])); } catch { /* ignore */ }
  return item;
}

export async function loadQuizQuestions(): Promise<QuizQuestionDoc[]> {
  if (isSupabaseConfigured() && supabase) {
    const { data } = await supabase.from('quiz_questions').select('*').order('order_index', { ascending: true });
    if (data && data.length > 0) {
      return data.map((r) => ({
        id: String(r.id),
        question: String(r.question),
        options: Array.isArray(r.options) ? r.options.map(String) : [],
        correctIndex: Number(r.correct_index || 0),
        rewardNote: String(r.reward_note || ''),
        orderIndex: Number(r.order_index || 0),
      }));
    }
  }
  return DEFAULT_QUIZ;
}

export async function loadTimeCapsules(): Promise<TimeCapsuleDoc[]> {
  if (isSupabaseConfigured() && supabase) {
    const { data } = await supabase.from('time_capsule_messages').select('*').order('unlock_at', { ascending: true });
    if (data && data.length > 0) {
      return data.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        message: String(r.message),
        unlockAt: String(r.unlock_at),
      }));
    }
  }
  return [
    {
      id: 'capsule_2027',
      title: 'Open on New Year 2027',
      message:
        'My dear Ashu, thank you for walking through every mile, every prayer, and every season with me. May 2027 bring our Nikah, endless calm, and a home built on love and patience. Always yours.',
      unlockAt: ENV_CONFIG.timeCapsuleDate,
    },
  ];
}

export async function loadNotifications(): Promise<LoveNotificationDoc[]> {
  if (isSupabaseConfigured() && supabase) {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(15);
    if (data && data.length > 0) {
      return data.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        body: String(r.body),
        createdAt: r.created_at ? String(r.created_at) : null,
      }));
    }
  }
  return [
    {
      id: 'notif_welcome',
      title: 'Welcome to Our Little Universe',
      body: 'Every chapter, map route, and promise here is made especially for Ashu — Happy New Year 2027.',
      createdAt: new Date().toISOString(),
    },
  ];
}

export async function publishLoveNotification(title: string, body: string): Promise<LoveNotificationDoc> {
  const doc: LoveNotificationDoc = {
    id: makeId('notif'),
    title: title.trim().slice(0, 80),
    body: body.trim().slice(0, 240),
    createdAt: new Date().toISOString(),
  };
  if (isSupabaseConfigured() && supabase) {
    const { error } = await supabase.from('notifications').insert({
      id: doc.id,
      title: doc.title,
      body: doc.body,
    });
    if (error) throw new Error(error.message);
  }
  return doc;
}

export async function saveBouquetNote(flowers: string[], note: string): Promise<void> {
  if (isSupabaseConfigured() && supabase) {
    await supabase.from('bouquet_notes').insert({
      id: makeId('bouquet'),
      flowers,
      note: note.trim().slice(0, 240),
    });
    return;
  }
  try {
    const raw = localStorage.getItem('olu_bouquets_v1');
    const prev = raw ? JSON.parse(raw) : [];
    localStorage.setItem(
      'olu_bouquets_v1',
      JSON.stringify([{ flowers, note, createdAt: new Date().toISOString() }, ...prev].slice(0, 10))
    );
  } catch { /* ignore */ }
}

export async function saveWishLantern(text: string): Promise<void> {
  if (isSupabaseConfigured() && supabase) {
    await supabase.from('wish_lanterns').insert({
      id: makeId('wish'),
      text: text.trim().slice(0, 120),
    });
  }
}
