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

  const runQuery = async (text) => {
    const q = (text ?? query).trim();
    if (!q) return;
    setLoading(true);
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
      <div className="card-base p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Sahulat Bilingual Service Assistant
            </h2>
            <p className="text-xs text-slate-500">
              Ask in English, Urdu, or Roman Urdu — powered by database Smart Match (rule-based,
              never invents prices or medical advice).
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Mera AC cooling nahi kar raha..."
            className="input-base flex-1"
          />
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={handleVoice} title="Voice input">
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
      </div>

      {result && (
        <div className="space-y-4">
          <div className="card-base p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600">
                <Sparkles className="h-3.5 w-3.5" />
                {result.mode} match · Category: {result.detectedCategory}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-slate-800">{result.reply}</p>
          </div>

          {result.recommendations?.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {result.recommendations.map((svc, idx) => (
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
