import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Database, Mic, Moon, RotateCcw, Sparkles, Sun, Volume2 } from 'lucide-react';
import { useCareer } from '../context/careerStore';
import {
  GEMINI_MODELS,
  getStoredGeminiKey,
  getStoredGeminiModel,
  setStoredGeminiKey,
  setStoredGeminiModel,
  testGeminiConnection,
} from '../services/aiAdvisor';

export function SettingsPage() {
  const {
    theme,
    setTheme,
    profile,
    updateProfile,
    dataSource,
    isSupabaseReady,
    isFirebaseReady,
    firebaseUser,
    signOut,
    resetDemoWorkspace,
    voiceReplyEnabled,
    setVoiceReplyEnabled,
    refreshGeminiStatus,
  } = useCareer();

  const [name, setName] = useState(profile.fullName);
  const [stage, setStage] = useState(profile.stage);
  const [hours, setHours] = useState(profile.weeklyHoursTarget);
  const [geminiKey, setGeminiKey] = useState(() => getStoredGeminiKey());
  const [geminiModel, setGeminiModel] = useState(() => getStoredGeminiModel());
  const [savedToast, setSavedToast] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; detail: string } | null>(null);
  const [testing, setTesting] = useState(false);

  const navigate = useNavigate();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName: name.trim() || profile.fullName,
      stage,
      weeklyHoursTarget: hours,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleSaveAndTestGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    setStoredGeminiKey(geminiKey);
    setStoredGeminiModel(geminiModel);
    await refreshGeminiStatus();
    setTesting(true);
    setTestResult(null);
    const res = await testGeminiConnection(geminiKey, geminiModel);
    setTesting(false);
    setTestResult(res);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
          Workspace Preferences
        </span>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">Settings</h1>
      </div>

      {/* Appearance */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-base font-semibold">Theme & Surface Mode</h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Switch between warm Editorial Cream (#F3EBDD) and Dark Studio (#222222 / #151515).
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-md">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-xs font-semibold ${
              theme === 'light'
                ? 'border-[var(--accent-orange)] bg-[var(--accent-orange-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40'
            }`}
          >
            <Sun className="h-4 w-4" />
            Editorial Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-xs font-semibold ${
              theme === 'dark'
                ? 'border-[var(--accent-orange)] bg-[var(--accent-orange-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40'
            }`}
          >
            <Moon className="h-4 w-4" />
            Dark Workspace
          </button>
        </div>
      </section>

      {/* Voice & Live AI Engine */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-orange)]" />
          <h2 className="font-display text-base font-semibold">Voice & AI Engine</h2>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-4">
          <div className="flex items-center gap-3">
            <Volume2 className="h-4 w-4 text-[var(--accent-orange)]" />
            <div>
              <p className="text-xs font-semibold">Spoken Voice Responses</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Automatically read AI replies aloud after voice questions or quick-doubt clicks.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setVoiceReplyEnabled(!voiceReplyEnabled)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              voiceReplyEnabled
                ? 'bg-[var(--accent-orange)] text-[#FCFBF7]'
                : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            {voiceReplyEnabled ? 'Enabled' : 'Muted'}
          </button>
        </div>

        <form
          onSubmit={handleSaveAndTestGemini}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Mic className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
            <span>Gemini Live Integration (@google/genai Interactions API)</span>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Paste a Gemini API key here (stored in browser localStorage) or set <code className="rounded bg-[var(--bg-inset)] px-1">GEMINI_API_KEY</code> in <code className="rounded bg-[var(--bg-inset)] px-1">d:\careeros\.env</code> for automatic Vite proxy calls.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <label htmlFor="settings-gemini-key" className="sr-only">
              Gemini API Key
            </label>
            <input
              id="settings-gemini-key"
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Paste Gemini API key (or leave blank if GEMINI_API_KEY is in .env)"
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs sm:col-span-6 focus:border-[var(--accent-orange)] focus:outline-none"
            />
            <label htmlFor="settings-gemini-model" className="sr-only">
              Gemini Model
            </label>
            <select
              id="settings-gemini-model"
              value={geminiModel}
              onChange={(e) => setGeminiModel(e.target.value)}
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs sm:col-span-4"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={testing}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7] sm:col-span-2 disabled:opacity-50"
            >
              {testing ? 'Testing...' : 'Save & Test'}
            </button>
          </div>

          {testResult && (
            <p
              className={`text-xs font-medium ${
                testResult.ok ? 'text-[var(--muted-sage)]' : 'text-[var(--accent-orange)]'
              }`}
            >
              {testResult.ok ? `✓ ${testResult.detail}` : `✕ ${testResult.detail}`}
            </p>
          )}
        </form>
      </section>

      {/* Profile Settings */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
      >
        <h2 className="font-display text-base font-semibold">Student Profile</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-fullname" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Full Name
            </label>
            <input
              id="settings-fullname"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3.5 text-xs focus:border-[var(--accent-orange)] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="settings-hours" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Weekly Hours Target
            </label>
            <input
              id="settings-hours"
              type="number"
              min={4}
              max={50}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3.5 text-xs focus:border-[var(--accent-orange)] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="settings-stage" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Stage / Cohort
            </label>
            <input
              id="settings-stage"
              type="text"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3.5 text-xs focus:border-[var(--accent-orange)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7]"
          >
            {savedToast ? <Check className="h-3.5 w-3.5" /> : null}
            {savedToast ? 'Saved' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Supabase & Demo Data Separation */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[var(--accent-orange)]" />
              <h2 className="font-display text-base font-semibold">Data & Supabase Connection</h2>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Active auth:{' '}
              <strong className="text-[var(--text-primary)]">
                {firebaseUser ? `Firebase (${firebaseUser.email})` : 'Demo Profile'}
              </strong>{' '}
              · Firebase configured: {isFirebaseReady ? 'Yes' : 'No'} · Storage:{' '}
              <strong className="text-[var(--text-primary)]">
                {dataSource === 'supabase' ? 'Supabase Live Database' : 'Local Demo Dataset'}
              </strong>{' '}
              (Supabase env: {isSupabaseReady ? 'Yes' : 'No'})
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={resetDemoWorkspace}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 text-xs font-medium hover:border-[var(--accent-orange)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Dataset
          </button>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="inline-flex h-9 items-center rounded-xl border border-[var(--border-strong)] px-3.5 text-xs font-medium"
          >
            Manage Authentication
          </button>
          {(dataSource === 'supabase' || firebaseUser) && (
            <button
              type="button"
              onClick={signOut}
              className="inline-flex h-9 items-center rounded-xl bg-[var(--accent-orange-soft)] px-3.5 text-xs font-semibold text-[var(--accent-orange)]"
            >
              Sign Out
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
