import React from 'react';
import { Play, Sparkles, GraduationCap, Trophy, School, FolderOpen, Volume2, VolumeX } from 'lucide-react';
import { SaveSlotMeta, ScenarioDefinition } from '../types/game';
import { SCENARIO_REGISTRY } from '../data/scenarios';

interface MainMenuProps {
  saveSlots: SaveSlotMeta[];
  muted: boolean;
  onToggleMute: () => void;
  onSelectScenario: (scenario: ScenarioDefinition) => void;
  onOpenCustomCreator: () => void;
  onLoadSlot: (slotId: string) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  saveSlots,
  muted,
  onToggleMute,
  onSelectScenario,
  onOpenCustomCreator,
  onLoadSlot,
}) => {
  const iconFor = (cat: ScenarioDefinition['category']) => {
    switch (cat) {
      case 'school': return <School size={22} />;
      case 'sports': return <Trophy size={22} />;
      case 'college': return <GraduationCap size={22} />;
      default: return <Sparkles size={22} />;
    }
  };

  return (
    <div className="menu-bg">
      <div
        style={{
          maxWidth: 1120,
          margin: '0 auto',
          padding: '44px 28px 60px',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 32,
        }}
      >
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge" style={{ borderColor: 'rgba(245,158,11,0.45)', color: '#fde68a' }}>
              <Sparkles size={12} /> Version 2.0 • Playable 3D Prototype
            </span>
          </div>
          <button className="btn-secondary" onClick={onToggleMute} style={{ padding: '8px 14px' }}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            <span style={{ fontSize: '0.8rem' }}>{muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>

        {/* Hero Title */}
        <div style={{ textAlign: 'center', padding: '18px 0 8px' }} className="animate-in">
          <h1
            className="title-display"
            style={{
              fontSize: 'clamp(2.8rem, 6.2vw, 5.2rem)',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #fff8eb 0%, #fde68a 48%, #f59e0b 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: 14,
              textShadow: '0 10px 50px rgba(245,158,11,0.2)',
            }}
          >
            LIFEVERSE
          </h1>
          <p
            style={{
              maxWidth: 640,
              margin: '0 auto',
              color: '#cbd5e1',
              fontSize: '1.05rem',
              lineHeight: 1.65,
            }}
          >
            An AI-powered first-person life simulator. Every conversation leaves a memory.
            Every quiet choice ripples months into the future. Live another existence.
          </p>
        </div>

        {/* Scenarios */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#94a3b8', fontWeight: 600 }}>
              Choose Your Life Scenario
            </span>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
              Data-driven registry • Add custom scenarios without rebuilding core systems
            </span>
          </div>

          <div className="scenario-grid">
            {SCENARIO_REGISTRY.map((s) => (
              <button
                key={s.id}
                className="scenario-card"
                onClick={() => onSelectScenario(s)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      display: 'grid',
                      placeItems: 'center',
                      background: `${s.accentColor}26`,
                      color: s.accentColor,
                      border: `1px solid ${s.accentColor}55`,
                    }}
                  >
                    {iconFor(s.category)}
                  </div>
                  <span className="badge" style={{ color: s.accentColor, borderColor: `${s.accentColor}44` }}>
                    Age {s.startingAge} • {s.season}
                  </span>
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: 4 }}>{s.title}</div>
                <div style={{ fontSize: '0.8rem', color: s.accentColor, fontWeight: 500 }}>{s.location}, {s.country}</div>
                <p style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5, flex: 1 }}>
                  {s.subtitle}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: '#f8fafc', fontWeight: 600 }}>
                  <Play size={14} fill="currentColor" /> Begin Life
                </div>
              </button>
            ))}

            {/* Custom Life Creator Card */}
            <button
              className="scenario-card"
              onClick={onOpenCustomCreator}
              style={{
                borderColor: 'rgba(167,139,250,0.35)',
                background: 'linear-gradient(155deg, rgba(167,139,250,0.14), rgba(15,23,42,0.75))',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(167,139,250,0.22)',
                    color: '#c4b5fd',
                    border: '1px solid rgba(167,139,250,0.5)',
                  }}
                >
                  <Sparkles size={22} />
                </div>
                <span className="badge" style={{ color: '#c4b5fd', borderColor: 'rgba(167,139,250,0.4)' }}>
                  Custom Scenario
                </span>
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: 4 }}>Custom Life</div>
              <div style={{ fontSize: '0.8rem', color: '#c4b5fd', fontWeight: 500 }}>Anywhere • Any Dream</div>
              <p style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.5, flex: 1 }}>
                Design your own age, country, city, background, career, relationships, and ambitions.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: '#e9d5ff', fontWeight: 600 }}>
                <Sparkles size={14} /> Open Creator
              </div>
            </button>
          </div>
        </div>

        {/* Continue Saved Life */}
        {saveSlots.length > 0 && (
          <div className="glass" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: '0.82rem', color: '#94a3b8', fontWeight: 600 }}>
              <FolderOpen size={15} /> CONTINUE A SAVED LIFE
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {saveSlots.map((slot) => (
                <button
                  key={slot.slotId}
                  className="btn-secondary"
                  onClick={() => onLoadSlot(slot.slotId)}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '10px 14px' }}
                >
                  <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{slot.scenarioTitle}</span>
                  <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                    {slot.label} • {slot.playerName} • Day {slot.day} ({slot.season})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: '0.74rem', color: '#64748b' }}>
          <span>Hybrid 3D Web Prototype (Three.js + React) • Portable UE5 C++ Blueprint Included</span>
          <span>Controls: WASD Move • Drag / Double-Click Look • E Interact • P Phone • Esc Menu</span>
        </div>
      </div>
    </div>
  );
};
