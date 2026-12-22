import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CloseIcon,
  HeroRunPlayIcon,
  ClockIcon,
  AwardIcon,
  TutorialsIcon,
  CheckCircleIcon,
  TemplatesIcon,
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
      {/* Header */}
      <div className="tutorials-hub-header">
        <div className="hub-title-group">
          <div className="hub-title-badge">
            <TutorialsIcon size={20} className="hub-title-icon" />
            <h1 id="tutorials-modal-title">Interactive Tutorials</h1>
          </div>
          <p className="hub-subtitle">
            Structured step-by-step interactive lessons covering core programming constructs.
          </p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="hub-close-btn" aria-label="Close tutorials">
            <CloseIcon size={16} />
          </button>
        )}
      </div>

        {/* Navigation & Tabs */}
        <div className="hub-nav-bar">
          <div className="hub-lang-tabs">
            <button
              className={`hub-lang-tab ${selectedLanguage === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedLanguage('all')}
            >
              <TemplatesIcon size={15} className="tab-icon" />
              <span>All Tutorials</span>
              <span className="hub-count-pill">{allTutorials.length}</span>
            </button>
            <button
              className={`hub-lang-tab ${selectedLanguage === 'python' ? 'active' : ''}`}
              onClick={() => setSelectedLanguage('python')}
            >
              <LangBadgeIcon language="python" size={15} className="tab-icon python" />
              <span>Python</span>
              <span className="hub-count-pill">{PYTHON_TUTORIALS.length}</span>
            </button>
            <button
              className={`hub-lang-tab ${selectedLanguage === 'javascript' ? 'active' : ''}`}
              onClick={() => setSelectedLanguage('javascript')}
            >
              <LangBadgeIcon language="javascript" size={15} className="tab-icon javascript" />
              <span>JavaScript</span>
              <span className="hub-count-pill">{JAVASCRIPT_TUTORIALS.length}</span>
            </button>
            <button
              className={`hub-lang-tab ${selectedLanguage === 'java' ? 'active' : ''}`}
              onClick={() => setSelectedLanguage('java')}
            >
              <LangBadgeIcon language="java" size={15} className="tab-icon java" />
              <span>Java</span>
              <span className="hub-count-pill">{JAVA_TUTORIALS.length}</span>
            </button>
          </div>

          <div className="hub-search-controls">
            <div className="hub-search-box">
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
          </div>
        </div>

        {/* Difficulty Filter Chips */}
        <div className="hub-filter-chips-row">
          <div className="hub-chip-group">
            <span className="hub-filter-label">Level:</span>
            {['All', 'Beginner', 'Intermediate'].map((diff) => (
              <button
                key={diff}
                className={`hub-filter-chip ${selectedDifficulty === diff ? 'active' : ''}`}
                onClick={() => setSelectedDifficulty(diff)}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* Tutorials Grid */}
        <div className="tutorials-hub-content">
          {filteredTutorials.length === 0 ? (
            <div className="hub-empty-state">
              <div className="empty-icon-wrap">
                <SearchIcon size={24} />
              </div>
              <h3>No tutorials found</h3>
              <p>Try clearing your search query or switching to another language tab.</p>
              <button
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
            <div className="tutorials-card-grid">
              {filteredTutorials.map((tut) => {
                const diffStyle = getDifficultyColor(tut.difficulty);
                const prog = progressById[tut.id];
                const isCompleted = Boolean(prog?.completed);
                const inProgress = Boolean(!isCompleted && prog && prog.stageIndex > 0);
                let actionLabel = 'Start Tutorial';
                if (isCompleted) actionLabel = 'Replay Tutorial';
                else if (inProgress) actionLabel = `Continue (Step ${prog.stageIndex + 1})`;
                else if (tut.language !== currentLanguage) actionLabel = `Start (${tut.language.toUpperCase()})`;

                return (
                  <motion.div
                    key={tut.id}
                    className="tutorial-mission-card"
                    whileHover={{ y: -3, transition: { duration: 0.15 } }}
                  >
                    <div className="tutorial-card-top">
                      <div className="tutorial-badges-row">
                        <span
                          className="hub-diff-badge"
                          style={{
                            backgroundColor: diffStyle.bg,
                            borderColor: diffStyle.border,
                            color: diffStyle.text,
                          }}
                        >
                          <AwardIcon size={13} className="badge-inline-icon" />
                          {tut.difficulty}
                        </span>
                        <span className="hub-time-badge">
                          <ClockIcon size={13} className="badge-inline-icon" />
                          {tut.estimatedTime}
                        </span>
                        <span className="tutorial-stages-pill">
                          <TemplatesIcon size={13} className="badge-inline-icon" />
                          {tut.stages?.length || 0} Steps
                        </span>
                        {isCompleted && (
                          <span className="tutorial-status-pill done">
                            <CheckCircleIcon size={13} />
                            Done
                          </span>
                        )}
                        {inProgress && (
                          <span className="tutorial-status-pill active">
                            {prog.stageIndex + 1}/{prog.totalStages}
                          </span>
                        )}
                        <span className="hub-lang-tag">
                          {renderLangIcon(tut.language, TutorialsIcon)}
                          <span>{tut.language}</span>
                        </span>
                      </div>

                      <h3 className="tutorial-mission-title">{tut.title}</h3>

                      {tut.learningObjectives && tut.learningObjectives.length > 0 && (
                        <div className="tutorial-goals-preview">
                          <span className="goals-heading">Learning Objectives:</span>
                          <ul>
                            {tut.learningObjectives.slice(0, 2).map((obj, idx) => (
                              <li key={idx}>
                                <CheckCircleIcon size={13} className="goal-check-icon" />
                                <span>{obj}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="tutorial-card-footer">
                      <button
                        className="tutorial-start-mission-btn"
                        onClick={() => onSelectTutorial(tut)}
                        title={tut.language !== currentLanguage ? `Starts tutorial and switches workspace to ${tut.language.toUpperCase()}` : actionLabel}
                      >
                        <HeroRunPlayIcon size={13} />
                        {actionLabel}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="hub-footer">
          <span className="hub-footer-count">
            Showing <strong>{filteredTutorials.length}</strong> of{' '}
            <strong>{allTutorials.length}</strong> interactive tutorials
          </span>
          {onClose && (
            <button onClick={onClose} className="hub-footer-close">
              <CloseIcon size={14} />
              Close
            </button>
          )}
        </div>
    </dialog>
  );
};

export default TutorialsList;
