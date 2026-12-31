export type ProjectStatus = 'draft' | 'published' | 'unpublished';

export type SceneType =
  | 'beginning'
  | 'two_cities'
  | 'first_meetings'
  | 'journeys'
  | 'islamabad_visit'
  | 'memory_world'
  | 'challenges'
  | 'letter'
  | 'dream_2027'
  | 'finale'
  | 'custom';

export type TransitionType = 'fade' | 'dissolve' | 'soft-zoom' | 'slide' | 'cinematic-reveal';
export type AnimationPreset = 'gentle' | 'parallax' | 'reveal' | 'still';
export type TextAlignment = 'left' | 'center' | 'right';
export type MediaType = 'image' | 'video';
export type StorageProvider = 'supabase' | 'external' | 'local';
export type AudioCategory =
  | 'romantic-piano'
  | 'cinematic-instrumental'
  | 'soft-ambient'
  | 'sound-effect'
  | 'voice-note';
export type AudioStorageProvider = 'supabase' | 'external' | 'local' | 'synthesized';

export interface LetterConfig {
  heading: string;
  salutation: string;
  body: string;
  signature: string;
  fontFamily: 'hand' | 'serif' | 'sans';
  alignment: TextAlignment;
  textColor: string;
  paperColor: string;
  revealSpeedMs: number;
  sealInitials: string;
}

export interface ProjectDoc {
  id: string;
  ownerId: string;
  title: string;
  dedication: string;
  slug: string;
  status: ProjectStatus;
  activeVersion: number;
  relationshipStartDate: string;
  reducedMotionDefault: boolean;
  autoAdvanceDefault: boolean;
  showEndScreen: boolean;
  filmGrainDefault?: boolean;
  passcodeEnabled?: boolean;
  passcodeHint?: string;
  countdownLabel?: string;
  countdownTarget?: string;
  timeCapsuleDate?: string;
  voiceNoteUrl?: string;
  voiceNoteTitle?: string;
  scratchSecretText?: string;
  globalVoiceEnabled?: boolean;
  globalVoiceUrl?: string;
  globalVoiceTitle?: string;
  globalVoiceStartSec?: number;
  globalVoiceEndSec?: number;
  globalVoiceVolume?: number;
  globalVoiceLoop?: boolean;
  globalAudioTrackId: string;
  globalAudioVolume: number;
  globalAudioCrossfadeMs: number;
  letterConfig: LetterConfig;
  publishedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface SceneDoc {
  id: string;
  projectId: string;
  sceneType: SceneType;
  chapterLabel: string;
  title: string;
  subtitle: string;
  lines: string[];
  bodyText: string;
  alignment: TextAlignment;
  backgroundColor: string;
  backgroundUrl: string;
  backgroundType: 'image' | 'video' | 'color';
  orderIndex: number;
  durationSec: number;
  transitionType: TransitionType;
  transitionDurationSec: number;
  animationPreset: AnimationPreset;
  textEntranceSec: number;
  textExitSec: number;
  audioTrackId: string;
  audioVolume: number;
  enabled: boolean;
  mediaIds: string[];
  updatedAt?: string | null;
}

export interface MemoryDoc {
  id: string;
  projectId: string;
  title: string;
  dateLabel: string;
  sortDate: string;
  yearKnown: boolean;
  customLabel: string;
  location: string;
  description: string;
  orderIndex: number;
  highlightInMeetings: boolean;
  mediaIds: string[];
  updatedAt?: string | null;
}

export interface CollectionDoc {
  id: string;
  projectId: string;
  title: string;
  description: string;
  orderIndex: number;
  isDefault: boolean;
  updatedAt?: string | null;
}

export interface MediaAssetDoc {
  id: string;
  projectId: string;
  fileName: string;
  storagePath: string;
  url: string;
  storageProvider: StorageProvider;
  mediaType: MediaType;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationSec: number;
  caption: string;
  dateLabel: string;
  location: string;
  altText: string;
  focalX: number;
  focalY: number;
  displayMode: 'cover' | 'contain';
  tags: string[];
  collectionIds: string[];
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface AudioTrackDoc {
  id: string;
  projectId: string;
  title: string;
  category: AudioCategory;
  url: string;
  storagePath: string;
  storageProvider: AudioStorageProvider;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  volume: number;
  fadeInSec: number;
  fadeOutSec: number;
  startOffsetSec: number;
  endOffsetSec?: number;
  loop: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ProjectVersionDoc {
  id: string;
  projectId: string;
  versionNumber: number;
  label: string;
  publishedBy: string;
  snapshot: PublicPublishedPayload;
  createdAt?: string | null;
}

export interface BucketItemDoc {
  id: string;
  title: string;
  category: string;
  completed: boolean;
  orderIndex: number;
}

export interface LoveReasonDoc {
  id: string;
  text: string;
  orderIndex: number;
}

export interface QuizQuestionDoc {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  rewardNote: string;
  orderIndex: number;
}

export interface LoveNotificationDoc {
  id: string;
  title: string;
  body: string;
  createdAt?: string | null;
}

export interface TimeCapsuleDoc {
  id: string;
  title: string;
  message: string;
  unlockAt: string;
}

export interface PublicPublishedPayload {
  title: string;
  dedication: string;
  status: 'published' | 'unpublished';
  versionNumber: number;
  relationshipStartDate: string;
  reducedMotionDefault: boolean;
  autoAdvanceDefault: boolean;
  showEndScreen: boolean;
  filmGrainDefault?: boolean;
  passcodeEnabled?: boolean;
  passcodeHint?: string;
  countdownLabel?: string;
  countdownTarget?: string;
  timeCapsuleDate?: string;
  voiceNoteUrl?: string;
  voiceNoteTitle?: string;
  scratchSecretText?: string;
  globalVoiceEnabled?: boolean;
  globalVoiceUrl?: string;
  globalVoiceTitle?: string;
  globalVoiceStartSec?: number;
  globalVoiceEndSec?: number;
  globalVoiceVolume?: number;
  globalVoiceLoop?: boolean;
  globalAudioTrackId: string;
  globalAudioVolume: number;
  globalAudioCrossfadeMs: number;
  letterConfig: LetterConfig;
  scenes: SceneDoc[];
  memories: MemoryDoc[];
  collections: CollectionDoc[];
  media: MediaAssetDoc[];
  audioTracks: AudioTrackDoc[];
  publishedAt?: string | null;
}

export interface BackupExportFile {
  format: 'our-little-universe-backup';
  schemaVersion: 1;
  exportedAt: string;
  project: Omit<ProjectDoc, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'publishedAt'>;
  scenes: Omit<SceneDoc, 'updatedAt'>[];
  memories: Omit<MemoryDoc, 'updatedAt'>[];
  collections: Omit<CollectionDoc, 'updatedAt'>[];
  media: Omit<MediaAssetDoc, 'createdAt' | 'updatedAt'>[];
  audioTracks: Omit<AudioTrackDoc, 'createdAt' | 'updatedAt'>[];
}

export interface AdminUserSession {
  id: string;
  email: string;
}
