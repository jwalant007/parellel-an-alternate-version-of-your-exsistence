import React, { useState } from 'react';
import { Heart, MessageSquare, Send, Sparkles, X, Brain } from 'lucide-react';
import {
  DialogueChoice,
  GameState,
  NpcDefinition,
  ScenarioDefinition,
  StoryBeat,
} from '../types/game';
import { generateHybridReply } from '../core/dialogueEngine';
import { getRelevantMemories } from '../core/memoryEngine';
import { getStageLabel } from '../core/relationshipEngine';

interface DialogueOverlayProps {
  npc: NpcDefinition;
  state: GameState;
  scenario: ScenarioDefinition;
  activeBeat: StoryBeat | null;
  onClose: () => void;
  onChooseBeat: (beatId: string, choice: DialogueChoice) => void;
  onAiReply: (playerMsg: string, result: Awaited<ReturnType<typeof generateHybridReply>>) => void;
  onRomanceAction: (kind: 'flirt' | 'hold_hands' | 'hug' | 'kiss' | 'date' | 'movie' | 'walk' | 'gift' | 'confess' | 'apologize' | 'reconcile' | 'breakup') => void;
}

export const DialogueOverlay: React.FC<DialogueOverlayProps> = ({
  npc,
  state,
  scenario,
  activeBeat,
  onClose,
  onChooseBeat,
  onAiReply,
  onRomanceAction,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [spokenLine, setSpokenLine] = useState<string>(
    activeBeat?.openingLine ??
      (state.npcStates[npc.id]?.lastSpokenLine ||
      npc.greetingLines[state.clock.day % Math.max(1, npc.greetingLines.length)]),
  );
  const [replySource, setReplySource] = useState<'authored' | 'offline' | 'openai' | 'gemini'>(
    activeBeat ? 'authored' : 'offline',
  );
  const [beatResolved, setBeatResolved] = useState(false);

  const rel = state.relationships[npc.id];
  const rt = state.npcStates[npc.id];
  const memories = getRelevantMemories(state.memories, npc.id, state.clock.day, 3);

  const sendFreeChat = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setLoading(true);
    setInput('');
    const result = await generateHybridReply(state.aiConfig, state, scenario, npc, rel, text);
    setSpokenLine(result.reply);
    setReplySource(result.source);
    onAiReply(text, result);
    setLoading(false);
  };

  const handleBeatChoice = (choice: DialogueChoice) => {
    if (!activeBeat) return;
    setSpokenLine(choice.reply);
    setReplySource('authored');
    setBeatResolved(true);
    onChooseBeat(activeBeat.id, choice);
  };

  return (
    <div className="modal-backdrop" style={{ alignItems: 'flex-end', paddingBottom: 28 }}>
      <div className="glass animate-in" style={{ width: 'min(760px, 100%)', padding: 22 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{npc.name}</h3>
              <span className="badge" style={{ color: '#fde68a' }}>{getStageLabel(rel.stage)}</span>
              <span className="badge" style={{ color: '#38bdf8' }}>Mood: {rt?.mood ?? 'neutral'}</span>
              {npc.romanceable && <span className="badge" style={{ color: '#f472b6' }}><Heart size={10} /> Romance {Math.round(rel.romance)}</span>}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: 3 }}>
              {npc.role} • {rt?.currentActivity} • Affinity {Math.round(rel.affinity)} • Trust {Math.round(rel.trust)} • Match {rel.compatibility}%
            </div>
          </div>
          <button className="btn-secondary" onClick={onClose} style={{ padding: 8 }}>
            <X size={16} />
          </button>
        </div>

        {/* Spoken Dialogue Line */}
        <div
          style={{
            background: 'rgba(15,23,42,0.75)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: '15px 18px',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            <span>{activeBeat && !beatResolved ? activeBeat.title : 'Conversation'}</span>
            <span>
              {replySource === 'authored'
                ? 'Story Beat'
                : replySource === 'offline'
                  ? 'Offline AI Fallback'
                  : `Live AI (${replySource})`}
            </span>
          </div>
          <p style={{ fontSize: '1rem', lineHeight: 1.6, color: '#f1f5f9' }}>“{spokenLine}”</p>
        </div>

        {/* Story Beat Choices */}
        {activeBeat && !beatResolved && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            {activeBeat.choices.map((c) => (
              <button
                key={c.id}
                onClick={() => handleBeatChoice(c)}
                className="btn-secondary"
                style={{ justifyContent: 'space-between', textAlign: 'left', padding: '12px 15px' }}
              >
                <span style={{ fontWeight: 500, fontSize: '0.88rem' }}>{c.label}</span>
                {c.butterflyTag && (
                  <span className="badge" style={{ color: '#fde68a', borderColor: 'rgba(245,158,11,0.5)' }}>
                    <Sparkles size={10} /> Ripple
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Quick PG-13 Social & Romance Interactions */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          <button className="btn-chip" onClick={() => onRomanceAction('walk')}>Walk Together</button>
          <button className="btn-chip" onClick={() => onRomanceAction('movie')}>Watch Movie ($20)</button>
          <button className="btn-chip" onClick={() => onRomanceAction('gift')}>Give Gift ($30)</button>
          {npc.romanceable && (
            <>
              <button className="btn-chip" style={{ borderColor: 'rgba(236,72,153,0.4)', color: '#f9a8d4' }} onClick={() => onRomanceAction('flirt')}>Flirt</button>
              <button className="btn-chip" style={{ borderColor: 'rgba(236,72,153,0.4)', color: '#f9a8d4' }} onClick={() => onRomanceAction('hold_hands')}>Hold Hands</button>
              <button className="btn-chip" style={{ borderColor: 'rgba(236,72,153,0.4)', color: '#f9a8d4' }} onClick={() => onRomanceAction('hug')}>Hug</button>
              {rel.romance >= 18 && (
                <button className="btn-chip" style={{ borderColor: 'rgba(236,72,153,0.5)', color: '#f472b6' }} onClick={() => onRomanceAction('date')}>Ask on Date ($35)</button>
              )}
              {rel.romance >= 40 && rel.trust >= 35 && (
                <button className="btn-chip" style={{ borderColor: 'rgba(236,72,153,0.65)', color: '#f472b6' }} onClick={() => onRomanceAction('kiss')}>Kiss (PG-13)</button>
              )}
              {rel.romance >= 60 && (
                <button className="btn-chip" style={{ borderColor: 'rgba(245,158,11,0.55)', color: '#fde68a' }} onClick={() => onRomanceAction('confess')}>Confess Feelings</button>
              )}
            </>
          )}
          {(rel.jealousy > 10 || rel.argumentsCount > 0) && (
            <button className="btn-chip" onClick={() => onRomanceAction('reconcile')}>Reconcile</button>
          )}
          {(rel.stage === 'dating' || rel.stage === 'partner') && (
            <button className="btn-chip" style={{ color: '#fca5a5' }} onClick={() => onRomanceAction('breakup')}>Break Up</button>
          )}
        </div>

        {/* Free-form Hybrid AI Chat Input */}
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendFreeChat()}
              placeholder={`Say anything to ${npc.name}... (e.g. ask about memories, make a promise, flirt)`}
              style={{ width: '100%', paddingLeft: 36 }}
            />
            <MessageSquare size={15} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          </div>
          <button className="btn-primary" onClick={sendFreeChat} disabled={loading}>
            <Send size={15} /> {loading ? '...' : 'Say'}
          </button>
        </div>

        {/* Persistent Memory Peek */}
        {memories.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.72rem', color: '#94a3b8' }}>
            <Brain size={13} color="#a78bfa" />
            <span>Remembers:</span>
            {memories.slice(0, 2).map((m) => (
              <span key={m.id} className="badge" style={{ textTransform: 'none', fontWeight: 400, color: '#cbd5e1' }}>
                Day {m.day}: {m.summary.slice(0, 56)}{m.summary.length > 56 ? '…' : ''}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
