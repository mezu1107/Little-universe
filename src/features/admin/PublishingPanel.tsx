import { useRef, useState } from 'react';
import {
  Download,
  EyeOff,
  History,
  RotateCcw,
  Rocket,
  Upload,
} from 'lucide-react';
import {
  buildBackupExport,
  publishProjectVersion,
  restoreSnapshotToProject,
  unpublishProject,
  validateBackupJson,
  type FullWorkspaceData,
} from '../../services/universeService.ts';
import type { BackupExportFile, ProjectVersionDoc } from '../../types/universe.ts';

interface PublishingPanelProps {
  workspace: FullWorkspaceData;
  adminUid: string;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
}

export function PublishingPanel({
  workspace,
  adminUid,
  onRefresh,
  onStatus,
}: PublishingPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingImport, setPendingImport] = useState<BackupExportFile | null>(null);

  const handlePublish = async () => {
    setBusy(true);
    try {
      const nextVer = await publishProjectVersion(workspace, adminUid, label.trim() || undefined);
      setLabel('');
      await onRefresh();
      onStatus(`Published version v${nextVer} live to the public film.`);
    } finally {
      setBusy(false);
    }
  };

  const handleUnpublish = async () => {
    if (!window.confirm('Unpublish the public film? Visitors will see a quiet private pause screen.')) return;
    setBusy(true);
    try {
      await unpublishProject(workspace.project.id);
      await onRefresh();
      onStatus('Public film unpublished.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (v: ProjectVersionDoc) => {
    if (!window.confirm(`Restore version v${v.versionNumber} ("${v.label}") into your draft? Publish afterward to make it live.`)) {
      return;
    }
    setBusy(true);
    try {
      await restoreSnapshotToProject(workspace.project.id, v.snapshot, workspace);
      await onRefresh();
      onStatus(`Restored version v${v.versionNumber} into draft.`);
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackup = () => {
    const data = buildBackupExport(workspace);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `our-little-universe-backup-v${workspace.project.activeVersion || 1}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    onStatus('Backup JSON downloaded.');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const validated = validateBackupJson(text);
      setPendingImport(validated);
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Invalid backup file.');
    }
  };

  const applyPendingImport = async () => {
    if (!pendingImport) return;
    setBusy(true);
    try {
      await restoreSnapshotToProject(
        workspace.project.id,
        {
          ...pendingImport.project,
          status: 'unpublished',
          versionNumber: workspace.project.activeVersion || 1,
          scenes: pendingImport.scenes,
          memories: pendingImport.memories,
          collections: pendingImport.collections,
          media: pendingImport.media,
          audioTracks: pendingImport.audioTracks,
        },
        workspace
      );
      setPendingImport(null);
      await onRefresh();
      onStatus('Backup imported into draft. Review and publish when ready.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Publish Controls */}
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display-serif text-3xl text-[#fff9ee]">Publishing & Visibility</h2>
            <p className="text-xs text-[#c7b4e8]/70 mt-1">
              Status: <span className="text-[#ecd6a8] capitalize">{workspace.project.status}</span> · Live version:{' '}
              <span className="tabular-nums-clean">v{workspace.project.activeVersion || 0}</span>
            </p>
          </div>
          {workspace.project.status === 'published' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleUnpublish()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#e598aa]/30 text-xs text-[#e598aa] hover:bg-[#e598aa]/10"
            >
              <EyeOff className="w-3.5 h-3.5" />
              Unpublish film
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <input
            type="text"
            placeholder="Release note (e.g. Added Murree & Islamabad photos)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/20 text-sm text-[#fff9ee]"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePublish()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold hover:bg-[#ecd6a8] disabled:opacity-50"
          >
            <Rocket className="w-4 h-4" />
            {busy ? 'Publishing…' : 'Publish New Version'}
          </button>
        </div>
      </div>

      {/* Backup Export & Import */}
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] p-6 flex flex-col gap-4">
        <h3 className="text-sm font-semibold text-[#fff9ee]">Project Backup (JSON)</h3>
        <p className="text-xs text-[#c7b4e8]/65">
          Export all scenes, letter settings, timeline dates, collections, and media references as a portable backup file.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#d8b46e]/40 text-xs text-[#ecd6a8] hover:bg-[#d8b46e]/12"
          >
            <Download className="w-3.5 h-3.5" />
            Export Backup JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => void handleImportFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#c7b4e8]/25 text-xs text-[#f7f3f9] hover:bg-white/5"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Backup JSON
          </button>
        </div>

        {pendingImport && (
          <div className="mt-2 rounded-lg border border-[#d8b46e]/40 bg-[#d8b46e]/8 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#fff9ee]">
              <p className="font-semibold">Ready to import backup ({new Date(pendingImport.exportedAt).toLocaleString()})</p>
              <p className="text-[#c7b4e8]/80 mt-0.5 tabular-nums-clean">
                {pendingImport.scenes.length} scenes · {pendingImport.memories.length} memories · {pendingImport.collections.length} collections
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="px-3 py-1.5 rounded-lg border border-[#c7b4e8]/25 text-xs text-[#c7b4e8]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void applyPendingImport()}
                className="px-4 py-1.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-xs font-semibold"
              >
                Apply to draft
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Immutable Version History */}
      <div className="rounded-xl border border-[#c7b4e8]/15 bg-[#110a1c] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#c7b4e8]/12 flex items-center gap-2">
          <History className="w-4 h-4 text-[#d8b46e]" />
          <h3 className="text-sm font-semibold text-[#fff9ee]">Version History</h3>
        </div>
        {workspace.versions.length === 0 ? (
          <p className="p-6 text-xs text-[#c7b4e8]/60">No published versions recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#c7b4e8]/10">
            {workspace.versions.map((v) => (
              <div key={v.id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-[#fff9ee] font-medium">
                    <span className="tabular-nums-clean text-[#d8b46e] mr-2">v{v.versionNumber}</span>
                    {v.label}
                  </p>
                  <p className="text-xs text-[#c7b4e8]/60 mt-0.5 tabular-nums-clean">
                    {v.createdAt ? new Date(v.createdAt).toLocaleString() : 'Saved'} · {v.snapshot?.scenes?.length || 0} scenes
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRestore(v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#c7b4e8]/25 text-xs text-[#f7f3f9] hover:bg-white/5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore to draft
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
