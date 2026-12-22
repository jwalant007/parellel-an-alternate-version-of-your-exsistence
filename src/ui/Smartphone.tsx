import React, { useState } from 'react';
import {
  MessageCircle,
  Phone,
  Globe,
  Calendar,
  MapPin,
  Camera,
  FileText,
  Users,
  Bell,
  X,
  ArrowLeft,
  Heart,
  Send,
  Plus,
  Trash2,
} from 'lucide-react';
import { GameState, PhoneMessage, ScenarioDefinition } from '../types/game';
import { formatTime } from '../core/clockWeather';
import { getStageLabel } from '../core/relationshipEngine';
import { audioEngine } from '../core/audioEngine';

type PhoneApp = 'home' | 'messages' | 'calls' | 'social' | 'calendar' | 'maps' | 'camera' | 'notes' | 'contacts' | 'notifications';

interface SmartphoneProps {
  state: GameState;
  scenario: ScenarioDefinition;
  onClose: () => void;
  onSendMessage: (npcId: string, text: string, option?: NonNullable<PhoneMessage['replyOptions']>[number]) => void;
  onCallNpc: (npcId: string) => void;
  onLikePost: (postId: string) => void;
  onCommentPost: (postId: string, text: string) => void;
  onCreatePost: (caption: string) => void;
  onAddCalendar: (title: string, day: number, hour: number) => void;
  onTeleport: (locationId: string) => void;
  onCapturePhoto: (caption: string) => void;
  onAddNote: (title: string, body: string) => void;
  onDeleteNote: (id: string) => void;
  onMarkAllRead: () => void;
}

export const Smartphone: React.FC<SmartphoneProps> = ({
  state,
  scenario,
  onClose,
  onSendMessage,
  onCallNpc,
  onLikePost,
  onCommentPost,
  onCreatePost,
  onAddCalendar,
  onTeleport,
  onCapturePhoto,
  onAddNote,
  onDeleteNote,
  onMarkAllRead,
}) => {
  const [app, setApp] = useState<PhoneApp>('home');
  const [activeThread, setActiveThread] = useState<string>(scenario.npcs[0]?.id ?? '');
  const [draftMsg, setDraftMsg] = useState('');
  const [postCaption, setPostCaption] = useState('');
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [photoCap, setPhotoCap] = useState('');
  const [calTitle, setCalTitle] = useState('');
  const [calDay, setCalDay] = useState(state.clock.day + 1);
  const [selectedContact, setSelectedContact] = useState<string>(scenario.npcs[0]?.id ?? '');

  const unreadMsgs = state.messages.filter((m) => m.sender === 'npc' && !m.read).length;
  const unreadNotifs = state.notifications.filter((n) => !n.read).length;

  const appGrid: Array<{ id: PhoneApp; label: string; color: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'messages', label: 'Messages', color: '#22c55e', icon: <MessageCircle size={20} />, badge: unreadMsgs },
    { id: 'calls', label: 'Calls', color: '#10b981', icon: <Phone size={20} /> },
    { id: 'social', label: 'Pulse', color: '#ec4899', icon: <Globe size={20} /> },
    { id: 'calendar', label: 'Calendar', color: '#ef4444', icon: <Calendar size={20} /> },
    { id: 'maps', label: 'Maps', color: '#38bdf8', icon: <MapPin size={20} /> },
    { id: 'camera', label: 'Camera', color: '#f59e0b', icon: <Camera size={20} /> },
    { id: 'notes', label: 'Notes', color: '#eab308', icon: <FileText size={20} /> },
    { id: 'contacts', label: 'Contacts', color: '#a78bfa', icon: <Users size={20} /> },
    { id: 'notifications', label: 'Alerts', color: '#fb923c', icon: <Bell size={20} />, badge: unreadNotifs },
  ];

  const threadMessages = state.messages.filter((m) => m.threadNpcId === activeThread);
  const lastUnreadWithOptions = [...threadMessages].reverse().find((m) => m.replyOptions && m.replyOptions.length > 0);

  return (
    <div className="phone-shell animate-in">
      {/* Status Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px 6px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', background: 'rgba(15,23,42,0.9)' }}>
        <span>{formatTime(state.clock.hour)}</span>
        <div style={{ width: 64, height: 14, borderRadius: 99, background: '#020617' }} />
        <button onClick={onClose} style={{ color: '#94a3b8' }} title="Close Phone"><X size={15} /></button>
      </div>

      {/* Header for sub-apps */}
      {app !== 'home' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '1px solid var(--border)', background: 'rgba(15,23,42,0.7)' }}>
          <button onClick={() => setApp('home')} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', color: '#38bdf8' }}>
            <ArrowLeft size={15} /> Home
          </button>
          <span style={{ fontWeight: 600, fontSize: '0.86rem', textTransform: 'capitalize' }}>
            {app === 'social' ? 'Pulse Social' : app}
          </span>
          <span style={{ width: 42 }} />
        </div>
      )}

      {/* App Content */}
      <div className="scroll-y" style={{ flex: 1, padding: 14 }}>
        {app === 'home' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
            <div style={{ textAlign: 'center', padding: '18px 0 10px' }}>
              <div style={{ fontSize: '2.2rem', fontWeight: 300, fontFamily: 'var(--font-mono)' }}>{formatTime(state.clock.hour).split(' ')[0]}</div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Day {state.clock.day} • {state.clock.weekday} • {state.clock.weather}</div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, padding: '10px 6px' }}>
              {appGrid.map((a) => (
                <button
                  key={a.id}
                  onClick={() => {
                    audioEngine.playTone(520, 0.06, 0.03);
                    if (a.id === 'notifications') onMarkAllRead();
                    setApp(a.id);
                  }}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, position: 'relative' }}
                >
                  <div style={{ width: 52, height: 52, borderRadius: 15, background: `${a.color}28`, border: `1px solid ${a.color}66`, color: a.color, display: 'grid', placeItems: 'center' }}>
                    {a.icon}
                  </div>
                  <span style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>{a.label}</span>
                  {a.badge ? (
                    <span style={{ position: 'absolute', top: -4, right: 12, background: '#ef4444', color: '#fff', fontSize: '0.6rem', fontWeight: 700, borderRadius: 99, padding: '1px 5px' }}>
                      {a.badge}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>

            <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 10, fontSize: '0.72rem', color: '#94a3b8', textAlign: 'center' }}>
              Online Rep: <strong style={{ color: '#f8fafc' }}>{state.socialReputation}/100</strong> • Photos: <strong style={{ color: '#f8fafc' }}>{state.photos.length}</strong>
            </div>
          </div>
        )}

        {app === 'messages' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
              {scenario.npcs.map((n) => (
                <button
                  key={n.id}
                  className={`btn-chip ${activeThread === n.id ? 'active' : ''}`}
                  onClick={() => setActiveThread(n.id)}
                >
                  {n.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 280 }}>
              {threadMessages.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: '#64748b', textAlign: 'center', marginTop: 30 }}>
                  Start texting {scenario.npcs.find((n) => n.id === activeThread)?.name}!
                </div>
              ) : (
                threadMessages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: m.sender === 'player' ? 'flex-end' : 'flex-start',
                      maxWidth: '84%',
                      background: m.sender === 'player' ? '#2563eb' : 'rgba(255,255,255,0.1)',
                      padding: '8px 12px',
                      borderRadius: 14,
                      fontSize: '0.8rem',
                      lineHeight: 1.45,
                    }}
                  >
                    {m.text}
                  </div>
                ))
              )}
            </div>

            {lastUnreadWithOptions?.replyOptions && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {lastUnreadWithOptions.replyOptions.map((opt, idx) => (
                  <button
                    key={idx}
                    className="btn-secondary"
                    style={{ fontSize: '0.74rem', padding: '7px 10px', textAlign: 'left', justifyContent: 'flex-start' }}
                    onClick={() => onSendMessage(activeThread, opt.label, opt)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 6 }}>
              <input
                value={draftMsg}
                onChange={(e) => setDraftMsg(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && draftMsg.trim()) {
                    onSendMessage(activeThread, draftMsg.trim());
                    setDraftMsg('');
                  }
                }}
                placeholder="Type a message..."
                style={{ flex: 1, fontSize: '0.8rem', padding: '8px 10px' }}
              />
              <button
                className="btn-primary"
                style={{ padding: '8px 12px' }}
                onClick={() => {
                  if (!draftMsg.trim()) return;
                  onSendMessage(activeThread, draftMsg.trim());
                  setDraftMsg('');
                }}
              >
                <Send size={14} />
              </button>
            </div>
          </div>
        )}

        {app === 'calls' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Call Someone</div>
            {scenario.npcs.map((n) => (
              <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card)', padding: '9px 11px', borderRadius: 12 }}>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{n.name}</div>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{getStageLabel(state.relationships[n.id].stage)}</div>
                </div>
                <button className="btn-primary" style={{ padding: '6px 10px', fontSize: '0.74rem' }} onClick={() => onCallNpc(n.id)}>
                  <Phone size={13} /> Call
                </button>
              </div>
            ))}
            <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', marginTop: 8 }}>Recent Call Log</div>
            {state.calls.length === 0 ? (
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>No calls yet.</div>
            ) : (
              state.calls.map((c) => (
                <div key={c.id} style={{ background: 'var(--bg-card)', padding: 9, borderRadius: 10, fontSize: '0.76rem' }}>
                  <strong>{scenario.npcs.find((n) => n.id === c.npcId)?.name ?? c.npcId}</strong> • Day {c.day}
                  <div style={{ color: '#94a3b8', marginTop: 2 }}>{c.summary}</div>
                </div>
              ))
            )}
          </div>
        )}

        {app === 'social' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={postCaption} onChange={(e) => setPostCaption(e.target.value)} placeholder="Share a moment on Pulse..." style={{ flex: 1, fontSize: '0.78rem', padding: '8px 10px' }} />
              <button
                className="btn-primary"
                style={{ padding: '8px 11px', fontSize: '0.74rem' }}
                onClick={() => {
                  if (!postCaption.trim()) return;
                  onCreatePost(postCaption.trim());
                  setPostCaption('');
                }}
              >
                Post
              </button>
            </div>
            {state.socialPosts.map((post) => (
              <div key={post.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' }}>
                <div style={{ height: 76, background: post.imageMood, padding: 10, display: 'flex', alignItems: 'flex-end', fontSize: '0.72rem', fontWeight: 600 }}>
                  {post.authorName} <span style={{ opacity: 0.7, marginLeft: 6 }}>{post.handle}</span>
                </div>
                <div style={{ padding: 10 }}>
                  <p style={{ fontSize: '0.78rem', lineHeight: 1.45, marginBottom: 8 }}>{post.caption}</p>
                  <button
                    onClick={() => onLikePost(post.id)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.74rem', color: post.likedByPlayer ? '#f472b6' : '#94a3b8' }}
                  >
                    <Heart size={13} fill={post.likedByPlayer ? '#f472b6' : 'none'} /> {post.likes}
                  </button>
                  {post.comments.map((cm) => (
                    <div key={cm.id} style={{ fontSize: '0.72rem', color: '#cbd5e1', marginTop: 6 }}>
                      <strong>{cm.author}:</strong> {cm.text}
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: 5, marginTop: 8 }}>
                    <input
                      value={commentText[post.id] ?? ''}
                      onChange={(e) => setCommentText({ ...commentText, [post.id]: e.target.value })}
                      placeholder="Comment..."
                      style={{ flex: 1, fontSize: '0.72rem', padding: '5px 8px' }}
                    />
                    <button
                      className="btn-chip"
                      onClick={() => {
                        const t = (commentText[post.id] ?? '').trim();
                        if (!t) return;
                        onCommentPost(post.id, t);
                        setCommentText({ ...commentText, [post.id]: '' });
                      }}
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {app === 'calendar' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={calTitle} onChange={(e) => setCalTitle(e.target.value)} placeholder="New reminder..." style={{ flex: 1, fontSize: '0.76rem', padding: '7px 9px' }} />
              <input type="number" min={state.clock.day} value={calDay} onChange={(e) => setCalDay(Number(e.target.value) || state.clock.day)} style={{ width: 58, fontSize: '0.76rem', padding: '7px 6px' }} />
              <button
                className="btn-primary"
                style={{ padding: '7px 10px' }}
                onClick={() => {
                  if (!calTitle.trim()) return;
                  onAddCalendar(calTitle.trim(), calDay, 12);
                  setCalTitle('');
                }}
              >
                <Plus size={14} />
              </button>
            </div>
            {[...state.calendar].sort((a, b) => a.day - b.day).map((ev) => (
              <div key={ev.id} style={{ background: 'var(--bg-card)', padding: '9px 11px', borderRadius: 12, borderLeft: '3px solid #f59e0b' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{ev.title}</div>
                <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Day {ev.day} • {formatTime(ev.hour)} • {ev.category}</div>
              </div>
            ))}
          </div>
        )}

        {app === 'maps' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>Tap any location to travel there instantly.</div>
            {scenario.locations.map((loc) => (
              <button
                key={loc.id}
                className="btn-secondary"
                onClick={() => onTeleport(loc.id)}
                style={{
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderColor: state.currentLocationId === loc.id ? '#38bdf8' : undefined,
                }}
              >
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{loc.name}</div>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{loc.description}</div>
                </div>
                <MapPin size={16} color={state.currentLocationId === loc.id ? '#38bdf8' : '#64748b'} />
              </button>
            ))}
          </div>
        )}

        {app === 'camera' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input value={photoCap} onChange={(e) => setPhotoCap(e.target.value)} placeholder="Photo caption..." style={{ fontSize: '0.8rem' }} />
            <button
              className="btn-primary"
              onClick={() => {
                audioEngine.playShutter();
                onCapturePhoto(photoCap.trim() || `View from Day ${state.clock.day}`);
                setPhotoCap('');
              }}
            >
              <Camera size={16} /> Snap 3D Photo
            </button>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {state.photos.map((p) => (
                <div key={p.id} style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)', background: '#0f172a' }}>
                  <img src={p.dataUrl} alt={p.caption} style={{ width: '100%', height: 82, objectFit: 'cover', display: 'block' }} />
                  <div style={{ padding: 6, fontSize: '0.68rem', color: '#cbd5e1' }}>Day {p.day}: {p.caption}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {app === 'notes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Note title..." style={{ fontSize: '0.8rem' }} />
            <textarea value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Write a reminder or reflection..." rows={3} style={{ fontSize: '0.78rem', resize: 'none' }} />
            <button
              className="btn-primary"
              style={{ padding: '8px 12px', fontSize: '0.78rem' }}
              onClick={() => {
                if (!noteBody.trim()) return;
                onAddNote(noteTitle, noteBody);
                setNoteTitle('');
                setNoteBody('');
              }}
            >
              Save Note
            </button>
            {state.notes.map((n) => (
              <div key={n.id} style={{ background: 'var(--bg-card)', padding: 10, borderRadius: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.8rem' }}>{n.title}</strong>
                  <button onClick={() => onDeleteNote(n.id)} style={{ color: '#64748b' }}><Trash2 size={13} /></button>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#cbd5e1', marginTop: 4 }}>{n.body}</div>
              </div>
            ))}
          </div>
        )}

        {app === 'contacts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {scenario.npcs.map((n) => (
                <button key={n.id} className={`btn-chip ${selectedContact === n.id ? 'active' : ''}`} onClick={() => setSelectedContact(n.id)}>
                  {n.name.split(' ')[0]}
                </button>
              ))}
            </div>
            {(() => {
              const npc = scenario.npcs.find((n) => n.id === selectedContact) ?? scenario.npcs[0];
              const rel = state.relationships[npc.id];
              const mems = state.memories.filter((m) => m.npcId === npc.id).slice(0, 5);
              return (
                <div style={{ background: 'var(--bg-card)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: '1rem', fontWeight: 700 }}>{npc.name}</div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{npc.role} • Birthday Day {npc.birthdayDay}</div>
                  </div>
                  <p style={{ fontSize: '0.76rem', color: '#cbd5e1', lineHeight: 1.45 }}>{npc.bio}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    <span className="badge" style={{ color: '#fde68a' }}>{getStageLabel(rel.stage)}</span>
                    <span className="badge">Affinity {Math.round(rel.affinity)}</span>
                    <span className="badge">Trust {Math.round(rel.trust)}</span>
                    <span className="badge">Romance {Math.round(rel.romance)}</span>
                    <span className="badge">Match {rel.compatibility}%</span>
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 4 }}>Shared Memories ({mems.length}):</div>
                  {mems.map((m) => (
                    <div key={m.id} style={{ fontSize: '0.72rem', color: '#e2e8f0', paddingLeft: 8, borderLeft: '2px solid #a78bfa' }}>
                      Day {m.day}: {m.summary}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {app === 'notifications' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {state.notifications.length === 0 ? (
              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>All caught up.</div>
            ) : (
              state.notifications.map((n) => (
                <div key={n.id} style={{ background: 'var(--bg-card)', padding: 10, borderRadius: 12, borderLeft: `3px solid ${n.category === 'butterfly' ? '#f59e0b' : n.category === 'romance' ? '#ec4899' : '#38bdf8'}` }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{n.title}</div>
                  <div style={{ fontSize: '0.72rem', color: '#cbd5e1', marginTop: 2 }}>{n.body}</div>
                  <div style={{ fontSize: '0.64rem', color: '#64748b', marginTop: 4 }}>Day {n.day} • {formatTime(n.hour)}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
