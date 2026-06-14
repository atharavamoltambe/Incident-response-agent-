import React, { useState, useEffect } from 'react';

export default function MemoryBank() {
  const [memories, setMemories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  // Add new knowledge state
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('fact');
  const [showAddForm, setShowAddForm] = useState(false);
  const [addMessage, setAddMessage] = useState('');

  const fetchMemories = async (query = '', category = '') => {
    setLoading(true);
    try {
      let url = 'http://localhost:8000/api/memory';
      const params = [];
      if (query) {
        params.push(`query=${encodeURIComponent(query)}`);
        setIsSearching(true);
      } else {
        setIsSearching(false);
      }
      if (category) params.push(`category=${category}`);
      
      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      setMemories(data.results || []);
    } catch (err) {
      console.error("Error querying Hindsight memory database:", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMemories('', filterCategory);
  }, [filterCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchMemories(searchQuery, filterCategory);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    fetchMemories('', filterCategory);
  };

  const handleAddMemory = async (e) => {
    e.preventDefault();
    if (!newTitle || !newContent) return;

    try {
      const res = await fetch('http://localhost:8000/api/memory/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: newCategory,
          title: newTitle,
          content: newContent
        })
      });
      
      if (res.ok) {
        setAddMessage('✓ Knowledge committed to Hindsight Vector Database successfully.');
        setNewTitle('');
        setNewContent('');
        setTimeout(() => {
          setAddMessage('');
          setShowAddForm(false);
          fetchMemories('', filterCategory);
        }, 2000);
      }
    } catch (err) {
      console.error("Error adding knowledge to Hindsight database:", err);
      setAddMessage('✕ Failed to save memory to Hindsight.');
    }
  };

  const getCategoryBadgeColor = (category) => {
    switch (category) {
      case 'experience': return 'bg-cyan-950/60 border-cyan-700 text-cyan-400';
      case 'runbook': return 'bg-indigo-950/60 border-indigo-700 text-indigo-400';
      default: return 'bg-amber-950/60 border-amber-700 text-amber-400';
    }
  };

  return (
    <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-5 backdrop-blur-sm shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-sm font-bold tracking-wider text-slate-300 font-mono uppercase">
            Hindsight Memory Index
          </h2>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5">
            Query the underlying vector database. Learnings and observations are vectorized for instant semantic lookup.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-3 py-1.5 bg-cyan-950/80 border border-cyan-800 text-cyan-400 hover:bg-cyan-900 rounded text-xs font-mono font-semibold transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
          </svg>
          ADD KNOWLEDGE
        </button>
      </div>

      {/* Write memory modal form */}
      {showAddForm && (
        <form onSubmit={handleAddMemory} className="bg-slate-900/40 border border-slate-800 rounded-lg p-4 space-y-4 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-mono text-slate-500 mb-1">CATEGORY</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full text-xs bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded p-2 outline-none text-slate-300 font-mono"
              >
                <option value="fact">Fact (Core System Rule)</option>
                <option value="runbook">Runbook (Outage Playbook)</option>
                <option value="experience">Experience (Historical Post-Mortem)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-500 mb-1">TITLE</label>
              <input
                type="text"
                placeholder="e.g. AWS Load Balancer Healthcheck rule"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                className="w-full text-xs bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded p-2 outline-none text-slate-300 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-500 mb-1">CONTENT / INSTRUCTIONS</label>
            <textarea
              rows="3"
              placeholder="Provide complete technical detail or instruction lines..."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              required
              className="w-full text-xs bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded p-2 outline-none text-slate-300 font-mono"
            />
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xs font-mono text-cyan-400">{addMessage}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 border border-slate-850 rounded text-xs font-mono text-slate-400 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 rounded text-xs font-mono text-slate-950 font-bold cursor-pointer"
              >
                Commit to DB
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search Bar & Categories */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <input
            type="text"
            placeholder="Search database using vector similarity..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 text-xs bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 outline-none text-slate-300 font-mono"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 border border-slate-700 hover:border-slate-500 hover:bg-slate-800 rounded-lg text-xs font-mono font-semibold text-slate-300 transition-colors shadow-sm cursor-pointer"
          >
            Search
          </button>
          {isSearching && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="px-3 py-2 bg-rose-950/30 border border-rose-900/50 hover:bg-rose-900/30 rounded-lg text-xs font-mono text-rose-400 transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
        </form>

        <div className="flex gap-1.5 bg-slate-950/80 border border-slate-900 rounded-lg p-1 overflow-x-auto">
          {[
            { id: '', label: 'All' },
            { id: 'experience', label: 'Experiences' },
            { id: 'runbook', label: 'Runbooks' },
            { id: 'fact', label: 'Facts' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilterCategory(cat.id)}
              className={`px-3 py-1 rounded text-xs font-mono transition-all duration-200 cursor-pointer ${
                filterCategory === cat.id
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Memory Results Grid */}
      <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
        {loading ? (
          <div className="text-center py-6 text-xs font-mono text-slate-500 flex items-center justify-center gap-2">
            <span className="animate-spin h-4 w-4 border-2 border-cyan-500 border-t-transparent rounded-full"></span>
            Querying embeddings database...
          </div>
        ) : memories.length === 0 ? (
          <div className="text-center py-6 text-xs font-mono text-slate-600 italic">
            No vectorized results found matching selection indices.
          </div>
        ) : (
          memories.map((item) => (
            <div
              key={item.id}
              className="bg-slate-900/20 border border-slate-900/60 rounded-xl p-4 hover:border-cyan-500/20 transition-all hover:translate-x-0.5"
            >
              <div className="flex justify-between items-start gap-3 mb-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className={`text-[8px] font-mono font-semibold tracking-wider border px-2 py-0.5 rounded-full uppercase ${getCategoryBadgeColor(item.category)}`}>
                    {item.category}
                  </span>
                  <h4 className="text-xs font-bold text-slate-200 uppercase font-mono">
                    {item.title}
                  </h4>
                </div>
                
                {item.score !== undefined && (
                  <span className="text-[10px] font-mono text-cyan-400 font-bold bg-cyan-950/30 border border-cyan-900/50 px-2 py-0.5 rounded-full">
                    Similarity: {(item.score * 100).toFixed(1)}%
                  </span>
                )}
              </div>
              
              <p className="text-[11px] text-slate-400 font-mono leading-relaxed whitespace-pre-wrap pl-3 border-l border-slate-800">
                {item.content}
              </p>

              {item.reflection && item.reflection.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-slate-900/40 text-[9px] font-mono text-emerald-400/80 flex items-start gap-1.5">
                  <svg className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <div>
                    <span className="font-bold uppercase">System Reflection Feedback:</span>
                    <ul className="list-disc pl-3.5 space-y-0.5 mt-0.5">
                      {item.reflection.map((ref, idx) => (
                        <li key={idx}>{ref}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
