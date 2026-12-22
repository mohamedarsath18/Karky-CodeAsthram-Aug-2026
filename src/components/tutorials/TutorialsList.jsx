import React, { useState, useEffect, useMemo } from 'react';
import {
  CloseIcon,
  HeroRunPlayIcon,
  ClockIcon,
  TutorialsIcon,
  CheckCircleIcon,
  SearchIcon,
  LangBadgeIcon,
} from '../icons/StudioIcons';
import {
  PYTHON_TUTORIALS,
  JAVASCRIPT_TUTORIALS,
  JAVA_TUTORIALS,
} from '../../tutorials';
import { getDifficultyColor, renderLangIcon } from '../../utils/uiHelpers';
import { useModalDialog } from '../../utils/useModalDialog';
import { getAllTutorialProgress } from '../../utils/workspaceStorage';

const TutorialsList = ({ tutorials, onSelectTutorial, onClose, currentLanguage = 'python' }) => {
  const [selectedLanguage, setSelectedLanguage] = useState(currentLanguage || 'all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const progressById = useMemo(() => getAllTutorialProgress(), []);
  const dialogRef = useModalDialog({ isOpen: true, onClose, allowDismiss: true });

  const allTutorials = useMemo(() => {
    return [
      ...PYTHON_TUTORIALS.map(t => ({ ...t, language: 'python' })),
      ...JAVASCRIPT_TUTORIALS.map(t => ({ ...t, language: 'javascript' })),
      ...JAVA_TUTORIALS.map(t => ({ ...t, language: 'java' })),
    ];
  }, []);

  useEffect(() => {
    if (currentLanguage) {
      setSelectedLanguage(currentLanguage);
    }
  }, [currentLanguage]);

  const filteredTutorials = useMemo(() => {
    return allTutorials.filter(tut => {
      const matchesLang = selectedLanguage === 'all' || tut.language === selectedLanguage;
      const matchesDiff = selectedDifficulty === 'All' || tut.difficulty === selectedDifficulty;
      const matchesSearch =
        tut.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tut.learningObjectives?.some(obj => obj.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesLang && matchesDiff && matchesSearch;
    });
  }, [allTutorials, selectedLanguage, selectedDifficulty, searchTerm]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="tutorials-modal-title"
      className="native-modal-dialog tutorials-hub-modal"
    >
      {/* Unified Modern Header */}
      <header className="tpl-header">
        <div className="tpl-header-brand">
          <TutorialsIcon size={19} className="hub-title-icon" />
          <h1 id="tutorials-modal-title">Tutorials</h1>
          <span className="tpl-header-count">
            {filteredTutorials.length}
            {filteredTutorials.length !== allTutorials.length ? ` / ${allTutorials.length}` : ''}
          </span>
        </div>

        <div className="hub-lang-tabs" role="group" aria-label="Filter by language">
          <button
            type="button"
            className={`hub-lang-tab ${selectedLanguage === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedLanguage('all')}
          >
            <span>All</span>
            <span className="hub-count-pill">{allTutorials.length}</span>
          </button>
          <button
            type="button"
            className={`hub-lang-tab ${selectedLanguage === 'python' ? 'active' : ''}`}
            onClick={() => setSelectedLanguage('python')}
          >
            <LangBadgeIcon language="python" size={14} className="tab-icon python" />
            <span>Python</span>
          </button>
          <button
            type="button"
            className={`hub-lang-tab ${selectedLanguage === 'javascript' ? 'active' : ''}`}
            onClick={() => setSelectedLanguage('javascript')}
          >
            <LangBadgeIcon language="javascript" size={14} className="tab-icon javascript" />
            <span>JavaScript</span>
          </button>
          <button
            type="button"
            className={`hub-lang-tab ${selectedLanguage === 'java' ? 'active' : ''}`}
            onClick={() => setSelectedLanguage('java')}
          >
            <LangBadgeIcon language="java" size={14} className="tab-icon java" />
            <span>Java</span>
          </button>
        </div>

        {onClose && (
          <button type="button" onClick={onClose} className="hub-close-btn" aria-label="Close tutorials">
            <CloseIcon size={16} />
          </button>
        )}
      </header>

      {/* Single Compact Search & Level Strip */}
      <div className="tpl-filter-strip">
        <div className="hub-search-box tpl-search-box">
          <SearchIcon size={15} className="hub-search-icon" />
          <input
            type="text"
            aria-label="Search tutorials"
            autoFocus
            placeholder="Search tutorials..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="hub-search-input"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="hub-search-clear"
              aria-label="Clear search"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>

        <div className="tpl-segmented-group" role="group" aria-label="Filter by difficulty">
          {['All', 'Beginner', 'Intermediate'].map((diff) => (
            <button
              key={diff}
              type="button"
              className={`tpl-seg-btn ${selectedDifficulty === diff ? 'active' : ''}`}
              onClick={() => setSelectedDifficulty(diff)}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {/* Tutorials Grid */}
      <div className="hub-content-container tutorials-hub-content">
        {filteredTutorials.length === 0 ? (
          <div className="hub-empty-state">
            <div className="empty-icon-wrap">
              <SearchIcon size={24} />
            </div>
            <h3>No tutorials match</h3>
            <p>Try clearing your search or choosing another language.</p>
            <button
              type="button"
              className="hub-reset-filters-btn"
              onClick={() => {
                setSearchTerm('');
                setSelectedDifficulty('All');
                setSelectedLanguage('all');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="tpl-grid tutorials-card-grid">
            {filteredTutorials.map((tut) => {
              const diffStyle = getDifficultyColor(tut.difficulty);
              const prog = progressById[tut.id];
              const isCompleted = Boolean(prog?.completed);
              const inProgress = Boolean(!isCompleted && prog && prog.stageIndex > 0);
              const langName =
                tut.language === 'javascript' ? 'JavaScript' : tut.language === 'java' ? 'Java' : 'Python';
              let actionLabel = 'Start';
              if (isCompleted) actionLabel = 'Replay';
              else if (inProgress) actionLabel = `Continue (${prog.stageIndex + 1}/${prog.totalStages})`;
              else if (tut.language !== currentLanguage) actionLabel = `Start (${langName})`;

              return (
                <article key={tut.id} className="tpl-card tutorial-mission-card">
                  <header className="tpl-card-meta">
                    <span className="tpl-card-lang">
                      {renderLangIcon(tut.language, TutorialsIcon)}
                      <span>{langName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tut.stages?.length || 0} steps</span>
                    </span>
                    <span className="tpl-card-time">
                      <ClockIcon size={12} />
                      {tut.estimatedTime}
                    </span>
                  </header>

                  <h3 className="hub-card-title">{tut.title}</h3>

                  {tut.learningObjectives && tut.learningObjectives.length > 0 ? (
                    <ul className="tpl-tut-goals">
                      {tut.learningObjectives.slice(0, 2).map((obj, idx) => (
                        <li key={idx}>
                          <CheckCircleIcon size={13} className="goal-check-icon" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="hub-card-desc">Guided interactive blocks lesson.</p>
                  )}

                  <footer className="tpl-card-footer">
                    {isCompleted ? (
                      <span className="tutorial-status-pill done">
                        <CheckCircleIcon size={12} />
                        Done
                      </span>
                    ) : (
                      <span className="tpl-level-dot-label" style={{ color: diffStyle.text }}>
                        <span
                          className="tpl-level-dot"
                          style={{ backgroundColor: diffStyle.text }}
                          aria-hidden="true"
                        />
                        {tut.difficulty}
                      </span>
                    )}

                    <button
                      type="button"
                      className="tpl-btn-primary"
                      onClick={() => onSelectTutorial(tut)}
                    >
                      <HeroRunPlayIcon size={12} />
                      <span>{actionLabel}</span>
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </dialog>
  );
};

export default TutorialsList;
