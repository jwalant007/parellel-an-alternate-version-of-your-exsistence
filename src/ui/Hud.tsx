import React from 'react';
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Sun,
  Sunset,
  Wind,
  Snowflake,
  Smartphone,
  Menu,
  Shirt,
  FastForward,
  Armchair,
  Car,
  Sparkles,
} from 'lucide-react';
import { GameState, InteractableTarget, ScenarioDefinition } from '../types/game';
import { formatTime } from '../core/clockWeather';
import { formatMoney } from '../core/progressionEngine';
import { getUnreadCount } from '../core/smartphoneEngine';
import { getPendingRipplesCount } from '../core/butterflyEngine';

interface HudProps {
  state: GameState;
  scenario: ScenarioDefinition;
  hoverTarget: InteractableTarget | null;
  toast: string | null;
  onTogglePhone: () => void;
  onOpenPause: () => void;
  onOpenWardrobe: () => void;
  onAdvanceHour: () => void;
  onToggleSit: () => void;
  onInteractClick: () => void;
  onVirtualMove?: (forward: number, strafe: number) => void;
}

export const Hud: React.FC<HudProps> = ({
  state,
  scenario,
  hoverTarget,
  toast,
  onTogglePhone,
  onOpenPause,
  onOpenWardrobe,
  onAdvanceHour,
  onToggleSit,
  onInteractClick,
  onVirtualMove,
}) => {
  const loc = scenario.locations.find((l) => l.id === state.currentLocationId);
  const unread = getUnreadCount(state.messages, state.notifications);
  const pendingRipples = getPendingRipplesCount(state, scenario);

  const weatherIcon = () => {
    switch (state.clock.weather) {
      case 'Thunderstorm': return <CloudLightning size={15} color="#fde047" />;
      case 'HeavyRain': return <CloudRain size={15} color="#60a5fa" />;
      case 'Rain': return <CloudRain size={15} color="#93c5fd" />;
      case 'Fog': return <CloudFog size={15} color="#cbd5e1" />;
      case 'Cloudy': return <Cloud size={15} color="#cbd5e1" />;
      case 'GoldenHour': return <Sunset size={15} color="#fbbf24" />;
      case 'Windy': return <Wind size={15} color="#a7f3d0" />;
      case 'Snow': return <Snowflake size={15} color="#e0f2fe" />;
      default: return <Sun size={15} color="#fde047" />;
    }
  };

  const needBar = (label: string, val: number, color: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 56 }}>
      <span style={{ fontSize: '0.62rem', color: '#cbd5e1', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</span>
      <div style={{ height: 4, borderRadius: 99, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
        <div style={{ width: `${Math.max(0, Math.min(100, val))}%`, height: '100%', background: color, transition: 'width 0.35s ease' }} />
      </div>
    </div>
  );

  return (
    <>
      {/* Subtle Center Reticle */}
      <div className={`reticle ${hoverTarget ? 'active' : ''}`} />

      {/* Top Left: Day / Clock / Weather / Location */}
      <div
        className="glass"
        style={{
          position: 'fixed',
          top: 16,
          left: 16,
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          zIndex: 20,
          borderRadius: 14,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontFamily: 'var(--font-mono)', fontSize: '0.95rem', fontWeight: 600 }}>
            {weatherIcon()}
            <span>{formatTime(state.clock.hour)}</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
            Day {state.clock.day} • {state.clock.weekday} • {state.clock.season}
          </div>
        </div>
        <div style={{ width: 1, height: 28, background: 'var(--border)' }} />
        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{loc?.name ?? scenario.location}</div>
          <div style={{ fontSize: '0.72rem', color: '#4ade80', fontFamily: 'var(--font-mono)' }}>
            {formatMoney(state.stats.finances)}
            {state.clock.holidayName && (
              <span style={{ color: '#fbbf24', marginLeft: 8 }}>• {state.clock.holidayName}</span>
            )}
          </div>
        </div>
      </div>

      {/* Top Right: Quick Action Buttons */}
      <div style={{ position: 'fixed', top: 16, right: 16, display: 'flex', gap: 8, zIndex: 20 }}>
        {pendingRipples > 0 && (
          <button className="glass" onClick={onOpenPause} style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 6, borderRadius: 12, fontSize: '0.75rem', color: '#fde68a' }}>
            <Sparkles size={14} color="#f59e0b" /> {pendingRipples} ripple{pendingRipples > 1 ? 's' : ''}
          </button>
        )}
        <button className="glass" onClick={onAdvanceHour} title="Skip +1 hour" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 6, borderRadius: 12, fontSize: '0.76rem' }}>
          <FastForward size={14} /> +1h
        </button>
        <button className="glass" onClick={onOpenWardrobe} title="Wardrobe" style={{ padding: '8px 11px', borderRadius: 12 }}>
          <Shirt size={16} />
        </button>
        <button className="glass" onClick={onToggleSit} title="Sit / Stand" style={{ padding: '8px 11px', borderRadius: 12, borderColor: state.isSitting ? '#f59e0b' : undefined }}>
          {state.isDriving ? <Car size={16} color="#f59e0b" /> : <Armchair size={16} color={state.isSitting ? '#f59e0b' : undefined} />}
        </button>
        <button className="glass" onClick={onTogglePhone} title="Smartphone [P]" style={{ position: 'relative', padding: '8px 12px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem' }}>
          <Smartphone size={16} /> Phone
          {unread.total > 0 && (
            <span style={{ position: 'absolute', top: -4, right: -4, background: '#ef4444', color: '#fff', borderRadius: 99, fontSize: '0.62rem', fontWeight: 700, padding: '1px 5px' }}>
              {unread.total}
            </span>
          )}
        </button>
        <button className="glass" onClick={onOpenPause} title="Menu / Save [Esc]" style={{ padding: '8px 11px', borderRadius: 12 }}>
          <Menu size={16} />
        </button>
      </div>

      {/* Bottom Left: Compact Needs Bar */}
      <div
        className="glass"
        style={{
          position: 'fixed',
          bottom: 16,
          left: 16,
          padding: '9px 14px',
          display: 'flex',
          gap: 12,
          borderRadius: 14,
          zIndex: 20,
        }}
      >
        {needBar('Energy', state.needs.energy, '#38bdf8')}
        {needBar('Hunger', state.needs.hunger, '#f59e0b')}
        {needBar('Hygiene', state.needs.hygiene, '#22c55e')}
        {needBar('Social', state.needs.social, '#ec4899')}
        {needBar('Calm', 100 - state.needs.stress, '#a78bfa')}
      </div>

      {/* Subtle Bottom Center Hover Interaction Prompt */}
      {hoverTarget && (
        <button
          onClick={onInteractClick}
          className="glass animate-in"
          style={{
            position: 'fixed',
            bottom: 72,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 18px',
            borderRadius: 999,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            zIndex: 22,
            borderColor: 'rgba(245,158,11,0.55)',
          }}
        >
          <span className="badge" style={{ background: '#f59e0b', color: '#0b1120', border: 'none' }}>E</span>
          <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{hoverTarget.label}</span>
          {hoverTarget.hint && <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>• {hoverTarget.hint}</span>}
        </button>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          className="glass animate-in"
          style={{
            position: 'fixed',
            top: 76,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '9px 18px',
            borderRadius: 999,
            fontSize: '0.82rem',
            fontWeight: 500,
            color: '#fde68a',
            borderColor: 'rgba(245,158,11,0.45)',
            zIndex: 28,
          }}
        >
          {toast}
        </div>
      )}

      {/* Mobile / Touch Virtual D-Pad */}
      <div className="touch-controls">
        <div className="touch-pad">
          <div />
          <button
            className="touch-btn"
            onPointerDown={() => onVirtualMove?.(1, 0)}
            onPointerUp={() => onVirtualMove?.(0, 0)}
            onPointerLeave={() => onVirtualMove?.(0, 0)}
            onPointerCancel={() => onVirtualMove?.(0, 0)}
          >
            ▲
          </button>
          <div />
          <button
            className="touch-btn"
            onPointerDown={() => onVirtualMove?.(0, -1)}
            onPointerUp={() => onVirtualMove?.(0, 0)}
            onPointerLeave={() => onVirtualMove?.(0, 0)}
            onPointerCancel={() => onVirtualMove?.(0, 0)}
          >
            ◄
          </button>
          <button
            className="touch-btn"
            style={{ fontSize: '0.72rem' }}
            onClick={onInteractClick}
          >
            E
          </button>
          <button
            className="touch-btn"
            onPointerDown={() => onVirtualMove?.(0, 1)}
            onPointerUp={() => onVirtualMove?.(0, 0)}
            onPointerLeave={() => onVirtualMove?.(0, 0)}
            onPointerCancel={() => onVirtualMove?.(0, 0)}
          >
            ►
          </button>
          <div />
          <button
            className="touch-btn"
            onPointerDown={() => onVirtualMove?.(-1, 0)}
            onPointerUp={() => onVirtualMove?.(0, 0)}
            onPointerLeave={() => onVirtualMove?.(0, 0)}
            onPointerCancel={() => onVirtualMove?.(0, 0)}
          >
            ▼
          </button>
          <div />
        </div>
      </div>

      {/* Subtle Controls Hint */}
      <div
        className="controls-hint-desktop"
        style={{
          position: 'fixed',
          bottom: 18,
          right: 20,
          fontSize: '0.68rem',
          color: 'rgba(226,232,240,0.6)',
          background: 'rgba(7,11,20,0.45)',
          padding: '5px 10px',
          borderRadius: 99,
          pointerEvents: 'none',
          zIndex: 18,
        }}
      >
        WASD Move • Drag / Dbl-Click Look • Shift Run • E Interact • P Phone
      </div>
    </>
  );
};
