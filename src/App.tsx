import React, { useState, useEffect } from 'react';
import {
  Flame,
  Compass,
  Activity,
  Dumbbell,
  Utensils,
  TrendingUp,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Download,
  Upload,
  RotateCcw,
  ShieldAlert,
  Droplets,
  Clock
} from 'lucide-react';
import {
  INITIAL_BASELINE,
  WORKOUT_SESSIONS,
  MEAL_PLAN,
  INITIAL_WEEK_LOGS,
  BaselineMetric,
  WeekLog
} from './data/programData';

type Tab = 'program' | 'log' | 'baseline' | 'nutrition';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('program');
  const [selectedBlock, setSelectedBlock] = useState<1 | 2 | 3>(1);
  const [iugMode, setIugMode] = useState<boolean>(false);
  const [dietMode, setDietMode] = useState<'pescatarian' | 'meat'>('pescatarian');

  const [baseline, setBaseline] = useState<BaselineMetric[]>(() => {
    const saved = localStorage.getItem('olle_comeback_baseline_v1');
    return saved ? JSON.parse(saved) : INITIAL_BASELINE;
  });

  const [weekLogs, setWeekLogs] = useState<WeekLog[]>(() => {
    const saved = localStorage.getItem('olle_comeback_weeks_v1');
    return saved ? JSON.parse(saved) : INITIAL_WEEK_LOGS;
  });

  const [activeWeek, setActiveWeek] = useState<number>(() => {
    const saved = localStorage.getItem('olle_comeback_active_week');
    return saved ? Number(saved) : 1;
  });

  useEffect(() => {
    localStorage.setItem('olle_comeback_baseline_v1', JSON.stringify(baseline));
  }, [baseline]);

  useEffect(() => {
    localStorage.setItem('olle_comeback_weeks_v1', JSON.stringify(weekLogs));
  }, [weekLogs]);

  useEffect(() => {
    localStorage.setItem('olle_comeback_active_week', String(activeWeek));
    if (activeWeek <= 4) setSelectedBlock(1);
    else if (activeWeek <= 8) setSelectedBlock(2);
    else setSelectedBlock(3);
  }, [activeWeek]);

  const toggleSessionComplete = (weekNum: number, sessionId: string) => {
    setWeekLogs(prev =>
      prev.map(w => {
        if (w.week !== weekNum) return w;
        const exists = w.completedSessions.includes(sessionId);
        return {
          ...w,
          completedSessions: exists
            ? w.completedSessions.filter(id => id !== sessionId)
            : [...w.completedSessions, sessionId]
        };
      })
    );
  };

  const updateWeekLogField = (weekNum: number, field: keyof WeekLog, value: string) => {
    setWeekLogs(prev =>
      prev.map(w => (w.week === weekNum ? { ...w, [field]: value } : w))
    );
  };

  const updateBaselineField = (id: string, field: 'week0' | 'week6' | 'week12' | 'notes', value: string) => {
    setBaseline(prev =>
      prev.map(b => (b.id === id ? { ...b, [field]: value } : b))
    );
  };

  const exportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      baseline,
      weekLogs,
      activeWeek,
      dietMode
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `olle-sbbk-comeback-backup-v${activeWeek}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed.baseline) setBaseline(parsed.baseline);
        if (parsed.weekLogs) setWeekLogs(parsed.weekLogs);
        if (parsed.activeWeek) setActiveWeek(parsed.activeWeek);
        if (parsed.dietMode) setDietMode(parsed.dietMode);
        alert('Träningsdata återställd!');
      } catch {
        alert('Kunde inte läsa JSON-filen.');
      }
    };
    reader.readAsText(file);
  };

  const resetAll = () => {
    if (confirm('Nollställa all loggad träningsdata?')) {
      setBaseline(INITIAL_BASELINE);
      setWeekLogs(INITIAL_WEEK_LOGS);
      setActiveWeek(1);
    }
  };

  const currentWeekLog = weekLogs.find(w => w.week === activeWeek) || weekLogs[0];
  const totalCompleted = weekLogs.reduce((acc, w) => acc + w.completedSessions.length, 0);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 halftone-bg pb-20">
      {/* HERO SECTION WITH GRAPHIC POSTER ART */}
      <header className="relative overflow-hidden border-b-2 border-red-600 bg-gradient-to-br from-[#1f0005] via-[#09090b] to-[#140205]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Copy & Identity */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-600/20 border border-red-500 text-red-400 text-xs font-bold uppercase tracking-widest">
                <Flame className="w-4 h-4 text-red-500" />
                SBBK #50 • 12-VECKORS COMEBACKPROGRAM
              </div>

              <h1 className="font-display text-4xl sm:text-6xl font-bold uppercase tracking-tight leading-none text-white">
                OLLE <span className="text-red-600">//</span> EXPLOSIV FORM &amp; DUNKSPÄNST
              </h1>

              <p className="text-zinc-300 text-sm sm:text-base max-w-2xl leading-relaxed">
                13 år i SBBK — tillbaka efter 2 års paus. Fokus: bygga 1- &amp; 2-fots dunkspänst, guard-bollkontroll,
                0.6s skottrelease och skottsäker stabilitet i vänster fotled &amp; knä.
              </p>

              {/* Key Stats Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-zinc-950/90 border border-red-900/60 p-3">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400">Längd / Vikt</div>
                  <div className="font-display text-lg font-bold text-white">183 cm • 95–102 kg</div>
                </div>
                <div className="bg-zinc-950/90 border border-red-900/60 p-3">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400">Målvikt</div>
                  <div className="font-display text-lg font-bold text-red-500">94–96 kg Explosiv</div>
                </div>
                <div className="bg-zinc-950/90 border border-red-900/60 p-3">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400">Aktiv Vecka</div>
                  <div className="font-display text-lg font-bold text-white">Vecka {activeWeek} / 12</div>
                </div>
                <div className="bg-zinc-950/90 border border-red-900/60 p-3">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400">Avklarade Pass</div>
                  <div className="font-display text-lg font-bold text-emerald-400">{totalCompleted} / 84</div>
                </div>
              </div>

              {/* Dual Mental Modes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-red-950/40 border-l-4 border-red-600 p-3">
                  <div className="flex items-center gap-2 font-display uppercase text-sm font-bold text-red-400">
                    <Flame className="w-4 h-4" /> THE KILLING MACHINE
                  </div>
                  <p className="text-xs text-zinc-300 mt-1">
                    Tunga lyft, maxhopp, dunkansats &amp; intervaller. Noll tvekan, maximal kraftutveckling.
                  </p>
                </div>
                <div className="bg-zinc-900/90 border-l-4 border-emerald-500 p-3">
                  <div className="flex items-center gap-2 font-display uppercase text-sm font-bold text-emerald-400">
                    <Compass className="w-4 h-4" /> KOMPASS
                  </div>
                  <p className="text-xs text-zinc-300 mt-1">
                    Bollkontroll, 0.6s skotteknik, fotledsprevention &amp; kostdisciplin. Precision före ego.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Visual Theme Posters */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="relative group overflow-hidden border-2 border-red-600 comic-border bg-zinc-950 aspect-[3/4]">
                <img
                  src="/images/hero-sbbk.jpg"
                  alt="Olle SBBK #50"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/80 to-transparent p-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-red-500 block">SBBK #50</span>
                  <span className="font-display text-xs uppercase text-white">The Killing Machine</span>
                </div>
              </div>

              <div className="relative group overflow-hidden border-2 border-red-600 comic-border bg-zinc-950 aspect-[3/4] mt-4 sm:mt-6">
                <img
                  src="/images/hero-court.jpg"
                  alt="Olle Outdoor Court"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/80 to-transparent p-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-red-500 block">OUTDOOR GRIND</span>
                  <span className="font-display text-xs uppercase text-white">Kompass &amp; Fokus</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* COACH RULES & IUG TOGGLE BAR */}
      <div className="bg-zinc-950 border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-red-400 font-semibold">
              <ShieldAlert className="w-4 h-4" /> Smärtregel: Max 3/10 (≥4 = avbryt hopp, 48h senvila)
            </span>
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <Clock className="w-4 h-4 text-red-500" /> 2–3 min vila mellan maxhopp
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-400">
              <Droplets className="w-4 h-4" /> 3–3,5 L vatten/dag
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIugMode(!iugMode)}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition ${
                iugMode
                  ? 'bg-red-600 border-red-500 text-white'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-red-500'
              }`}
            >
              {iugMode ? 'IUG-Arbetsvecka (40–45 min): PÅ' : 'IUG-Arbetsvecka: AV'}
            </button>

            <button
              onClick={exportBackup}
              title="Exportera JSON-backup"
              className="p-1.5 bg-zinc-900 border border-zinc-700 hover:border-red-500 text-zinc-300"
            >
              <Download className="w-4 h-4" />
            </button>
            <label
              title="Importera JSON-backup"
              className="p-1.5 bg-zinc-900 border border-zinc-700 hover:border-red-500 text-zinc-300 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <input type="file" accept=".json" onChange={importBackup} className="hidden" />
            </label>
            <button
              onClick={resetAll}
              title="Nollställ data"
              className="p-1.5 bg-zinc-900 border border-zinc-700 hover:border-red-500 text-zinc-400"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* MAIN NAVIGATION */}
      <nav className="sticky top-0 z-30 bg-[#09090b]/95 backdrop-blur border-b border-red-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between overflow-x-auto">
          <div className="flex space-x-1 sm:space-x-2 py-2">
            {[
              { id: 'program', label: 'Veckopass & Block', icon: Dumbbell },
              { id: 'log', label: '12-Veckors Progresslogg', icon: TrendingUp },
              { id: 'baseline', label: 'Baslinje & Tester (V0/V6/V12)', icon: Activity },
              { id: 'nutrition', label: 'Kost & Tillskott (6 Måltider)', icon: Utensils },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as Tab)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap transition ${
                    isActive
                      ? 'bg-red-600 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Quick Week Selector */}
          <div className="flex items-center gap-2 py-2 pl-4">
            <span className="text-xs uppercase text-zinc-400 font-bold hidden sm:inline">Vecka:</span>
            <select
              value={activeWeek}
              onChange={e => setActiveWeek(Number(e.target.value))}
              className="bg-zinc-900 border border-red-600 text-white text-xs font-bold px-2.5 py-1.5 focus:outline-none"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(w => (
                <option key={w} value={w}>
                  Vecka {w} ({w <= 4 ? 'Block 1' : w <= 8 ? 'Block 2' : 'Block 3'})
                </option>
              ))}
            </select>
          </div>
        </div>
      </nav>

      {/* CONTENT AREA */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* TAB 1: WORKOUT PROGRAM */}
        {activeTab === 'program' && (
          <div className="space-y-6">
            {iugMode && (
              <div className="bg-red-950/50 border border-red-500 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <div className="text-sm text-zinc-200">
                  <strong className="text-red-400 uppercase">IUG Arbetsvecka (08–16) aktivt:</strong> Korta ner gympassen (Pass A, C, E) till 40–45 minuter genom att behålla huvudövningarna (första 3–4 övningarna) och dra ner något på kompletterande volym så att återhämtningen håller.
                </div>
              </div>
            )}

            {/* Block Selector */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  block: 1 as const,
                  title: 'BLOCK 1: VECKA 1–4',
                  subtitle: 'Grund, Senor & Fotledsstabilitet',
                  desc: 'Vänja hälsenor, patellasena & vänster fotled vid belastning. Bygga eccentrisk bromsförmåga.'
                },
                {
                  block: 2 as const,
                  title: 'BLOCK 2: VECKA 5–8',
                  subtitle: 'Explosivitet, Reaktiv Spänst & Tempo',
                  desc: 'Tyngre baslyft (4–5 reps), kortare markkontakt (Depth Jumps) och dunkförsök.'
                },
                {
                  block: 3 as const,
                  title: 'BLOCK 3: VECKA 9–12',
                  subtitle: 'Toppform, Kontrastträning & Try-out',
                  desc: 'Maximera vertikalhoppet (PAP-effekt), matchsimulering och tapering V12 inför SBBK.'
                }
              ].map(b => (
                <button
                  key={b.block}
                  onClick={() => setSelectedBlock(b.block)}
                  className={`text-left p-4 border-2 transition ${
                    selectedBlock === b.block
                      ? 'bg-red-950/40 border-red-600 comic-border'
                      : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="font-display text-lg font-bold text-red-500">{b.title}</div>
                  <div className="font-bold text-white text-sm mt-0.5">{b.subtitle}</div>
                  <p className="text-xs text-zinc-400 mt-1.5">{b.desc}</p>
                </button>
              ))}
            </div>

            {/* Session Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {WORKOUT_SESSIONS.map(session => {
                const isDone = currentWeekLog.completedSessions.includes(session.id);
                return (
                  <div
                    key={session.id}
                    className={`border transition bg-zinc-950/90 flex flex-col justify-between ${
                      isDone ? 'border-emerald-600/80' : 'border-zinc-800 hover:border-red-800'
                    }`}
                  >
                    <div>
                      {/* Card Header */}
                      <div className="p-4 border-b border-zinc-800 flex items-start justify-between gap-3 bg-zinc-900/50">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-red-600 text-white text-[11px] font-bold uppercase">
                              {session.day}
                            </span>
                            <span className="text-xs text-zinc-400 font-medium">{session.duration}</span>
                          </div>
                          <h3 className="font-display text-xl font-bold text-white mt-1.5">{session.title}</h3>
                          <p className="text-xs text-zinc-400 mt-0.5">{session.focus}</p>
                        </div>

                        <button
                          onClick={() => toggleSessionComplete(activeWeek, session.id)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase border transition shrink-0 ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-red-500'
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                          {isDone ? `Klar V${activeWeek}` : `Logga V${activeWeek}`}
                        </button>
                      </div>

                      {/* Block 2 or 3 Callout */}
                      {selectedBlock === 2 && (
                        <div className="mx-4 mt-4 p-3 bg-amber-950/40 border-l-4 border-amber-500 text-xs text-amber-200">
                          <strong className="uppercase block text-amber-400 mb-0.5">Justering Block 2 (V5–8):</strong>
                          {session.block2Adjustment}
                        </div>
                      )}
                      {selectedBlock === 3 && (
                        <div className="mx-4 mt-4 p-3 bg-red-950/50 border-l-4 border-red-500 text-xs text-red-100">
                          <strong className="uppercase block text-red-400 mb-0.5">Justering Block 3 (V9–12):</strong>
                          {session.block3Adjustment}
                        </div>
                      )}

                      {/* Exercise List */}
                      <div className="p-4 space-y-3">
                        {session.exercises.map((ex, idx) => (
                          <div
                            key={idx}
                            className={`p-2.5 bg-zinc-900/70 border border-zinc-800/80 ${
                              iugMode && idx >= 4 ? 'opacity-45' : ''
                            }`}
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="font-semibold text-sm text-zinc-100">{ex.name}</span>
                              <span className="text-xs font-bold text-red-400">{ex.setsReps}</span>
                            </div>
                            {ex.note && <p className="text-xs text-zinc-400 mt-1">{ex.note}</p>}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="px-4 py-2.5 bg-zinc-900/40 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-400">
                      <span>
                        Mentalt läge:{' '}
                        <strong className={session.mentalMode === 'KOMPASS' ? 'text-emerald-400' : 'text-red-400'}>
                          {session.mentalMode}
                        </strong>
                      </span>
                      <span>Vecka {activeWeek}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: 12-WEEK PROGRESS LOG */}
        {activeTab === 'log' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  12-Veckors Progresslogg (Auto-sparas lokalt)
                </h2>
                <p className="text-xs text-zinc-400">
                  Fyll i dina vikter, lyft, dunkstatus och fotled/knä-känsla (1–10) vecka för vecka.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-zinc-800 bg-zinc-950">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-red-950/60 border-b border-red-800 text-red-200 uppercase text-xs">
                    <th className="p-3">Vecka</th>
                    <th className="p-3">Pass</th>
                    <th className="p-3">Vikt (kg)</th>
                    <th className="p-3">Trap Bar / Böj</th>
                    <th className="p-3">Bänk / Chins</th>
                    <th className="p-3">Hopp / Dunk-status</th>
                    <th className="p-3">Fotled &amp; Knä (1–10)</th>
                    <th className="p-3">Energi &amp; Mental (Machine/Kompass)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {weekLogs.map(row => (
                    <tr
                      key={row.week}
                      className={row.week === activeWeek ? 'bg-red-950/20' : 'hover:bg-zinc-900/50'}
                    >
                      <td className="p-2.5 font-display font-bold text-white whitespace-nowrap">
                        V{row.week}
                      </td>
                      <td className="p-2.5 text-emerald-400 font-bold whitespace-nowrap">
                        {row.completedSessions.length}/7
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.weight}
                          onChange={e => updateWeekLogField(row.week, 'weight', e.target.value)}
                          placeholder="97.5"
                          className="w-20 bg-zinc-900 border border-zinc-700 px-2 py-1 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.trapBarOrSquat}
                          onChange={e => updateWeekLogField(row.week, 'trapBarOrSquat', e.target.value)}
                          placeholder="140x6"
                          className="w-28 bg-zinc-900 border border-zinc-700 px-2 py-1 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.benchOrChins}
                          onChange={e => updateWeekLogField(row.week, 'benchOrChins', e.target.value)}
                          placeholder="90x8 / +10kg"
                          className="w-28 bg-zinc-900 border border-zinc-700 px-2 py-1 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.jumpDunkStatus}
                          onChange={e => updateWeekLogField(row.week, 'jumpDunkStatus', e.target.value)}
                          placeholder="Tar ringen / tennisboll"
                          className="w-40 bg-zinc-900 border border-zinc-700 px-2 py-1 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.ankleKneeScore}
                          onChange={e => updateWeekLogField(row.week, 'ankleKneeScore', e.target.value)}
                          placeholder="9/10"
                          className="w-20 bg-zinc-900 border border-zinc-700 px-2 py-1 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.mentalComment}
                          onChange={e => updateWeekLogField(row.week, 'mentalComment', e.target.value)}
                          placeholder="Bra tryck i benen..."
                          className="w-48 bg-zinc-900 border border-zinc-700 px-2 py-1 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: BASELINE & TEST LOG */}
        {activeTab === 'baseline' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-white">
                Baslinje &amp; Testlogg (Vecka 0 • Vecka 6 • Vecka 12)
              </h2>
              <p className="text-xs text-zinc-400">
                Mät före start, i halvtid efter Block 1–2 och vid formtoppning inför SBBK-provträning.
              </p>
            </div>

            <div className="overflow-x-auto border border-zinc-800 bg-zinc-950">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-red-950/60 border-b border-red-800 text-red-200 uppercase text-xs">
                    <th className="p-3">Test / Mätvärde</th>
                    <th className="p-3">Start (Vecka 0)</th>
                    <th className="p-3">Halvtid (Vecka 6)</th>
                    <th className="p-3">Mål / Slut (Vecka 12)</th>
                    <th className="p-3">Anteckningar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {baseline.map(item => (
                    <tr key={item.id} className="hover:bg-zinc-900/50">
                      <td className="p-3 font-semibold text-white">
                        {item.label} <span className="text-xs text-zinc-400">({item.unit})</span>
                      </td>
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={item.week0}
                          onChange={e => updateBaselineField(item.id, 'week0', e.target.value)}
                          placeholder="V0..."
                          className="w-28 bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={item.week6}
                          onChange={e => updateBaselineField(item.id, 'week6', e.target.value)}
                          placeholder="V6..."
                          className="w-28 bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={item.week12}
                          onChange={e => updateBaselineField(item.id, 'week12', e.target.value)}
                          placeholder="V12..."
                          className="w-28 bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-white focus:border-red-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={item.notes}
                          onChange={e => updateBaselineField(item.id, 'notes', e.target.value)}
                          className="w-full min-w-[200px] bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-zinc-300 focus:border-red-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: NUTRITION */}
        {activeTab === 'nutrition' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-950 border border-zinc-800 p-5">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  Kostprogram (6 Måltider / Dag)
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 mt-1">
                  Träningsdagar: <strong className="text-red-400">3 100 – 3 300 kcal</strong> | Vilodagar:{' '}
                  <strong className="text-zinc-200">2 700 – 2 900 kcal</strong> • Makros: ~200–220 g protein | 350–400 g kolhydrater | 80–90 g fett.
                </p>
                <p className="text-xs text-emerald-400 mt-1.5 font-medium">
                  Sen- &amp; Ledskydd: 10–15 g kollagen + 50–100 mg C-vitamin 45–60 min före Pass A, D och E + 5 g kreatin monohydrat dagligen.
                </p>
              </div>

              <div className="flex border border-red-600">
                <button
                  onClick={() => setDietMode('pescatarian')}
                  className={`px-4 py-2 text-xs font-bold uppercase ${
                    dietMode === 'pescatarian' ? 'bg-red-600 text-white' : 'bg-zinc-900 text-zinc-400'
                  }`}
                >
                  Alternativ B: Pescetariskt
                </button>
                <button
                  onClick={() => setDietMode('meat')}
                  className={`px-4 py-2 text-xs font-bold uppercase ${
                    dietMode === 'meat' ? 'bg-red-600 text-white' : 'bg-zinc-900 text-zinc-400'
                  }`}
                >
                  Alternativ A: Kött / Fågel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {MEAL_PLAN.map(meal => (
                <div key={meal.id} className="bg-zinc-950 border border-zinc-800 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-3">
                      <span className="font-display text-lg font-bold text-white">
                        {meal.id}. {meal.name}
                      </span>
                      <span className="px-2 py-0.5 bg-red-950 border border-red-700 text-red-400 text-xs font-bold">
                        {meal.time}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-200 leading-relaxed">
                      {dietMode === 'pescatarian' ? meal.pescatarianOption : meal.meatOption}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
