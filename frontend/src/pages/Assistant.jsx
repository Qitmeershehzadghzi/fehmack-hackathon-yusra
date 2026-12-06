import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Bot, Mic, Send, Sparkles } from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { assistantApi } from '../lib/services';
import { useToast } from '../context/ToastContext';
import { formatPKR } from '../lib/constants';

const QUICK_PROMPTS = [
  'Mera AC cooling nahi kar raha',
  'Need a verified home nurse for elderly care',
  'Ghar mein plumbing leakage hai',
];

export default function Assistant() {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [budget, setBudget] = useState('');
  const recommendations = result?.recommendations || [];
  const visibleMatches = budget === ''
    ? recommendations
    : recommendations.filter((service) => service.price <= Number(budget));

  const runQuery = async (text) => {
    const q = (text ?? query).trim();
    if (!q || loading) return;
    setLoading(true);
    setResult(null);
    try {
      const data = await assistantApi.query(q);
      setResult(data);
    } catch (err) {
      toast.error(err.message || 'Assistant request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.info('Voice input is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-PK';
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuery(transcript);
        runQuery(transcript);
      }
    };
    recognition.start();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl border border-slate-700 bg-gradient-to-br from-slate-950 via-indigo-950 to-teal-950 p-6 text-white shadow-card sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-300/15 text-teal-200">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold sm:text-2xl">
              Sahulat Bilingual Service Assistant
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Describe the job in English, Urdu or Roman Urdu. Compare verified services and listed prices.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runQuery();
          }}
          className="mt-5 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={query}
            aria-label="Describe the service you need"
            maxLength={300}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Mera AC cooling nahi kar raha..."
            className="input-base flex-1 text-slate-900"
          />
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={handleVoice} disabled={loading} title="Voice input">
              <Mic className="h-4 w-4" />
            </Button>
            <Button type="submit" loading={loading}>
              <Send className="h-4 w-4" />
              Find Services
            </Button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => {
                setQuery(prompt);
                runQuery(prompt);
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {prompt}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-300">
          Your request may be processed by Gemini for category matching. Leave out names, addresses and medical details.
        </p>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="card-base p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600">
                <Sparkles className="h-3.5 w-3.5" />
                {result.mode === 'gemini' ? 'Gemini-assisted match' : 'Smart Match'} · {result.detectedCategory}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-800">{result.reply}</p>
            {recommendations.length > 0 && (
              <label className="mt-4 block max-w-xs text-sm font-semibold text-slate-700">
                Maximum budget (PKR)
                <input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)}
                  placeholder="Any budget" className="input-base mt-1" />
              </label>
            )}
          </div>

          {recommendations.length > 0 && visibleMatches.length === 0 && (
            <p className="text-sm text-slate-600">None of the suggested services fit this budget.</p>
          )}
          {visibleMatches.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {visibleMatches.map((svc, idx) => (
                <div key={svc._id} className="card-base flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="verified">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Trust {svc.trustScore}/100
                      </Badge>
                      {idx === 0 && <Badge tone="active">Best Match</Badge>}
                    </div>
                    <h3 className="mt-3 text-base font-bold text-slate-900">{svc.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      by {svc.provider?.name || 'Verified Provider'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {(svc.reasons || []).slice(0, 3).map((r) => (
                        <span
                          key={r}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="font-extrabold text-slate-900">{formatPKR(svc.price)}</span>
                    <Link to={`/services/${svc._id}`}>
                      <Button size="sm">Book Now</Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
