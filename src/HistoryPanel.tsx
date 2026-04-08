import React, { useState, useEffect } from 'react';
import { useAuth, AnalysisHistoryItem } from './auth';

interface HistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  darkMode: boolean;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ isOpen, onClose, darkMode }) => {
  const { isAuthenticated, user, getHistory, deleteHistoryItem, clearHistory } = useAuth();
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [filterPersona, setFilterPersona] = useState<string>('all');

  // Refresh history when panel opens
  useEffect(() => {
    if (isOpen && isAuthenticated) {
      setHistory(getHistory());
    }
  }, [isOpen, isAuthenticated, getHistory]);

  if (!isOpen) return null;

  // If not authenticated, show login prompt
  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-4 pb-0 sm:pb-0" onClick={onClose}>
        <div
          className={`${darkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'} rounded-t-2xl sm:rounded-2xl shadow-2xl p-8 max-w-lg w-full relative max-h-[90vh]`}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className={`absolute top-4 right-4 p-2 rounded-lg transition ${darkMode ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
          >
            ✕
          </button>

          <div className="text-center py-8">
            <div className="text-6xl mb-4">🔒</div>
            <h2 className="text-2xl font-bold mb-3">Sign In Required</h2>
            <p className={`${darkMode ? 'text-gray-400' : 'text-gray-500'} mb-6 max-w-sm mx-auto`}>
              Your analysis history is protected. Please sign in or create an account to view and save your past analyses.
            </p>
            <div className={`p-4 rounded-xl mb-6 text-left ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
              <h3 className="font-semibold text-sm mb-2">🛡️ Why authentication?</h3>
              <ul className={`text-xs space-y-1.5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                <li>• Your history contains sensitive career data</li>
                <li>• Only you should be able to access your analyses</li>
                <li>• Resume text is NEVER stored — only scores & metadata</li>
                <li>• All data stays on YOUR device (localStorage)</li>
              </ul>
            </div>
            <p className={`text-sm ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
              Click the <strong>👤 Sign In</strong> button in the navbar to get started.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Filtered history
  const filteredHistory = filterPersona === 'all'
    ? history
    : history.filter(h => h.persona === filterPersona);

  // Get unique personas in history
  const personas = [...new Set(history.map(h => h.persona))];

  const handleDelete = (id: string) => {
    deleteHistoryItem(id);
    setHistory(prev => prev.filter(h => h.id !== id));
  };

  const handleClearAll = () => {
    clearHistory();
    setHistory([]);
    setShowClearConfirm(false);
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-green-600 dark:text-green-400';
    if (score >= 50) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 75) return 'bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800';
    if (score >= 50) return 'bg-amber-100 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800';
    return 'bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800';
  };

  const getPersonaIcon = (persona: string) => {
    const icons: Record<string, string> = { google: '🌐', startup: '🚀', campus: '🏛️', faang: '💎' };
    return icons[persona] || '👤';
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Stats
  const avgScore = history.length > 0 ? Math.round(history.reduce((sum, h) => sum + h.matchScore, 0) / history.length) : 0;
  const bestScore = history.length > 0 ? Math.max(...history.map(h => h.matchScore)) : 0;
  const totalAnalyses = history.length;

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-0 sm:px-4" onClick={onClose}>
      <div
        className={`${darkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'} rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-3xl relative max-h-[92vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`p-6 border-b ${darkMode ? 'border-gray-800' : 'border-gray-200'} flex-shrink-0`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-3xl">📊</div>
              <div>
                <h2 className="text-xl font-bold">Analysis History</h2>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {user?.name}'s past resume analyses
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition ${darkMode ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              ✕
            </button>
          </div>

          {/* Stats Bar */}
          {history.length > 0 && (
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className={`p-3 rounded-xl text-center ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                <p className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">{totalAnalyses}</p>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Analyses</p>
              </div>
              <div className={`p-3 rounded-xl text-center ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">{avgScore}%</p>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Avg Score</p>
              </div>
              <div className={`p-3 rounded-xl text-center ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                <p className="text-2xl font-extrabold text-green-600 dark:text-green-400">{bestScore}%</p>
                <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Best Score</p>
              </div>
            </div>
          )}

          {/* Filters + Clear */}
          {history.length > 0 && (
            <div className="flex items-center justify-between mt-4 gap-3">
              <div className="flex gap-2 overflow-x-auto">
                <button
                  onClick={() => setFilterPersona('all')}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                    filterPersona === 'all'
                      ? 'bg-blue-600 text-white'
                      : darkMode ? 'bg-gray-800 text-gray-400 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  All ({history.length})
                </button>
                {personas.map(p => (
                  <button
                    key={p}
                    onClick={() => setFilterPersona(p)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                      filterPersona === p
                        ? 'bg-blue-600 text-white'
                        : darkMode ? 'bg-gray-800 text-gray-400 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {getPersonaIcon(p)} {p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>

              {!showClearConfirm ? (
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                    darkMode ? 'text-red-400 hover:bg-red-900/20' : 'text-red-600 hover:bg-red-50'
                  }`}
                >
                  🗑️ Clear All
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-500">Sure?</span>
                  <button
                    onClick={handleClearAll}
                    className="px-3 py-1.5 rounded-full text-xs font-bold bg-red-600 text-white hover:bg-red-700 transition"
                  >
                    Yes, Delete All
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className={`px-3 py-1.5 rounded-full text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-6xl mb-4">📭</div>
              <h3 className="text-xl font-bold mb-2">No Analyses Yet</h3>
              <p className={`${darkMode ? 'text-gray-400' : 'text-gray-500'} max-w-sm mx-auto`}>
                {history.length === 0
                  ? 'Upload a resume and run your first analysis. Your results will be saved here automatically.'
                  : 'No results match the selected filter.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border overflow-hidden transition ${
                    darkMode
                      ? 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
                      : 'bg-white border-gray-200 hover:border-gray-300'
                  } ${expandedItem === item.id ? (darkMode ? 'border-blue-700' : 'border-blue-300') : ''}`}
                >
                  {/* Collapsed Row */}
                  <button
                    onClick={() => setExpandedItem(expandedItem === item.id ? null : item.id)}
                    className="w-full text-left p-4 flex items-center gap-4"
                  >
                    {/* Score Badge */}
                    <div className={`w-14 h-14 flex-shrink-0 flex items-center justify-center rounded-xl border font-extrabold text-lg ${getScoreBg(item.matchScore)} ${getScoreColor(item.matchScore)}`}>
                      {item.matchScore}%
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg">{getPersonaIcon(item.persona)}</span>
                        <span className="font-semibold text-sm truncate">{item.personaName}</span>
                      </div>
                      <p className={`text-xs truncate ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        {item.jdTitle}
                      </p>
                    </div>

                    {/* Time + Arrow */}
                    <div className="flex-shrink-0 text-right">
                      <p className={`text-xs font-medium ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        {formatDate(item.timestamp)}
                      </p>
                      <span className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                        {expandedItem === item.id ? '▲' : '▼'}
                      </span>
                    </div>
                  </button>

                  {/* Expanded Details */}
                  {expandedItem === item.id && (
                    <div className={`p-4 border-t ${darkMode ? 'border-gray-700 bg-gray-800/30' : 'border-gray-100 bg-gray-50/50'}`}>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                        <div className={`p-3 rounded-lg text-center ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
                          <p className="text-lg font-bold text-green-600">{item.matchedKeywordsCount}</p>
                          <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Matched</p>
                        </div>
                        <div className={`p-3 rounded-lg text-center ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
                          <p className="text-lg font-bold text-red-600">{item.missingKeywordsCount}</p>
                          <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Missing</p>
                        </div>
                        <div className={`p-3 rounded-lg text-center ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
                          <p className="text-lg font-bold text-blue-600">{item.projectedScore}%</p>
                          <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Projected</p>
                        </div>
                        <div className={`p-3 rounded-lg text-center ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
                          <p className="text-lg font-bold text-amber-600">{item.feedbackCount}</p>
                          <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Feedback</p>
                        </div>
                      </div>

                      {/* Strengths & Weaknesses */}
                      <div className="grid sm:grid-cols-2 gap-3 mb-4">
                        <div>
                          <p className="text-xs font-semibold text-green-600 dark:text-green-400 mb-1.5">✅ Strongest</p>
                          <div className="flex flex-wrap gap-1">
                            {item.strongestSections.map((s, i) => (
                              <span key={i} className={`px-2 py-0.5 rounded-full text-xs ${
                                darkMode ? 'bg-green-900/30 text-green-300' : 'bg-green-100 text-green-700'
                              }`}>
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-1.5">⚠️ Weakest</p>
                          <div className="flex flex-wrap gap-1">
                            {item.weakestSections.map((s, i) => (
                              <span key={i} className={`px-2 py-0.5 rounded-full text-xs ${
                                darkMode ? 'bg-red-900/30 text-red-300' : 'bg-red-100 text-red-700'
                              }`}>
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Top Feedback */}
                      {item.topFeedback && (
                        <div className={`p-3 rounded-lg mb-3 ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
                          <p className="text-xs font-semibold mb-1">🎯 Top Feedback:</p>
                          <p className={`text-xs ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                            {item.topFeedback}
                          </p>
                        </div>
                      )}

                      {/* Delete button */}
                      <div className="flex justify-end">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(item.id);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                            darkMode ? 'text-red-400 hover:bg-red-900/20' : 'text-red-600 hover:bg-red-50'
                          }`}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`p-4 border-t flex-shrink-0 ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}>
          <p className={`text-xs text-center ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
            🔒 History is stored locally on this device. Only accessible when signed in as <strong>{user?.email}</strong>.
            <br />
            Resume PDFs/text are never saved — only analysis scores and metadata.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HistoryPanel;
