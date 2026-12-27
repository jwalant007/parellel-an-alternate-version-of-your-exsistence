import React, { useEffect, useRef, useState } from 'react';
import {
  AIConfig,
  CharacterAppearance,
  DialogueChoice,
  EventChoice,
  GameState,
  InteractableTarget,
  SaveSlotMeta,
  ScenarioDefinition,
  UnexpectedEvent,
} from './types/game';
import { getScenarioById } from './data/scenarios';
import {
  addCalendarEntry,
  addNoteEntry,
  addPhotoEntry,
  addSocialPost,
  advanceTimeAndSimulate,
  applyDialogueChoice,
  applyEventChoice,
  createInitialGameState,
  DEFAULT_AI_CONFIG,
  equipOrBuyClothing,
  performRomanceAction,
  performRoutineAction,
  resolveEnding,
  sendPlayerMessage,
} from './core/gameStore';
import { findActiveStoryBeat, generateHybridReply } from './core/dialogueEngine';
import { addMemory, createMemory } from './core/memoryEngine';
import { getStageLabel, updateRelationship } from './core/relationshipEngine';
import { rollUnexpectedEvent } from './core/eventEngine';
import {
  autosaveGame,
  exportSaveJson,
  importSaveJson,
  listSaveSlots,
  loadGameFromSlot,
  saveGameToSlot,
} from './core/saveSystem';
import { audioEngine } from './core/audioEngine';
import { WorldEngine } from './world/WorldEngine';
import {
  buildOptionsFromPreset,
  GraphicsOptions,
  GraphicsPresetId,
  loadSavedGraphicsOptions,
  saveGraphicsOptions,
  saveGraphicsPreset,
} from './world/GraphicsSettings';
import { MainMenu } from './ui/MainMenu';
import { CharacterCreator } from './ui/CharacterCreator';
import { CustomLifeCreator } from './ui/CustomLifeCreator';
import { Hud } from './ui/Hud';
import { DialogueOverlay } from './ui/DialogueOverlay';
import { RomanceSceneModal } from './ui/RomanceSceneModal';
import { EventModal } from './ui/EventModal';
import { Smartphone } from './ui/Smartphone';
import { WardrobeModal } from './ui/WardrobeModal';
import { PauseMenu } from './ui/PauseMenu';
import { LifeSummaryModal } from './ui/LifeSummaryModal';

type ScreenMode = 'menu' | 'custom_life' | 'character' | 'playing';

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [selectedScenario, setSelectedScenario] = useState<ScenarioDefinition | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [saveSlots, setSaveSlots] = useState<SaveSlotMeta[]>(() => listSaveSlots());
  const [muted, setMuted] = useState(false);

  // In-game interactive states
  const [hoverTarget, setHoverTarget] = useState<InteractableTarget | null>(null);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [pendingEvent, setPendingEvent] = useState<UnexpectedEvent | null>(null);
  const [romanceScene, setRomanceScene] = useState<{ title: string; text: string; npcName: string; stageLabel: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [graphicsOptions, setGraphicsOptions] = useState<GraphicsOptions>(() => loadSavedGraphicsOptions());
  const graphicsPreset = graphicsOptions.preset;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<WorldEngine | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const scenarioRef = useRef<ScenarioDefinition | null>(null);

  stateRef.current = gameState;
  scenarioRef.current = selectedScenario;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const anyModalOpen = Boolean(activeNpcId || pauseOpen || wardrobeOpen || summaryOpen || pendingEvent || romanceScene);

  // Initialize / teardown Three.js WorldEngine when entering playing screen
  useEffect(() => {
    if (screen !== 'playing' || !mountRef.current || !selectedScenario || !gameState) return;
    if (worldRef.current) return;

    const engine = new WorldEngine(mountRef.current, selectedScenario, gameState, {
      onHoverTarget: (t) => setHoverTarget(t),
      onLocationChange: (locId) => {
        setGameState((prev) => (prev ? { ...prev, currentLocationId: locId } : prev));
      },
      onInteract: (target) => {
        const curState = stateRef.current;
        const curScen = scenarioRef.current;
        if (!curState || !curScen) return;
        handleWorldInteract(target, curState, curScen);
      },
      onPhysicsToast: (msg) => showToast(msg),
    });
    worldRef.current = engine;

    return () => {
      engine.dispose();
      worldRef.current = null;
    };
  }, [screen, selectedScenario]);

  // Keep Three.js synchronized with latest React state
  useEffect(() => {
    if (worldRef.current && gameState) {
      worldRef.current.updateState(gameState, anyModalOpen, phoneOpen);
    }
  }, [gameState, anyModalOpen, phoneOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    if (screen !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (k === 'p') {
        audioEngine.unlock();
        setPhoneOpen((o) => !o);
      } else if (k === 'escape') {
        if (activeNpcId) setActiveNpcId(null);
        else if (wardrobeOpen) setWardrobeOpen(false);
        else if (phoneOpen) setPhoneOpen(false);
        else if (summaryOpen) setSummaryOpen(false);
        else setPauseOpen((o) => !o);
      } else if (k === 'c' && !anyModalOpen) {
        setGameState((prev) => (prev ? { ...prev, isSitting: !prev.isSitting } : prev));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, activeNpcId, wardrobeOpen, phoneOpen, summaryOpen, anyModalOpen]);

  // Gentle live clock tick while exploring
  useEffect(() => {
    if (screen !== 'playing' || anyModalOpen || !selectedScenario) return;
    const id = setInterval(() => {
      setGameState((prev) => {
        if (!prev) return prev;
        const { state: next, pendingEvent: ev } = advanceTimeAndSimulate(prev, selectedScenario, 0.04);
        if (ev) setPendingEvent(ev);
        return next;
      });
    }, 3500);
    return () => clearInterval(id);
  }, [screen, anyModalOpen, selectedScenario]);

  const handleWorldInteract = (target: InteractableTarget, cur: GameState, scen: ScenarioDefinition) => {
    if (target.kind === 'npc' && target.npcId) {
      setActiveNpcId(target.npcId);
      setPhoneOpen(false);
      return;
    }
    if (target.kind === 'wardrobe' || target.kind === 'shop') {
      setWardrobeOpen(true);
      return;
    }
    if (target.kind === 'seat') {
      setGameState((p) => (p ? { ...p, isSitting: !p.isSitting } : p));
      showToast(cur.isSitting ? 'Stood back up.' : 'Sitting quietly on the bench.');
      return;
    }
    if (target.kind === 'car') {
      setGameState((p) => (p ? { ...p, isDriving: !p.isDriving } : p));
      showToast(cur.isDriving ? 'Exited the car.' : 'Driving mode — explore faster with WASD!');
      return;
    }

    const actionMap: Record<string, Parameters<typeof performRoutineAction>[2]> = {
      bed: 'sleep',
      shower: 'shower',
      sink: 'brush_teeth',
      fridge: 'eat_breakfast',
      desk: 'attend_core',
      computer: 'use_computer',
      cafe: 'cafe_drink',
      ball: 'exercise',
    };
    const act = actionMap[target.kind];
    if (!act) return;
    const res = performRoutineAction(cur, scen, act);
    setGameState(res.state);
    showToast(res.feedback);
    if (act === 'sleep') {
      autosaveGame(res.state, scen.title);
      setSaveSlots(listSaveSlots());
      audioEngine.playButterflyChime();
    }
    if (res.pendingEvent) setPendingEvent(res.pendingEvent);
  };

  const startScenario = (scen: ScenarioDefinition, appearance: CharacterAppearance) => {
    audioEngine.unlock();
    const initial = createInitialGameState(scen, appearance, gameState?.aiConfig ?? DEFAULT_AI_CONFIG);
    setSelectedScenario(scen);
    setGameState(initial);
    autosaveGame(initial, scen.title);
    setSaveSlots(listSaveSlots());
    setScreen('playing');
    setPhoneOpen(false);
    setPauseOpen(false);
    showToast(`Day 1 in ${scen.location} — Explore with WASD, Drag to look, E to interact.`);
  };

  const handleLoadSlot = (slotId: string) => {
    const env = loadGameFromSlot(slotId);
    if (!env) {
      showToast('Could not load save slot.');
      return;
    }
    const scen = env.state.customScenario ?? getScenarioById(env.scenarioId);
    setSelectedScenario(scen);
    setGameState(env.state);
    setPauseOpen(false);
    setScreen('playing');
    showToast(`Loaded ${env.scenarioTitle} — Day ${env.day}.`);
  };

  const handleToggleMute = () => {
    audioEngine.unlock();
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
  };

  if (screen === 'menu') {
    return (
      <MainMenu
        saveSlots={saveSlots}
        muted={muted}
        onToggleMute={handleToggleMute}
        onSelectScenario={(s) => {
          setSelectedScenario(s);
          setScreen('character');
        }}
        onOpenCustomCreator={() => setScreen('custom_life')}
        onLoadSlot={handleLoadSlot}
      />
    );
  }

  if (screen === 'custom_life') {
    return (
      <CustomLifeCreator
        onBack={() => setScreen('menu')}
        onCreate={(customScenario) => {
          setSelectedScenario(customScenario);
          setScreen('character');
        }}
      />
    );
  }

  if (screen === 'character' && selectedScenario) {
    return (
      <CharacterCreator
        scenario={selectedScenario}
        onBack={() => setScreen('menu')}
        onConfirm={(appearance) => startScenario(selectedScenario, appearance)}
      />
    );
  }

  if (!gameState || !selectedScenario) return null;

  const activeNpc = activeNpcId ? selectedScenario.npcs.find((n) => n.id === activeNpcId) ?? null : null;
  const activeBeat = activeNpc ? findActiveStoryBeat(gameState, selectedScenario, activeNpc.id) : null;

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: '#070b14' }}>
      {/* Live 3D First-Person Viewport */}
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Minimal Immersive HUD */}
      <Hud
        state={gameState}
        scenario={selectedScenario}
        hoverTarget={anyModalOpen ? null : hoverTarget}
        toast={toast}
        onTogglePhone={() => {
          audioEngine.unlock();
          setPhoneOpen((o) => !o);
        }}
        onOpenPause={() => setPauseOpen(true)}
        onOpenWardrobe={() => setWardrobeOpen(true)}
        onAdvanceHour={() => {
          const { state: next, pendingEvent: ev } = advanceTimeAndSimulate(gameState, selectedScenario, 1.0);
          setGameState(next);
          if (ev) setPendingEvent(ev);
          if (next.butterflyLog.length > gameState.butterflyLog.length) {
            audioEngine.playButterflyChime();
            showToast('A Butterfly Effect ripple just triggered!');
          }
        }}
        onToggleSit={() => setGameState({ ...gameState, isSitting: !gameState.isSitting })}
        onInteractClick={() => {
          if (hoverTarget) handleWorldInteract(hoverTarget, gameState, selectedScenario);
        }}
        onVirtualMove={(fwd, strafe) => {
          worldRef.current?.setVirtualMove(fwd, strafe);
        }}
      />

      {/* Interactive Smartphone OS (9 Apps) */}
      {phoneOpen && (
        <Smartphone
          state={gameState}
          scenario={selectedScenario}
          onClose={() => setPhoneOpen(false)}
          onSendMessage={(npcId, text, opt) => {
            const next = sendPlayerMessage(gameState, selectedScenario, npcId, text, opt);
            setGameState({
              ...next,
              messages: next.messages.map((m) => (m.threadNpcId === npcId ? { ...m, read: true } : m)),
            });
            audioEngine.playNotification();
          }}
          onCallNpc={(npcId) => {
            const npc = selectedScenario.npcs.find((n) => n.id === npcId);
            if (!npc) return;
            const summary = `Warm check-in call with ${npc.name} about today’s plans.`;
            setGameState({
              ...gameState,
              calls: [{ id: `call_${Date.now()}`, npcId, direction: 'outgoing', day: gameState.clock.day, hour: gameState.clock.hour, summary }, ...gameState.calls],
              relationships: {
                ...gameState.relationships,
                [npcId]: updateRelationship(gameState.relationships[npcId], { affinity: 4, trust: 3 }, gameState.clock.day, npc.romanceable),
              },
              memories: addMemory(gameState.memories, createMemory(npcId, 'conversation', summary, gameState.clock.day, gameState.clock.hour, 5, 3)),
            });
            showToast(`Called ${npc.name} (+4 affinity, +3 trust).`);
          }}
          onLikePost={(postId) => {
            setGameState({
              ...gameState,
              socialPosts: gameState.socialPosts.map((p) =>
                p.id === postId ? { ...p, likedByPlayer: !p.likedByPlayer, likes: p.likedByPlayer ? p.likes - 1 : p.likes + 1 } : p,
              ),
            });
          }}
          onCommentPost={(postId, text) => {
            setGameState({
              ...gameState,
              socialReputation: Math.min(100, gameState.socialReputation + 1),
              socialPosts: gameState.socialPosts.map((p) =>
                p.id === postId ? { ...p, comments: [...p.comments, { id: `cm_${Date.now()}`, author: gameState.player.name, text }] } : p,
              ),
            });
          }}
          onCreatePost={(caption) => {
            setGameState(addSocialPost(gameState, caption, `linear-gradient(135deg, ${selectedScenario.accentColor} 0%, #0f172a 100%)`));
            showToast('Posted to Pulse! Online reputation +3.');
          }}
          onAddCalendar={(title, day, hour) => {
            setGameState(addCalendarEntry(gameState, { title, day, hour, category: 'social' }));
            showToast('Added reminder to Calendar.');
          }}
          onTeleport={(locId) => {
            worldRef.current?.teleportToLocation(locId);
            setPhoneOpen(false);
            const name = selectedScenario.locations.find((l) => l.id === locId)?.name ?? locId;
            showToast(`Arrived at ${name}.`);
          }}
          onCapturePhoto={(caption) => {
            const url = worldRef.current?.capturePhoto() ?? '';
            const locName = selectedScenario.locations.find((l) => l.id === gameState.currentLocationId)?.name ?? selectedScenario.location;
            setGameState(addPhotoEntry(gameState, locName, caption, url));
            showToast('Photo saved to gallery!');
          }}
          onAddNote={(title, body) => setGameState(addNoteEntry(gameState, title, body))}
          onDeleteNote={(id) => setGameState({ ...gameState, notes: gameState.notes.filter((n) => n.id !== id) })}
          onMarkAllRead={() =>
            setGameState({
              ...gameState,
              notifications: gameState.notifications.map((n) => ({ ...n, read: true })),
            })
          }
        />
      )}

      {/* Dialogue Overlay (Authored Story Beats + Hybrid AI + Romance Actions) */}
      {activeNpc && (
        <DialogueOverlay
          npc={activeNpc}
          state={gameState}
          scenario={selectedScenario}
          activeBeat={activeBeat}
          onClose={() => setActiveNpcId(null)}
          onChooseBeat={(beatId, choice: DialogueChoice) => {
            const next = applyDialogueChoice(gameState, selectedScenario, beatId, activeNpc.id, choice);
            setGameState(next);
            if (choice.butterflyTag) {
              audioEngine.playButterflyChime();
              showToast(choice.butterflyTag);
            }
          }}
          onAiReply={(_msg, res) => {
            const updatedRel = updateRelationship(
              gameState.relationships[activeNpc.id],
              { affinity: res.affinityDelta, trust: res.trustDelta, romance: res.romanceDelta },
              gameState.clock.day,
              activeNpc.romanceable,
            );
            const updatedMems = res.memorySummary
              ? addMemory(gameState.memories, createMemory(activeNpc.id, res.romanceDelta > 0 ? 'romance' : 'conversation', res.memorySummary, gameState.clock.day, gameState.clock.hour, 6, res.affinityDelta >= 0 ? 4 : -4))
              : gameState.memories;
            setGameState({
              ...gameState,
              relationships: { ...gameState.relationships, [activeNpc.id]: updatedRel },
              memories: updatedMems,
              npcStates: { ...gameState.npcStates, [activeNpc.id]: { ...gameState.npcStates[activeNpc.id], mood: res.moodAfter, lastSpokenLine: res.reply } },
              routineToday: { ...gameState.routineToday, socialized: true },
            });
          }}
          onRomanceAction={(kind) => {
            const { state: next, sceneTitle, sceneText } = performRomanceAction(gameState, selectedScenario, activeNpc.id, kind);
            setGameState(next);
            setActiveNpcId(null);
            audioEngine.playRomanceChime();
            setRomanceScene({
              title: sceneTitle,
              text: sceneText,
              npcName: activeNpc.name,
              stageLabel: getStageLabel(next.relationships[activeNpc.id].stage),
            });
          }}
        />
      )}

      {/* Cinematic PG-13 Romance Scene Overlay */}
      {romanceScene && (
        <RomanceSceneModal
          title={romanceScene.title}
          text={romanceScene.text}
          npcName={romanceScene.npcName}
          stageLabel={romanceScene.stageLabel}
          onClose={() => setRomanceScene(null)}
        />
      )}

      {/* Dynamic Unexpected Event Modal */}
      {pendingEvent && (
        <EventModal
          event={pendingEvent}
          onChoose={(choice: EventChoice) => {
            const next = applyEventChoice(gameState, selectedScenario, pendingEvent.id, choice);
            setGameState(next);
            setPendingEvent(null);
            showToast('Choice recorded — your story continues.');
          }}
        />
      )}

      {/* Wardrobe & Boutique Modal */}
      {wardrobeOpen && (
        <WardrobeModal
          state={gameState}
          onEquipOrBuy={(id) => {
            const res = equipOrBuyClothing(gameState, id);
            setGameState(res.state);
            showToast(res.message);
          }}
          onClose={() => setWardrobeOpen(false)}
        />
      )}

      {/* Pause / Life Hub / Save-Load / AI Config */}
      {pauseOpen && (
        <PauseMenu
          state={gameState}
          scenario={selectedScenario}
          saveSlots={saveSlots}
          onClose={() => setPauseOpen(false)}
          onSaveSlot={(slotId) => {
            saveGameToSlot(gameState, slotId, selectedScenario.title);
            setSaveSlots(listSaveSlots());
            showToast(`Saved to ${slotId}.`);
          }}
          onLoadSlot={handleLoadSlot}
          onExportJson={() => {
            const json = exportSaveJson(gameState, selectedScenario.title);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `lifeverse-${selectedScenario.id}-day${gameState.clock.day}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          onImportJson={(raw) => {
            const env = importSaveJson(raw);
            if (!env) {
              showToast('Invalid save file.');
              return;
            }
            const scen = env.state.customScenario ?? getScenarioById(env.scenarioId);
            setSelectedScenario(scen);
            setGameState(env.state);
            setPauseOpen(false);
            showToast(`Imported save — Day ${env.day}.`);
          }}
          onUpdateAiConfig={(cfg: AIConfig) => {
            setGameState({ ...gameState, aiConfig: cfg });
            showToast(`AI mode updated (${cfg.enabled ? cfg.provider : 'offline fallback'}).`);
          }}
          onOpenSummary={() => {
            setPauseOpen(false);
            setSummaryOpen(true);
          }}
          onTriggerTestEvent={() => {
            const ev = rollUnexpectedEvent(gameState, selectedScenario, true);
            if (ev) {
              setPauseOpen(false);
              setPendingEvent(ev);
            } else {
              showToast('All current events in this scenario have been experienced!');
            }
          }}
          onReturnMenu={() => {
            autosaveGame(gameState, selectedScenario.title);
            setSaveSlots(listSaveSlots());
            setPauseOpen(false);
            setScreen('menu');
          }}
          graphicsPreset={graphicsPreset}
          graphicsOptions={graphicsOptions}
          onChangeGraphicsPreset={(id) => {
            const next = buildOptionsFromPreset(id);
            setGraphicsOptions(next);
            saveGraphicsPreset(id);
            saveGraphicsOptions(next);
            worldRef.current?.applyGraphicsOptions(next);
            showToast(`Graphics preset set to ${id.toUpperCase()}.`);
          }}
          onChangeGraphicsOptions={(opts) => {
            setGraphicsOptions(opts);
            saveGraphicsOptions(opts);
            worldRef.current?.applyGraphicsOptions(opts);
          }}
          onChangeWeather={(w) => {
            setGameState({ ...gameState, clock: { ...gameState.clock, weather: w } });
            audioEngine.setWeatherAmbience(w);
            showToast(`Weather switched to ${w}.`);
          }}
          onTeleportPhysicsSandbox={() => {
            setPauseOpen(false);
            worldRef.current?.teleportToPhysicsSandbox();
          }}
        />
      )}

      {/* Multiple Ending Summary & Hidden Butterfly Reveal */}
      {summaryOpen && (
        <LifeSummaryModal
          state={gameState}
          ending={resolveEnding(gameState, selectedScenario)}
          onContinuePlaying={() => setSummaryOpen(false)}
          onReturnMenu={() => {
            autosaveGame(gameState, selectedScenario.title);
            setSaveSlots(listSaveSlots());
            setSummaryOpen(false);
            setScreen('menu');
          }}
        />
      )}
    </div>
  );
}
