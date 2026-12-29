import { useEffect, useRef, useState } from 'react';
import { Send, Trash2, Sparkles, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const SUGGESTIONS = [
  'Find available food near me.',
  'Show my recent donations.',
  'Track my donation.',
  'Show nearby NGOs.',
  'Show active emergency food requests.',
  'How do food safety rules work?',
];

export default function ChatbotPage() {
  const { user } = useAuth();
  const [language, setLanguage] = useState(user?.preferredLanguage || 'en');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(true);
  const endRef = useRef(null);

  useEffect(() => {
    api.get('/chatbot/status').then(({ data }) => setAiConfigured(data.aiConfigured)).catch(() => {});
    if (user) {
      api.get('/chatbot/history').then(({ data }) => {
        setMessages(data.messages || []);
        if (data.language) setLanguage(data.language);
      }).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);
    try {
      const { data } = await api.post('/chatbot/message', { message: text, language });
      setAiConfigured(data.aiConfigured);
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: err.response?.data?.message || 'Error contacting FoodBridge AI.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clear = async () => {
    if (user) await api.delete('/chatbot/history').catch(() => {});
    setMessages([]);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[75vh]">
        <div className="bg-brand-700 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-brand-200" />
            <div>
              <h1 className="font-bold text-lg">FoodBridge AI Assistant</h1>
              <p className="text-xs text-brand-100">
                Role-aware • Multilingual (English, Telugu, Hindi) • Authorized DB Queries
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-brand-800 text-white text-xs rounded-lg px-2.5 py-1.5 border border-brand-600"
            >
              <option value="en">English</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="hi">Hindi (हिन्दी)</option>
            </select>
            <button
              onClick={clear}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-800 text-xs hover:bg-brand-900"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          </div>
        </div>

        {!aiConfigured && (
          <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>GEMINI_API_KEY</strong> is not configured in <code>server/.env</code>. Authorized database queries still work; add a Gemini key for full conversational AI.
            </span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50">
          {messages.length === 0 && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Ask me anything about FoodBridge workflows or query live authorized records:
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="px-3 py-2 rounded-xl bg-white border border-brand-200 text-xs font-medium text-brand-800 hover:bg-brand-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-brand-600 text-white rounded-br-sm'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-500 w-fit animate-pulse">
              FoodBridge AI is thinking...
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="p-4 bg-white border-t border-slate-200 flex gap-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in English, Telugu, or Hindi..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
