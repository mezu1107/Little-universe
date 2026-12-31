import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CalendarHeart,
  ExternalLink,
  Film,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MailOpen,
  Music,
  Rocket,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../../lib/supabase.ts';
import {
  DEFAULT_PROJECT_ID,
  loadWorkspace,
  publishLoveNotification,
  updateProjectSettings,
  workspaceToPayload,
  type FullWorkspaceData,
} from '../../services/universeService.ts';
import type { AdminUserSession, PublicPublishedPayload } from '../../types/universe.ts';
import { AudioLibrary, LetterEditor } from './AudioAndLetterEditor.tsx';
import { MediaLibrary } from './MediaLibrary.tsx';
import { PublishingPanel } from './PublishingPanel.tsx';
import { ScenesEditor } from './ScenesEditor.tsx';
import { TimelineEditor } from './TimelineEditor.tsx';

type AdminTab =
  | 'overview'
  | 'scenes'
  | 'timeline'
  | 'media'
  | 'letter'
  | 'audio'
  | 'extras'
  | 'publish';

interface AdminStudioProps {
  user: AdminUserSession;
  onExitToFilm: () => void;
  onSignOut: () => void;
  onLaunchDraftPreview: (payload: PublicPublishedPayload, sceneId?: string) => void;
}

export function AdminStudio({
  user,
  onExitToFilm,
  onSignOut,
  onLaunchDraftPreview,
}: AdminStudioProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [workspace, setWorkspace] = useState<FullWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Extras / interactive controls form state
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 4500);
  }, []);

  const refresh = useCallback(async () => {
    const data = await loadWorkspace(DEFAULT_PROJECT_ID);
    setWorkspace(data);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadWorkspace(DEFAULT_PROJECT_ID)
      .then((data) => {
        if (active) {
          setWorkspace(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load workspace.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    onSignOut();
  };

  const handlePreviewDraft = (sceneId?: string) => {
    if (!workspace) return;
    onLaunchDraftPreview(workspaceToPayload(workspace), sceneId);
  };

  const handleBroadcastNotification = async () => {
    if (!notifTitle.trim() || !notifBody.trim()) return;
    setSendingNotif(true);
    try {
      await publishLoveNotification(notifTitle, notifBody);
      setNotifTitle('');
      setNotifBody('');
      flashStatus('Love note notification published live!');
    } catch (e) {
      flashStatus(e instanceof Error ? e.message : 'Failed to send notification.');
    } finally {
      setSendingNotif(false);
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'scenes', label: 'Scenes', icon: Film },
    { id: 'timeline', label: 'Timeline', icon: CalendarHeart },
    { id: 'media', label: 'Media', icon: ImageIcon },
    { id: 'letter', label: 'Letter', icon: MailOpen },
    { id: 'audio', label: 'Audio', icon: Music },
    { id: 'extras', label: 'Extras & Alerts', icon: Sparkles },
    { id: 'publish', label: 'Publish', icon: Rocket },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#d8b46e]/30 border-t-[#d8b46e] animate-spin mx-auto mb-3" />
          <p className="text-xs text-[#c7b4e8]/75">Loading Admin Studio…</p>
        </div>
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#e598aa]/25 bg-[#130b1f] p-8 text-center">
          <h1 className="font-display-serif text-3xl text-[#ecd6a8] mb-2">Studio error</h1>
          <p className="text-xs text-[#c7b4e8]/80 mb-6 break-words">{error || 'Missing project data.'}</p>
          <button
            type="button"
            onClick={onExitToFilm}
            className="px-4 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold"
          >
            Back to film
          </button>
        </div>
      </div>
    );
  }

  const photoCount = workspace.media.filter((m) => m.mediaType === 'image').length;
  const videoCount = workspace.media.filter((m) => m.mediaType === 'video').length;
  const totalBytes = workspace.media.reduce((acc, m) => acc + (m.sizeBytes || 0), 0);

  return (
    <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#c7b4e8]/14 bg-[#0d0715] flex flex-col">
        <div className="px-5 py-5 border-b border-[#c7b4e8]/12">
          <p className="font-display-serif text-2xl text-[#ecd6a8] leading-tight">
            Our Little Universe
          </p>
          <p className="text-[11px] text-[#c7b4e8]/60 mt-0.5">Supabase Admin Studio</p>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#d8b46e]/16 text-[#ecd6a8]'
                    : 'text-[#c7b4e8]/75 hover:text-[#fff9ee] hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-4 border-t border-[#c7b4e8]/12 hidden lg:flex flex-col gap-2">
          <p className="text-[11px] text-[#c7b4e8]/55 truncate">{user.email}</p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 text-xs text-[#c7b4e8]/75 hover:text-[#e598aa] py-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-6 py-4 border-b border-[#c7b4e8]/12 bg-[#0a0511] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#c7b4e8]/60 capitalize">
              Status: {workspace.project.status} · Version v{workspace.project.activeVersion || 0}
            </p>
            <h1 className="font-display-serif text-2xl text-[#fff9ee] capitalize">
              {tab === 'extras' ? 'Extras & Notifications' : tab}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handlePreviewDraft()}
              className="px-3.5 py-2 rounded-lg border border-[#c7b4e8]/25 text-xs text-[#f7f3f9] hover:bg-white/5 whitespace-nowrap"
            >
              Preview Draft
            </button>
            <button
              type="button"
              onClick={onExitToFilm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Public Film
            </button>
          </div>
        </header>

        {statusMessage && (
          <div className="mx-6 mt-4 px-4 py-2.5 rounded-lg border border-[#d8b46e]/35 bg-[#d8b46e]/12 text-xs text-[#ecd6a8]">
            {statusMessage}
          </div>
        )}

        <main className="p-6 max-w-[1280px] w-full">
          {tab === 'overview' && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Scenes', value: workspace.scenes.length, sub: `${workspace.scenes.filter((s) => s.enabled).length} visible` },
                  { label: 'Photos', value: photoCount, sub: 'In media library' },
                  { label: 'Videos', value: videoCount, sub: `${(totalBytes / 1024 / 1024).toFixed(1)} MB tracked` },
                  { label: 'Milestones', value: workspace.memories.length, sub: `Since ${workspace.project.relationshipStartDate}` },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-5"
                  >
                    <p className="text-xs text-[#c7b4e8]/65">{stat.label}</p>
                    <p className="font-display-serif text-4xl text-[#ecd6a8] tabular-nums-clean mt-1">
                      {stat.value}
                    </p>
                    <p className="text-[11px] text-[#c7b4e8]/55 mt-1">{stat.sub}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                  <span>Film title</span>
                  <input
                    type="text"
                    defaultValue={workspace.project.title}
                    onBlur={(e) => {
                      const val = e.target.value.trim();
                      if (val && val !== workspace.project.title) {
                        void updateProjectSettings(workspace.project.id, { title: val }).then(async () => {
                          await refresh();
                          flashStatus('Film title updated live.');
                        });
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                  <span>Dedication line</span>
                  <input
                    type="text"
                    defaultValue={workspace.project.dedication}
                    onBlur={(e) => {
                      const val = e.target.value.trim();
                      if (val !== workspace.project.dedication) {
                        void updateProjectSettings(workspace.project.id, { dedication: val }).then(async () => {
                          await refresh();
                          flashStatus('Dedication updated live.');
                        });
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'scenes' && (
            <ScenesEditor
              projectId={workspace.project.id}
              scenes={workspace.scenes}
              media={workspace.media}
              audioTracks={workspace.audioTracks}
              onRefresh={refresh}
              onPreviewScene={(sceneId) => handlePreviewDraft(sceneId)}
              onStatus={flashStatus}
            />
          )}

          {tab === 'timeline' && (
            <TimelineEditor
              projectId={workspace.project.id}
              memories={workspace.memories}
              scenes={workspace.scenes}
              media={workspace.media}
              relationshipStartDate={workspace.project.relationshipStartDate}
              onUpdateStartDate={async (val) => {
                await updateProjectSettings(workspace.project.id, { relationshipStartDate: val });
                await refresh();
                flashStatus('Start date updated.');
              }}
              onRefresh={refresh}
              onStatus={flashStatus}
            />
          )}

          {tab === 'media' && (
            <MediaLibrary
              projectId={workspace.project.id}
              media={workspace.media}
              collections={workspace.collections}
              scenes={workspace.scenes}
              memories={workspace.memories}
              onRefresh={refresh}
              onStatus={flashStatus}
            />
          )}

          {tab === 'letter' && (
            <LetterEditor
              letterConfig={workspace.project.letterConfig}
              onSave={async (cfg) => {
                await updateProjectSettings(workspace.project.id, { letterConfig: cfg });
                await refresh();
                flashStatus('Letter saved live.');
              }}
            />
          )}

          {tab === 'audio' && (
            <AudioLibrary
              project={workspace.project}
              audioTracks={workspace.audioTracks}
              onUpdateProject={async (patch) => {
                await updateProjectSettings(workspace.project.id, patch);
                await refresh();
                flashStatus('Audio settings updated.');
              }}
              onRefresh={refresh}
              onStatus={flashStatus}
            />
          )}

          {tab === 'extras' && (
            <div className="flex flex-col gap-6">
              {/* Instant Notification Broadcaster */}
              <div className="rounded-xl border border-[#d8b46e]/30 bg-[#110a1c] p-6 flex flex-col gap-4">
                <div className="flex items-center gap-2 text-[#ecd6a8]">
                  <Bell className="w-4 h-4" />
                  <h2 className="font-display-serif text-2xl">Send Instant Love Note Alert</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="Notification title (e.g. A new photo is live)"
                    maxLength={80}
                    className="px-3.5 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                  <input
                    type="text"
                    value={notifBody}
                    onChange={(e) => setNotifBody(e.target.value)}
                    placeholder="Sweet message for Ashu…"
                    maxLength={220}
                    className="px-3.5 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </div>
                <button
                  type="button"
                  disabled={sendingNotif || !notifTitle.trim() || !notifBody.trim()}
                  onClick={() => void handleBroadcastNotification()}
                  className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingNotif ? 'Sending…' : 'Broadcast Notification'}
                </button>
              </div>

              {/* Magic Box & Gate Settings */}
              <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                  <span>Midnight Voice Note Title</span>
                  <input
                    type="text"
                    defaultValue={workspace.project.voiceNoteTitle || ''}
                    onBlur={(e) => {
                      void updateProjectSettings(workspace.project.id, {
                        voiceNoteTitle: e.target.value.trim(),
                      }).then(refresh);
                    }}
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                  <span>Voice Note URL (MP3/M4A from Audio tab or link)</span>
                  <select
                    defaultValue={workspace.project.voiceNoteUrl || ''}
                    onChange={(e) => {
                      void updateProjectSettings(workspace.project.id, {
                        voiceNoteUrl: e.target.value,
                      }).then(() => {
                        void refresh();
                        flashStatus('Voice note connected!');
                      });
                    }}
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  >
                    <option value="">— None selected —</option>
                    {workspace.audioTracks
                      .filter((t) => t.storageProvider !== 'synthesized' && t.url)
                      .map((t) => (
                        <option key={t.id} value={t.url}>
                          {t.title} ({t.category})
                        </option>
                      ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                  <span>Countdown Label</span>
                  <input
                    type="text"
                    defaultValue={workspace.project.countdownLabel || ''}
                    onBlur={(e) => {
                      void updateProjectSettings(workspace.project.id, {
                        countdownLabel: e.target.value.trim(),
                      }).then(refresh);
                    }}
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                  <span>Countdown Target (ISO date)</span>
                  <input
                    type="text"
                    defaultValue={workspace.project.countdownTarget || ''}
                    onBlur={(e) => {
                      void updateProjectSettings(workspace.project.id, {
                        countdownTarget: e.target.value.trim(),
                      }).then(refresh);
                    }}
                    placeholder="2027-01-01T00:00:00+05:00"
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                  <span>Time Capsule Unlock Date (ISO date)</span>
                  <input
                    type="text"
                    defaultValue={workspace.project.timeCapsuleDate || ''}
                    onBlur={(e) => {
                      void updateProjectSettings(workspace.project.id, {
                        timeCapsuleDate: e.target.value.trim(),
                      }).then(refresh);
                    }}
                    placeholder="2027-01-01T00:00:00+05:00"
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
                  <span>Passcode Gate Hint</span>
                  <input
                    type="text"
                    defaultValue={workspace.project.passcodeHint || ''}
                    onBlur={(e) => {
                      void updateProjectSettings(workspace.project.id, {
                        passcodeHint: e.target.value.trim(),
                      }).then(refresh);
                    }}
                    className="px-3 py-2 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80 md:col-span-2">
                  <span>Scratch Card Hidden Message</span>
                  <textarea
                    rows={3}
                    defaultValue={workspace.project.scratchSecretText || ''}
                    onBlur={(e) => {
                      void updateProjectSettings(workspace.project.id, {
                        scratchSecretText: e.target.value.trim(),
                      }).then(() => {
                        void refresh();
                        flashStatus('Scratch secret updated.');
                      });
                    }}
                    placeholder="Write a hidden duaa or romantic message under the gold foil…"
                    className="px-3.5 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
                  />
                </label>

                <div className="flex flex-wrap gap-6 md:col-span-2 pt-2 border-t border-[#c7b4e8]/12 text-xs text-[#f7f3f9]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(workspace.project.passcodeEnabled)}
                      onChange={(e) => {
                        void updateProjectSettings(workspace.project.id, {
                          passcodeEnabled: e.target.checked,
                        }).then(() => {
                          void refresh();
                          flashStatus('Date lock screen toggled.');
                        });
                      }}
                      className="accent-[#d8b46e]"
                    />
                    Enable Date Lock Screen (310723)
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(workspace.project.filmGrainDefault)}
                      onChange={(e) => {
                        void updateProjectSettings(workspace.project.id, {
                          filmGrainDefault: e.target.checked,
                        }).then(() => {
                          void refresh();
                          flashStatus('Cinema 35mm mode default updated.');
                        });
                      }}
                      className="accent-[#d8b46e]"
                    />
                    Enable 35mm Cinema Letterbox by default
                  </label>
                  <span className="inline-flex items-center gap-1 text-[#c7b4e8]/60 ml-auto">
                    <Save className="w-3 h-3" />
                    Changes auto-save on blur & sync live
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 'publish' && (
            <PublishingPanel
              workspace={workspace}
              adminUid={user.id}
              onRefresh={refresh}
              onStatus={flashStatus}
            />
          )}
        </main>
      </div>
    </div>
  );
}
