import React, { useState } from 'react';
import {
  X,
  Save,
  FolderOpen,
  Sparkles,
  Bot,
  BarChart3,
  Download,
  Upload,
  Award,
  Home,
  Sliders,
} from 'lucide-react';
import { AIConfig, GameState, SaveSlotMeta, ScenarioDefinition, WeatherType } from '../types/game';
import { ALL_STAT_KEYS, formatMoney, getStatTier, STAT_META } from '../core/progressionEngine';
import { getRoutineScore } from '../core/routineEngine';
import {
  detectRecommendedPreset,
  GRAPHICS_PRESET_ORDER,
  GRAPHICS_PRESETS,
  GraphicsOptions,
  GraphicsPresetId,
} from '../world/GraphicsSettings';

interface PauseMenuProps {
  state: GameState;
  scenario: ScenarioDefinition;
  saveSlots: SaveSlotMeta[];
  onClose: () => void;
  onSaveSlot: (slotId: string) => void;
  onLoadSlot: (slotId: string) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onUpdateAiConfig: (cfg: AIConfig) => void;
  onOpenSummary: () => void;
  onTriggerTestEvent: () => void;
  onReturnMenu: () => void;
  graphicsPreset: GraphicsPresetId;
  graphicsOptions: GraphicsOptions;
  onChangeGraphicsPreset: (id: GraphicsPresetId) => void;
  onChangeGraphicsOptions: (opts: GraphicsOptions) => void;
  onChangeWeather: (w: WeatherType) => void;
  onTeleportPhysicsSandbox: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  state,
  scenario,
  saveSlots,
  onClose,
  onSaveSlot,
  onLoadSlot,
  onExportJson,
  onImportJson,
  onUpdateAiConfig,
  onOpenSummary,
  onTriggerTestEvent,
  onReturnMenu,
  graphicsPreset,
  graphicsOptions,
  onChangeGraphicsPreset,
  onChangeGraphicsOptions,
  onChangeWeather,
  onTeleportPhysicsSandbox,
}) => {
  const [tab, setTab] = useState<'stats' | 'butterfly' | 'save' | 'graphics' | 'ai'>('stats');
  const [aiDraft, setAiDraft] = useState<AIConfig>({ ...state.aiConfig });
  const recommended = detectRecommendedPreset();

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onImportJson(reader.result);
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-backdrop">
      <div className="glass animate-in" style={{ maxWidth: 820, width: '100%', maxHeight: '86vh', display: 'flex', flexDirection: 'column', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: '0.72rem', color: scenario.accentColor, fontWeight: 700, letterSpacing: '0.1em' }}>
              {scenario.title.toUpperCase()} • DAY {state.clock.day}
            </div>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 700 }}>{state.player.name}’s Life Hub</h3>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-secondary" onClick={onOpenSummary} style={{ padding: '8px 12px', fontSize: '0.78rem' }}>
              <Award size={15} /> Endings
            </button>
            <button className="btn-secondary" onClick={onReturnMenu} style={{ padding: '8px 12px', fontSize: '0.78rem' }}>
              <Home size={15} /> Menu
            </button>
            <button className="btn-secondary" onClick={onClose} style={{ padding: 8 }}><X size={16} /></button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button className={`btn-chip ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}><BarChart3 size={12} style={{ marginRight: 4 }} /> Stats & Routine</button>
          <button className={`btn-chip ${tab === 'butterfly' ? 'active' : ''}`} onClick={() => setTab('butterfly')}><Sparkles size={12} style={{ marginRight: 4 }} /> Butterfly Log</button>
          <button className={`btn-chip ${tab === 'save' ? 'active' : ''}`} onClick={() => setTab('save')}><Save size={12} style={{ marginRight: 4 }} /> Save / Load</button>
          <button className={`btn-chip ${tab === 'graphics' ? 'active' : ''}`} onClick={() => setTab('graphics')}><Sliders size={12} style={{ marginRight: 4 }} /> Graphics & Physics</button>
          <button className={`btn-chip ${tab === 'ai' ? 'active' : ''}`} onClick={() => setTab('ai')}><Bot size={12} style={{ marginRight: 4 }} /> AI Settings</button>
        </div>

        <div className="scroll-y" style={{ flex: 1 }}>
          {tab === 'stats' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {ALL_STAT_KEYS.map((key) => {
                  const meta = STAT_META[key];
                  const val = state.stats[key];
                  return (
                    <div key={key} style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600 }}>
                        <span>{meta.label}</span>
                        <span style={{ color: meta.color, fontFamily: 'var(--font-mono)' }}>
                          {key === 'finances' ? formatMoney(val) : `${Math.round(val)} (${getStatTier(val)})`}
                        </span>
                      </div>
                      {key !== 'finances' && (
                        <div style={{ height: 5, background: 'rgba(255,255,255,0.1)', borderRadius: 99, marginTop: 8, overflow: 'hidden' }}>
                          <div style={{ width: `${val}%`, height: '100%', background: meta.color }} />
                        </div>
                      )}
                      <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: 5 }}>{meta.description}</div>
                    </div>
                  );
                })}
              </div>

              <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong style={{ fontSize: '0.86rem' }}>Today’s Routine Checklist ({getRoutineScore(state.routineToday)}%)</strong>
                  <button className="btn-chip" onClick={onTriggerTestEvent}>Trigger Dynamic Event</button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Object.entries({
                    Showered: state.routineToday.showered,
                    'Brushed Teeth': state.routineToday.brushedTeeth,
                    'Ate Breakfast': state.routineToday.ateBreakfast,
                    'Core Class/Work': state.routineToday.attendedCore,
                    'Studied/Trained': state.routineToday.studiedOrTrained,
                    Exercised: state.routineToday.exercised,
                    Socialized: state.routineToday.socialized,
                  }).map(([label, done]) => (
                    <span key={label} className="badge" style={{ color: done ? '#4ade80' : '#64748b', borderColor: done ? 'rgba(74,222,128,0.4)' : undefined }}>
                      {done ? '✓ ' : '○ '}{label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'butterfly' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                Short-term and long-term ripples appear as they trigger. Hidden consequences stay veiled until your chapter summary!
              </div>
              {state.butterflyLog.length === 0 ? (
                <div style={{ background: 'var(--bg-card)', padding: 16, borderRadius: 12, fontSize: '0.84rem', color: '#94a3b8' }}>
                  No ripple consequences triggered yet. Talk to key NPCs and sleep to advance days!
                </div>
              ) : (
                state.butterflyLog.map((b) => (
                  <div key={b.nodeId} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{b.hiddenRevealed ? b.title : 'Hidden Ripple'}</strong>
                      <span className="badge">{b.horizon} • Day {b.triggeredDay}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                      {b.hiddenRevealed ? b.effectSummary : 'A quiet consequence has shifted your world behind the scenes.'}
                    </div>
                  </div>
                ))
              )}

              <div style={{ fontSize: '0.76rem', color: '#94a3b8', textTransform: 'uppercase', marginTop: 6 }}>
                Recorded Decisions ({state.decisions.length})
              </div>
              {state.decisions.map((d) => (
                <div key={d.id} style={{ background: 'var(--bg-card)', padding: 10, borderRadius: 10, fontSize: '0.78rem' }}>
                  <span style={{ color: '#f59e0b', fontWeight: 600 }}>Day {d.day}:</span> {d.label}
                </div>
              ))}
            </div>
          )}

          {tab === 'save' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {['slot_1', 'slot_2', 'slot_3', 'autosave'].map((slotId) => {
                  const meta = saveSlots.find((s) => s.slotId === slotId);
                  return (
                    <div key={slotId} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: 4 }}>
                        {slotId === 'autosave' ? 'Autosave' : `Save Slot ${slotId.replace('slot_', '')}`}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginBottom: 10 }}>
                        {meta ? `${meta.scenarioTitle} • ${meta.playerName} • Day ${meta.day}` : 'Empty Slot'}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {slotId !== 'autosave' && (
                          <button className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.75rem' }} onClick={() => onSaveSlot(slotId)}>
                            <Save size={13} /> Save
                          </button>
                        )}
                        {meta && (
                          <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem' }} onClick={() => onLoadSlot(slotId)}>
                            <FolderOpen size={13} /> Load
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 10, paddingTop: 6 }}>
                <button className="btn-secondary" onClick={onExportJson}><Download size={14} /> Export JSON Save</button>
                <label className="btn-secondary" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Import JSON Save
                  <input type="file" accept=".json" onChange={handleImportFile} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
          )}

          {tab === 'graphics' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ background: 'var(--bg-card)', padding: 14, borderRadius: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong style={{ fontSize: '0.88rem' }}>Graphics Preset</strong>
                  <span className="badge" style={{ color: '#4ade80' }}>Recommended: {GRAPHICS_PRESETS[recommended].label}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))', gap: 8 }}>
                  {GRAPHICS_PRESET_ORDER.map((id) => {
                    const p = GRAPHICS_PRESETS[id];
                    const active = graphicsPreset === id;
                    return (
                      <button
                        key={id}
                        className={active ? 'btn-primary' : 'btn-secondary'}
                        onClick={() => onChangeGraphicsPreset(id)}
                        style={{ flexDirection: 'column', gap: 2, padding: '10px 8px', fontSize: '0.8rem' }}
                      >
                        <strong>{p.label}</strong>
                        <span style={{ fontSize: '0.64rem', opacity: 0.85 }}>{p.shadowMapSize}px shadows</span>
                      </button>
                    );
                  })}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: 10 }}>
                  {GRAPHICS_PRESETS[graphicsPreset].description}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8, marginTop: 12 }}>
                  {(
                    [
                      ['enableIBLReflections', 'IBL / Reflections'],
                      ['enableShadows', 'Dynamic Shadows'],
                      ['enablePuddles', 'Rain Puddles & Ripples'],
                      ['enableWeatherEffects', 'Weather Particles'],
                      ['enableClothAndHair', 'Cloth & Hair Physics'],
                      ['enableCinematicCamera', 'Cinematic Dialogue FOV'],
                    ] as Array<[keyof GraphicsOptions, string]>
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        fontSize: '0.76rem',
                        color: '#cbd5e1',
                        background: 'rgba(255,255,255,0.04)',
                        padding: '7px 10px',
                        borderRadius: 9,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(graphicsOptions[key])}
                        onChange={(e) =>
                          onChangeGraphicsOptions({ ...graphicsOptions, [key]: e.target.checked })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: 8 }}>
                  Note: Hardware DXR ray tracing & Path Tracing require UE5.4+ (see <code>ue5-blueprint/Config/DefaultRayTracingAndAnimation.ini</code>).
                  WebGL uses real-time PMREM environment reflections so the game stays playable everywhere.
                </div>
              </div>

              <div style={{ background: 'var(--bg-card)', padding: 14, borderRadius: 12 }}>
                <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: 8 }}>Weather & Lighting Tester</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(['Clear', 'GoldenHour', 'Cloudy', 'Fog', 'Rain', 'HeavyRain', 'Thunderstorm', 'Windy', 'Snow'] as WeatherType[]).map((w) => (
                    <button
                      key={w}
                      className={`btn-chip ${state.clock.weather === w ? 'active' : ''}`}
                      onClick={() => onChangeWeather(w)}
                    >
                      {w}
                    </button>
                  ))}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 8 }}>
                  Try <strong>Thunderstorm</strong> for lightning, thunder audio, wet road reflections, puddles, NPC umbrellas & swaying curtains!
                </div>
              </div>

              <div style={{ background: 'var(--bg-card)', padding: 14, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                  <strong style={{ fontSize: '0.86rem' }}>Physics Test Area</strong>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: 3 }}>
                    Hardcover Book, Ceramic Mug, Wooden Chair & Fragile Glass Vase. Grab with [E], throw with [E], drop with [G].
                  </div>
                </div>
                <button className="btn-primary" onClick={onTeleportPhysicsSandbox}>Go There</button>
              </div>
            </div>
          )}

          {tab === 'ai' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: 'var(--bg-card)', padding: 14, borderRadius: 12, fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.55 }}>
                LIFEVERSE uses a <strong>hybrid narrative engine</strong>: authored storylines drive major plot beats while optional LLM dialogue generates contextual NPC responses using persistent memories, moods, and PG-13 guardrails. If offline or no key is set, the built-in offline engine responds seamlessly.
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.84rem' }}>
                <input
                  type="checkbox"
                  checked={aiDraft.enabled}
                  onChange={(e) => setAiDraft({ ...aiDraft, enabled: e.target.checked })}
                />
                Enable optional live AI API calls
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#94a3b8' }}>
                Provider
                <select value={aiDraft.provider} onChange={(e) => setAiDraft({ ...aiDraft, provider: e.target.value as AIConfig['provider'] })}>
                  <option value="offline">Offline Built-In Engine</option>
                  <option value="gemini">Google Gemini API</option>
                  <option value="openai">OpenAI API</option>
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#94a3b8' }}>
                API Key (stored locally in your browser save only)
                <input type="password" value={aiDraft.apiKey} onChange={(e) => setAiDraft({ ...aiDraft, apiKey: e.target.value })} placeholder="Paste API key (optional)" />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.78rem', color: '#94a3b8' }}>
                Model
                <input value={aiDraft.model} onChange={(e) => setAiDraft({ ...aiDraft, model: e.target.value })} placeholder="gemini-2.0-flash or gpt-4o-mini" />
              </label>
              <button className="btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => onUpdateAiConfig(aiDraft)}>
                Save AI Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
