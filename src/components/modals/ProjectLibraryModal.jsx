import React, { useEffect, useRef, useState } from 'react';
import { useModalDialog } from '../../utils/useModalDialog';
import {
  listSavedProjects,
  popLatestRecoverySnapshot,
  saveNamedProject,
  deleteSavedProject,
  duplicateSavedProject,
  encodeProjectShareHash,
  exportClassroomBundle,
  importClassroomBundle,
} from '../../utils/workspaceStorage';
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  FolderIcon,
  HeroRunPlayIcon,
  LangBadgeIcon,
  LoadIcon,
  SaveIcon,
  ShareIcon,
} from '../icons/StudioIcons';
import './ProjectLibraryModal.css';

export default function ProjectLibraryModal({
  isOpen,
  onClose,
  currentLanguage = 'python',
  onGetWorkspaceXml,
  onLoadProjectData,
  onImportXmlFile,
  onExportXmlFile,
  onToast,
}) {
  const [projects, setProjects] = useState([]);
  const [projectName, setProjectName] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const bundleInputRef = useRef(null);
  const copyTimerRef = useRef(null);
  const dialogRef = useModalDialog({ isOpen, onClose, allowDismiss: true });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setProjects(listSavedProjects());
      setProjectName('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const refresh = () => setProjects(listSavedProjects());

  const handleSaveSnapshot = (e) => {
    e.preventDefault();
    const xml = onGetWorkspaceXml?.() || '';
    if (!xml || !xml.includes('<block')) {
      onToast?.('Place at least one block before saving a project snapshot.', 'info');
      return;
    }
    const created = saveNamedProject({
      name: projectName.trim() || `${currentLanguage.toUpperCase()} Studio Project`,
      language: currentLanguage,
      xml,
    });
    if (created) {
      setProjectName('');
      refresh();
      onToast?.(`Saved "${created.name}" to local library`, 'success');
    }
  };

  const handleCopyShareLink = async (projOrCurrent, key = 'current') => {
    const payload = projOrCurrent || {
      name: projectName.trim() || `${currentLanguage.toUpperCase()} Shared Sketch`,
      language: currentLanguage,
      xml: onGetWorkspaceXml?.() || '',
    };
    if (!payload.xml || !payload.xml.includes('<block')) {
      onToast?.('Add blocks to the canvas first to create a share URL.', 'info');
      return;
    }
    const hash = encodeProjectShareHash(payload);
    if (!hash) {
      onToast?.('Project is too large for a URL hash share link; export XML instead.', 'error');
      return;
    }
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedId(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedId(null), 2000);
      onToast?.('Share link copied to clipboard', 'success');
    } catch {
      window.location.hash = hash;
      onToast?.('Share URL written to browser address bar', 'info');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="project-library-title"
      className="native-modal-dialog project-library-dialog"
    >
      <div className="project-library-header">
        <div className="project-library-title-wrap">
          <FolderIcon size={20} />
          <div>
            <h1 id="project-library-title">Project Library & Share</h1>
            <p>Save named studio snapshots locally, import/export XML, or copy a sharable URL.</p>
          </div>
        </div>
        <button
          type="button"
          className="project-library-close"
          onClick={onClose}
          aria-label="Close project library"
        >
          <CloseIcon size={15} />
        </button>
      </div>

      <form className="project-save-bar" onSubmit={handleSaveSnapshot}>
        <input
          type="text"
          className="project-name-input"
          placeholder="Name current workspace (e.g., Rocket Sim v2)..."
          aria-label="Project name"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
        />
        <button type="submit" className="proj-btn primary">
          <SaveIcon size={14} />
          <span>Save Snapshot</span>
        </button>
        <button
          type="button"
          className="proj-btn secondary"
          onClick={() => handleCopyShareLink(null, 'current')}
          title="Copy URL hash link for current workspace"
        >
          {copiedId === 'current' ? <CheckIcon size={14} /> : <ShareIcon size={14} />}
          <span>{copiedId === 'current' ? 'Copied' : 'Share URL'}</span>
        </button>
      </form>

      <div className="project-file-io-row">
        <span className="project-section-label">Saved Projects ({projects.length})</span>
        <div className="project-file-io-actions">
          <button
            type="button"
            className="proj-mini-btn"
            onClick={() => {
              const snap = popLatestRecoverySnapshot(currentLanguage) || popLatestRecoverySnapshot();
              if (!snap) {
                onToast?.('No recent pre-switch recovery snapshot found.', 'info');
                return;
              }
              onClose?.();
              onLoadProjectData?.({ name: snap.label, language: snap.language, xml: snap.xml });
            }}
            title="Restore your most recent canvas before switching templates or clearing"
          >
            <span>Restore Previous Work</span>
          </button>
          <button
            type="button"
            className="proj-mini-btn"
            onClick={() => {
              onClose?.();
              onImportXmlFile?.();
            }}
          >
            <LoadIcon size={13} />
            <span>Import .xml File</span>
          </button>
          <button
            type="button"
            className="proj-mini-btn"
            onClick={() => onExportXmlFile?.()}
          >
            <DownloadIcon size={13} />
            <span>Export .xml File</span>
          </button>
          <button
            type="button"
            className="proj-mini-btn"
            onClick={() => bundleInputRef.current?.click()}
            title="Import projects & Play Lab badges from a Classroom Pack (.json)"
          >
            <LoadIcon size={13} />
            <span>Import Pack (.json)</span>
          </button>
          <button
            type="button"
            className="proj-mini-btn"
            onClick={() => {
              const json = exportClassroomBundle();
              const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'codeasthram-classroom-pack.json';
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1200);
              onToast?.('Exported Classroom Pack (.json)', 'success');
            }}
            title="Download all saved projects and badges as a Classroom Pack (.json)"
          >
            <DownloadIcon size={13} />
            <span>Export Pack (.json)</span>
          </button>
          <input
            ref={bundleInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              ev.target.value = '';
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                try {
                  const res = importClassroomBundle(String(reader.result || ''));
                  refresh();
                  onToast?.(
                    `Imported ${res.importedProjects} project(s) and ${res.restoredChallenges} badge(s).`,
                    'success'
                  );
                } catch (err) {
                  onToast?.(err?.message || 'Could not import Classroom Pack.', 'error');
                }
              };
              reader.readAsText(file);
            }}
          />
        </div>
      </div>

      <div className="project-library-list">
        {projects.length === 0 ? (
          <div className="project-empty-state">
            No saved snapshots yet. Name your current blocks above and click <strong>Save Snapshot</strong>.
          </div>
        ) : (
          projects.map((proj) => (
            <div key={proj.id} className="project-library-row">
              <div className="project-row-meta">
                <LangBadgeIcon language={proj.language} size={22} />
                <div className="project-row-copy">
                  <span className="project-row-title">{proj.name}</span>
                  <span className="project-row-date">
                    {(proj.language || 'python').toUpperCase()} · {new Date(proj.updatedAt || Date.now()).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="project-row-actions">
                <button
                  type="button"
                  className="proj-mini-btn accent"
                  onClick={() => {
                    onLoadProjectData?.(proj);
                    onClose?.();
                  }}
                >
                  <HeroRunPlayIcon size={12} />
                  <span>Open</span>
                </button>
                <button
                  type="button"
                  className="proj-mini-btn"
                  title="Copy Share Link"
                  onClick={() => handleCopyShareLink(proj, proj.id)}
                >
                  {copiedId === proj.id ? <CheckIcon size={13} /> : <ShareIcon size={13} />}
                </button>
                <button
                  type="button"
                  className="proj-mini-btn"
                  title="Duplicate Snapshot"
                  onClick={() => {
                    duplicateSavedProject(proj.id);
                    refresh();
                  }}
                >
                  <CopyIcon size={13} />
                </button>
                <button
                  type="button"
                  className="proj-mini-btn danger"
                  title="Delete Snapshot"
                  onClick={() => {
                    deleteSavedProject(proj.id);
                    refresh();
                  }}
                >
                  <CloseIcon size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </dialog>
  );
}
