import React, { useState } from 'react';

export default function PostMortemForm({ postMortemText, onSubmit, onCancel }) {
  const [reportText, setReportText] = useState(postMortemText || '');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit({
      post_mortem: reportText,
      rating: parseInt(rating),
      feedback: feedback
    });
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-slate-950 border border-cyan-950/60 rounded-xl max-w-2xl w-full p-6 space-y-5 shadow-[0_0_50px_rgba(6,182,212,0.15)] max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-start border-b border-slate-900 pb-3">
          <div>
            <h2 className="text-base font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400 font-mono uppercase">
              Incident Post-Mortem Report
            </h2>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
              Review incident logs and document reflections to optimize future similarity retrieval.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-500 hover:text-slate-300 font-mono text-xs cursor-pointer"
          >
            ✕ CLOSE
          </button>
        </div>

        <div className="space-y-4">
          {/* Post-Mortem MD Text Area */}
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase font-semibold">
              Draft Post-Mortem (Markdown Format)
            </label>
            <textarea
              rows="12"
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              required
              className="w-full text-xs bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg p-3 outline-none text-slate-300 font-mono leading-relaxed"
            />
          </div>

          {/* Rating and feedback */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-900/60 pt-4">
            <div className="md:col-span-1">
              <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase font-semibold">
                Runbook Accuracy Score
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded p-1.5 text-xs text-slate-300 font-mono w-16 focus:border-cyan-500 outline-none"
                >
                  <option value="5">5 ★ (Perfect)</option>
                  <option value="4">4 ★ (Good)</option>
                  <option value="3">3 ★ (Average)</option>
                  <option value="2">2 ★ (Poor)</option>
                  <option value="1">1 ★ (Useless)</option>
                </select>
                <span className="text-[10px] text-slate-500 font-mono font-semibold">/ 5 STARS</span>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase font-semibold">
                Reflections & New Learnings (Reflect Step)
              </label>
              <input
                type="text"
                placeholder="e.g. Next time configure threshold at 15 reqs/sec rather than 5."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="w-full text-xs bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-1.5 outline-none text-slate-300 font-mono"
              />
              <p className="text-[9px] text-slate-500 font-mono mt-1">
                Reflections are blended into the semantic embedding to improve future recall matching.
              </p>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex justify-end gap-3 border-t border-slate-900/60 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded text-xs font-mono font-semibold text-slate-400 cursor-pointer"
          >
            DISCARD
          </button>
          
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-xs font-mono font-bold text-slate-950 rounded shadow-[0_0_20px_rgba(6,182,212,0.25)] flex items-center gap-1.5 cursor-pointer"
          >
            {submitting ? (
              <>
                <span className="animate-spin h-3.5 w-3.5 border-2 border-slate-950 border-t-transparent rounded-full"></span>
                COMMITTING...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-slate-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                COMMIT TO HINDSIGHT
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
