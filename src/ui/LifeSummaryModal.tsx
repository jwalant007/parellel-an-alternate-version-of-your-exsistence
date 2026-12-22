import React from 'react';
import { Sparkles, Award, RotateCcw } from 'lucide-react';
import { EndingDef, GameState } from '../types/game';
import { revealHiddenConsequences } from '../core/butterflyEngine';
import { computeOverallScore } from '../core/progressionEngine';

interface LifeSummaryModalProps {
  state: GameState;
  ending: EndingDef;
  onContinuePlaying: () => void;
  onReturnMenu: () => void;
}

export const LifeSummaryModal: React.FC<LifeSummaryModalProps> = ({
  state,
  ending,
  onContinuePlaying,
  onReturnMenu,
}) => {
  const revealed = revealHiddenConsequences(state);
  const overall = computeOverallScore(state.stats);

  return (
    <div className="modal-backdrop">
      <div className="glass animate-in scroll-y" style={{ maxWidth: 680, width: '100%', maxHeight: '88vh', padding: 30 }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <Award size={36} color="#f59e0b" style={{ marginBottom: 8 }} />
          <div className="badge" style={{ color: '#fde68a', marginBottom: 8 }}>{ending.subtitle}</div>
          <h2 className="title-display" style={{ fontSize: '1.9rem', marginBottom: 10 }}>{ending.title}</h2>
          <p style={{ color: '#cbd5e1', lineHeight: 1.65 }}>{ending.description}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 18, marginTop: 14, fontSize: '0.82rem', color: '#94a3b8' }}>
            <span>Day {state.clock.day}</span>
            <span>• Overall Score {overall}</span>
            <span>• {state.decisions.length} Decisions</span>
            <span>• {state.memories.length} Memories</span>
          </div>
        </div>

        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#f59e0b', fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} /> Your Butterfly Effect Timeline (Hidden Consequences Revealed)
          </div>
          {revealed.length === 0 ? (
            <div style={{ color: '#94a3b8', fontSize: '0.84rem' }}>
              Keep talking to NPCs and making meaningful choices — your ripple chain is just beginning.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {revealed.map((entry) => (
                <div key={entry.nodeId} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{entry.title}</span>
                    <span className="badge">{entry.horizon} • Day {entry.triggeredDay}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>{entry.effectSummary}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
          <button className="btn-secondary" onClick={onContinuePlaying}>Keep Living This Life</button>
          <button className="btn-primary" onClick={onReturnMenu}><RotateCcw size={15} /> Main Menu</button>
        </div>
      </div>
    </div>
  );
};
