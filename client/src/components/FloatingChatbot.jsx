import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Trash2, Sparkles, Maximize2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_QUESTIONS = [
  'Find available food near me.',
  'How do I donate surplus food?',
  'Show active emergency food requests.',
  'How does QR pickup verification work?',
];

export default function FloatingChatbot() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState(user?.preferredLanguage || 'en');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    api
      .get('/chatbot/status')
      .then(({ data }) => setAiConfigured(data.aiConfigured))
      .catch(() => {});

    if (user) {
      api
        .get('/chatbot/history')
        .then(({ data }) => {
          setMessages(data.messages || []);
          if (data.language) setLanguage(data.language);
        })
        .catch(() => {});
    }
  }, [open, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textOverride) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || loading) return;
    setInput('');

    setMessages((prev) => [...prev, { role: 'user', content: msg, timestamp: new Date().toISOString() }]);
    setLoading(true);
    try {
      const { data } = await api.post('/chatbot/message', { message: msg, language });
      setAiConfigured(data.aiConfigured);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply, timestamp: new Date().toISOString() },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.response?.data?.message || 'Unable to reach FoodBridge AI Assistant right now.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    if (user) {
      await api.delete('/chatbot/history').catch(() => {});
    }
    setMessages([]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-brand-600 text-white shadow-lg hover:bg-brand-700 transition font-semibold text-sm"
          aria-label="Open FoodBridge AI Assistant"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">FoodBridge AI</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[390px] h-[520px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          <div className="bg-brand-700 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-200" />
              <div>
                <h3 className="font-semibold text-sm">FoodBridge AI Assistant</h3>
                <p className="text-[11px] text-brand-100">
                  {aiConfigured ? 'Gemini Connected • En / Te / Hi' : 'Gemini Key Not Configured'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-brand-800 text-white text-xs rounded px-1.5 py-1 border border-brand-600 focus:outline-none"
                aria-label="Language"
              >
                <option value="en">EN</option>
                <option value="te">తెలుగు</option>
                <option value="hi">हिन्दी</option>
              </select>
              <Link
                to="/chatbot"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded hover:bg-brand-600"
                title="Open Full View"
              >
                <Maximize2 className="w-4 h-4" />
              </Link>
              <button onClick={clearHistory} className="p-1.5 rounded hover:bg-brand-600" title="Clear Chat">
                <Trash2 className="w-4 h-4" />
              </button>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded hover:bg-brand-600" title="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50">
            {messages.length === 0 && (
              <div className="space-y-2">
                <div className="bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-600">
                  Hi{user ? ` ${user.fullName.split(' ')[0]}` : ''}! Ask me about nearby donations,
                  disaster relief, QR verification, or food safety rules.
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-800 border border-brand-200 hover:bg-brand-100 transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-sm'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2 text-xs text-slate-500 animate-pulse">
                  Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask FoodBridge AI..."
              className="flex-1 text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
