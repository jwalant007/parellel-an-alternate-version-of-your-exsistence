import React, { useState } from 'react';
import { ArrowLeft, Check, Play, User } from 'lucide-react';
import {
  BodyType,
  CharacterAppearance,
  HairStyle,
  ScenarioDefinition,
  VoiceStyle,
} from '../types/game';
import { WARDROBE_CATALOG } from '../data/wardrobe';

interface CharacterCreatorProps {
  scenario: ScenarioDefinition;
  onBack: () => void;
  onConfirm: (appearance: CharacterAppearance) => void;
}

const SKIN_TONES = ['#f3d2be', '#e0b190', '#d9a482', '#c6906d', '#a9714f', '#7c5035', '#5a3824'];
const HAIR_COLORS = ['#111827', '#2c1e16', '#5b3a29', '#a16207', '#7f1d1d', '#cbd5e1'];
const HAIR_STYLES: HairStyle[] = ['short', 'wavy', 'curls', 'long', 'bun', 'fade', 'bob'];
const BODY_TYPES: BodyType[] = ['slim', 'athletic', 'average', 'broad'];
const VOICES: VoiceStyle[] = ['warm', 'confident', 'calm', 'energetic', 'thoughtful'];
const TRAITS = ['Curious', 'Empathetic', 'Ambitious', 'Loyal', 'Creative', 'Bold', 'Disciplined', 'Calm', 'Strategic'];

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({ scenario, onBack, onConfirm }) => {
  const [draft, setDraft] = useState<CharacterAppearance>({ ...scenario.defaultPlayer });

  const toggleTrait = (t: string) => {
    setDraft((prev) => {
      const has = prev.personality.includes(t);
      if (has) return { ...prev, personality: prev.personality.filter((x) => x !== t) };
      if (prev.personality.length >= 4) return prev;
      return { ...prev, personality: [...prev.personality, t] };
    });
  };

  const freeTops = WARDROBE_CATALOG.filter((i) => i.slot === 'top' && (i.price === 0 || i.id === scenario.defaultPlayer.topId));
  const freeBots = WARDROBE_CATALOG.filter((i) => i.slot === 'bottom' && (i.price === 0 || i.id === scenario.defaultPlayer.bottomId));
  const freeShoes = WARDROBE_CATALOG.filter((i) => i.slot === 'shoe' && (i.price === 0 || i.id === scenario.defaultPlayer.shoeId));
  const topColor = WARDROBE_CATALOG.find((i) => i.id === draft.topId)?.color ?? '#1e3a5f';
  const botColor = WARDROBE_CATALOG.find((i) => i.id === draft.bottomId)?.color ?? '#1e293b';

  return (
    <div className="menu-bg" style={{ padding: '28px 20px' }}>
      <div className="glass animate-in" style={{ maxWidth: 1020, margin: '0 auto', padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <button className="btn-secondary" onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.12em', color: scenario.accentColor, fontWeight: 700 }}>
              {scenario.title.toUpperCase()}
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Customize Your Character</h2>
          </div>
          <button className="btn-primary" onClick={() => onConfirm({ ...draft, name: draft.name.trim() || 'Alex' })}>
            <Play size={16} fill="currentColor" /> Enter World
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24, alignItems: 'start' }}>
          {/* Stylized live avatar preview */}
          <div
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(15,23,42,0.8))',
              borderRadius: 16,
              border: '1px solid var(--border)',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <svg width="160" height="240" viewBox="0 0 160 240">
              <ellipse cx="80" cy="226" rx="44" ry="8" fill="rgba(0,0,0,0.4)" />
              {/* Legs */}
              <rect x="58" y="150" width="18" height="68" rx="8" fill={botColor} />
              <rect x="84" y="150" width="18" height="68" rx="8" fill={botColor} />
              {/* Shoes */}
              <rect x="55" y="210" width="24" height="11" rx="5" fill="#e2e8f0" />
              <rect x="81" y="210" width="24" height="11" rx="5" fill="#e2e8f0" />
              {/* Torso */}
              <rect
                x={draft.bodyType === 'broad' ? 40 : draft.bodyType === 'slim' ? 50 : 44}
                y="88"
                width={draft.bodyType === 'broad' ? 80 : draft.bodyType === 'slim' ? 60 : 72}
                height="70"
                rx="18"
                fill={topColor}
              />
              {/* Head */}
              <circle cx="80" cy="54" r="28" fill={draft.skinTone} />
              {/* Hair */}
              <path d="M52 50 C52 20, 108 20, 108 50 C102 38, 58 38, 52 50 Z" fill={draft.hairColor} />
              {draft.hairStyle === 'long' && (
                <rect x="50" y="48" width="60" height="40" rx="12" fill={draft.hairColor} opacity="0.85" />
              )}
              <circle cx="70" cy="54" r="3" fill="#0f172a" />
              <circle cx="90" cy="54" r="3" fill="#0f172a" />
              <path d="M72 67 Q80 73 88 67" stroke="#7f1d1d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              {draft.accessory === 'glasses' && (
                <>
                  <circle cx="70" cy="54" r="8" fill="none" stroke="#1e293b" strokeWidth="2.4" />
                  <circle cx="90" cy="54" r="8" fill="none" stroke="#1e293b" strokeWidth="2.4" />
                  <line x1="78" y1="54" x2="82" y2="54" stroke="#1e293b" strokeWidth="2.4" />
                </>
              )}
              {draft.accessory === 'scarf' && (
                <rect x="60" y="80" width="40" height="12" rx="6" fill="#c2976b" />
              )}
            </svg>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{draft.name || 'Alex'}</div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                Age {draft.age} • {draft.heightCm} cm • {draft.bodyType} • {draft.voice} voice
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, justifyContent: 'center', marginTop: 8 }}>
                {draft.personality.map((t) => (
                  <span key={t} className="badge" style={{ color: '#fde68a' }}>{t}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Customization Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} className="scroll-y">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 140px', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><User size={13} /> Character Name</span>
                <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Your name" />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#cbd5e1' }}>
                Age
                <input
                  type="number"
                  min={14}
                  max={75}
                  value={draft.age}
                  onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) || scenario.startingAge })}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.78rem', color: '#cbd5e1' }}>
                Height ({draft.heightCm} cm)
                <input
                  type="range"
                  min={152}
                  max={200}
                  value={draft.heightCm}
                  onChange={(e) => setDraft({ ...draft, heightCm: Number(e.target.value) })}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginBottom: 6 }}>Skin Appearance</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {SKIN_TONES.map((c) => (
                    <button
                      key={c}
                      onClick={() => setDraft({ ...draft, skinTone: c })}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: c,
                        border: draft.skinTone === c ? '3px solid #f59e0b' : '2px solid rgba(255,255,255,0.2)',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginBottom: 6 }}>Hair Color</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setDraft({ ...draft, hairColor: c })}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: c,
                        border: draft.hairColor === c ? '3px solid #f59e0b' : '2px solid rgba(255,255,255,0.2)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginBottom: 6 }}>Hairstyle</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {HAIR_STYLES.map((st) => (
                  <button
                    key={st}
                    className={`btn-chip ${draft.hairStyle === st ? 'active' : ''}`}
                    onClick={() => setDraft({ ...draft, hairStyle: st })}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.76rem', color: '#94a3b8' }}>
                Body Type
                <select value={draft.bodyType} onChange={(e) => setDraft({ ...draft, bodyType: e.target.value as BodyType })}>
                  {BODY_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.76rem', color: '#94a3b8' }}>
                Voice Style
                <select value={draft.voice} onChange={(e) => setDraft({ ...draft, voice: e.target.value as VoiceStyle })}>
                  {VOICES.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.76rem', color: '#94a3b8' }}>
                Accessory
                <select value={draft.accessory} onChange={(e) => setDraft({ ...draft, accessory: e.target.value as CharacterAppearance['accessory'] })}>
                  <option value="none">None</option>
                  <option value="glasses">Glasses</option>
                  <option value="watch">Watch</option>
                  <option value="scarf">Scarf</option>
                  <option value="cap">Cap</option>
                  <option value="necklace">Necklace</option>
                </select>
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.76rem', color: '#94a3b8' }}>
                Starting Top
                <select value={draft.topId} onChange={(e) => setDraft({ ...draft, topId: e.target.value })}>
                  {freeTops.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.76rem', color: '#94a3b8' }}>
                Bottoms
                <select value={draft.bottomId} onChange={(e) => setDraft({ ...draft, bottomId: e.target.value })}>
                  {freeBots.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.76rem', color: '#94a3b8' }}>
                Footwear
                <select value={draft.shoeId} onChange={(e) => setDraft({ ...draft, shoeId: e.target.value })}>
                  {freeShoes.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </label>
            </div>

            <div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginBottom: 6 }}>
                Personality Traits (pick up to 4 — shapes NPC compatibility)
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {TRAITS.map((t) => {
                  const active = draft.personality.includes(t);
                  return (
                    <button key={t} className={`btn-chip ${active ? 'active' : ''}`} onClick={() => toggleTrait(t)}>
                      {active && <Check size={11} style={{ marginRight: 4 }} />}
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.76rem', color: '#94a3b8' }}>
              Starting Background
              <input value={draft.background} onChange={(e) => setDraft({ ...draft, background: e.target.value })} />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
