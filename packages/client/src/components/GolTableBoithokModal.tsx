import {
  BOITHOK_CONFIG,
  QUICK_CHAT_LINES,
  getZoneMeta,
  type QuickChatTone,
} from '@apa-ashche/shared';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Megaphone,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { BeanAvatarSvg } from './BeanAvatarSvg';

const QUICK_TONE_CLASSES: Record<QuickChatTone, string> = {
  amber: 'bg-amber-300 text-outline hover:brightness-105',
  blue: 'bg-sky-300 text-outline hover:brightness-105',
  emerald: 'bg-emerald-300 text-outline hover:brightness-105',
  rose: 'bg-rose-400 text-white hover:brightness-105',
};

export function GolTableBoithokModal() {
  const phase = useGameStore((s) => s.phase);
  const roster = useGameStore((s) => s.roster);
  const mySessionId = useGameStore((s) => s.mySessionId);
  const isDetained = useGameStore((s) => s.isDetained);
  const isKilled = useGameStore((s) => s.isKilled);
  const isGhostLocal = isDetained || isKilled;
  const meetingCallerId = useGameStore((s) => s.meetingCallerId);
  const meetingReason = useGameStore((s) => s.meetingReason);
  const meetingVictimName = useGameStore((s) => s.meetingVictimName);
  const meetingZoneId = useGameStore((s) => s.meetingZoneId);
  const meetingReporterName = useGameStore((s) => s.meetingReporterName);
  const votingOpenAt = useGameStore((s) => s.votingOpenAt);
  const phaseEndsAt = useGameStore((s) => s.phaseEndsAt);
  const boithokChat = useGameStore((s) => s.boithokChat);
  const stampedEvidence = useGameStore((s) => s.stampedEvidence);
  const myVoteTarget = useGameStore((s) => s.myVoteTarget);
  const myHasVoted = useGameStore((s) => s.myHasVoted);
  const isSoundMuted = useGameStore((s) => s.isSoundMuted);
  const castVote = useGameStore((s) => s.castVote);
  const sendBoithokChat = useGameStore((s) => s.sendBoithokChat);
  const toggleSoundMuted = useGameStore((s) => s.toggleSoundMuted);

  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [chatText, setChatText] = useState('');
  const [mobileTab, setMobileTab] = useState<'vote' | 'chat'>('vote');
  const [evidenceExpanded, setEvidenceExpanded] = useState(true);
  const [lastSeenChatCount, setLastSeenChatCount] = useState(0);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (phase !== 'boithok') {
      setSelectedTarget(null);
      setChatText('');
      setMobileTab('vote');
      setLastSeenChatCount(0);
      return;
    }
    const id = window.setInterval(() => setNowTs(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (mobileTab === 'chat') {
      setLastSeenChatCount(boithokChat.length);
    }
  }, [mobileTab, boithokChat.length]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [boithokChat.length]);

  useEffect(() => {
    if (phase !== 'boithok' || isGhostLocal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      const line = QUICK_CHAT_LINES.find((q) => q.key === e.key);
      if (line) {
        e.preventDefault();
        sendBoithokChat(line.text, true, line.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, isDetained, sendBoithokChat]);

  if (phase !== 'boithok') {
    return null;
  }

  const isDiscussion = nowTs < votingOpenAt;
  const discussionSec = Math.max(0, Math.ceil((votingOpenAt - nowTs) / 1000));
  const votingSec = Math.max(0, Math.ceil((phaseEndsAt - nowTs) / 1000));
  const meVoted = myVoteTarget !== null || myHasVoted;
  const canVote = !isDiscussion && !isGhostLocal && !meVoted;
  const unreadCount =
    mobileTab === 'chat' ? 0 : Math.max(0, boithokChat.length - lastSeenChatCount);

  const alivePlayers = roster.filter((p) => !p.isDetained && !p.isKilled);
  const votedCount = alivePlayers.filter((p) => p.hasVoted).length;

  const handleConfirmVote = (target: string) => {
    if (!canVote) return;
    setSelectedTarget(null);
    castVote(target);
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isGhostLocal) return;
    const trimmed = chatText.trim();
    if (!trimmed) return;
    sendBoithokChat(trimmed, false);
    setChatText('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gol-Table Boithok Voting Tablet"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/75 p-2 sm:p-4 backdrop-blur-[3px] select-none"
    >
      <div className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-y-auto rounded-3xl border-[4px] border-outline bg-[#cbd5e1] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:p-4">
        {/* Mobile Tab Switcher (< 768px) */}
        <div className="mb-2.5 flex gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setMobileTab('vote')}
            className={`min-h-[44px] flex-1 cursor-pointer rounded-xl border-[3px] border-outline font-display text-sm font-bold ${
              mobileTab === 'vote' ? 'bg-amber-300' : 'bg-white/80'
            }`}
          >
            Roster ({votedCount}/{alivePlayers.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileTab('chat');
              setLastSeenChatCount(boithokChat.length);
            }}
            className={`relative flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-[3px] border-outline font-display text-sm font-bold ${
              mobileTab === 'chat' ? 'bg-sky-300' : 'bg-white/80'
            }`}
          >
            <span>Chat &amp; Soundboard</span>
            {unreadCount > 0 && (
              <span className="inline-flex min-w-[22px] items-center justify-center rounded-full border-2 border-outline bg-panic px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Main 2-Column Split (68% Voting / 32% Docked Chat & Soundboard) */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
          {/* LEFT 68% — Voting Roster */}
          <div
            className={`min-h-0 flex-col md:flex md:w-[68%] ${
              mobileTab === 'vote' ? 'flex' : 'hidden'
            }`}
          >
            {/* Header */}
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[3px] border-outline bg-amber-50 px-4 py-2.5 shadow-[0_3px_0_0_#090d16]">
              <div>
                <h1 className="font-display text-xl font-bold leading-none sm:text-2xl">
                  {meetingReason === 'body' ? 'DEAD BODY REPORTED!' : 'WHO IS THE IMPOSTOR?'}
                </h1>
                <p className="font-bangla text-xs font-bold text-slate-700 sm:text-sm">
                  {meetingReason === 'body'
                    ? 'লাশ উদ্ধার! জরুরি গোল-টেবিল বৈঠক'
                    : 'জরুরি গোল-টেবিল বৈঠক'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className={`rounded-xl border-[3px] border-outline px-3 py-1.5 font-mono text-xs font-bold shadow-[0_2px_0_0_#090d16] sm:text-sm ${
                    isDiscussion
                      ? 'bg-amber-300 text-outline'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {isDiscussion
                    ? `Discussion: ${discussionSec}s`
                    : `Voting Ends In: ${votingSec}s`}
                </div>
                <button
                  type="button"
                  onClick={toggleSoundMuted}
                  aria-label={isSoundMuted ? 'Unmute soundboard' : 'Mute soundboard'}
                  className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-white text-outline shadow-[0_2px_0_0_#090d16]"
                >
                  {isSoundMuted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {meetingReason === 'body' && meetingVictimName && (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border-[3px] border-outline bg-panic px-3 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_0_#090d16]">
                <span className="font-bangla">
                  🚨 BODY FOUND: {meetingVictimName} at{' '}
                  {meetingZoneId
                    ? `${getZoneMeta(meetingZoneId).label.split(' & ')[0]} (${getZoneMeta(meetingZoneId).banglaLabel})`
                    : 'Ward 10'}
                </span>
                <span className="rounded-lg border-2 border-outline bg-yellow-300 px-2 py-0.5 font-mono text-[10px] text-outline">
                  REPORTED BY: {meetingReporterName || 'Unknown'}
                </span>
              </div>
            )}

            {/* IGP Mandate Warning Strip */}
            <div className="mb-2.5 flex items-center gap-2 rounded-xl border-[3px] border-outline bg-yellow-200 px-3 py-1.5 text-xs font-extrabold text-outline">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
              <span>
                IGP QUALITY ARREST MANDATE: Voting out an innocent Citizen adds{' '}
                <span className="text-red-700">
                  +{BOITHOK_CONFIG.QUALITY_ARREST_PANIC_PENALTY}% to Return
                  Panic!
                </span>
              </span>
            </div>

            {/* DB Inspector Verified Evidence Log */}
            {stampedEvidence.length > 0 && (
              <div className="mb-2.5 overflow-hidden rounded-xl border-[3px] border-blue-600 bg-blue-50 text-outline shadow-[0_2px_0_0_#090d16]">
                <button
                  type="button"
                  onClick={() => setEvidenceExpanded((v) => !v)}
                  className="flex min-h-[36px] w-full cursor-pointer items-center justify-between px-3 py-1.5 text-[11px] font-extrabold tracking-wide uppercase text-blue-900"
                >
                  <span>
                    📌 DB Inspector Verified Evidence ({stampedEvidence.length})
                  </span>
                  {evidenceExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
                {evidenceExpanded && (
                  <div className="space-y-1.5 border-t-2 border-blue-200 px-3 pt-1.5 pb-2">
                    {stampedEvidence.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-outline bg-white px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="mr-1.5 rounded border border-outline bg-blue-500 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                            {item.code}
                          </span>
                          <span className="font-bold text-outline">
                            {item.summary}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          {item.suspectPool.map((s, idx) => (
                            <span
                              key={`${item.id}-${s.name}-${idx}`}
                              className="inline-flex items-center gap-1 rounded-md border border-outline bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-outline"
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-outline"
                                style={{ backgroundColor: s.color }}
                              />
                              {s.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 2x6 Player Card Grid (scrollable up to 12 players) */}
            <div className="grid max-h-[54dvh] min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {roster.map((p) => {
                const isMe = p.sessionId === mySessionId;
                const isCaller = p.sessionId === meetingCallerId;
                const isSelected = selectedTarget === p.sessionId;
                const isOut = p.isDetained || p.isKilled;
                const clickable = canVote && !isOut;

                return (
                  <div
                    key={p.sessionId}
                    className={`relative flex min-h-[76px] items-center justify-between gap-2 rounded-2xl border-[3px] border-outline p-2.5 shadow-[0_3px_0_0_#090d16] transition-colors ${
                      isOut
                        ? 'bg-slate-300/80 opacity-65'
                        : isSelected
                          ? 'bg-yellow-100'
                          : 'bg-[#f8fafc]'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!clickable}
                      onClick={() =>
                        setSelectedTarget(isSelected ? null : p.sessionId)
                      }
                      className={`flex min-w-0 flex-1 items-center gap-2.5 text-left ${
                        clickable ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <BeanAvatarSvg
                        color={p.color}
                        hat={p.hat}
                        size={48}
                        dimmed={isOut}
                        className="shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate font-display text-sm font-bold text-outline">
                            {p.name}
                          </span>
                          {isMe && (
                            <span className="rounded border-2 border-outline bg-sky-300 px-1 text-[9px] font-extrabold uppercase">
                              YOU
                            </span>
                          )}
                          {isCaller && (
                            <span
                              title="Called Boithok"
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-outline bg-panic text-white"
                            >
                              <Megaphone className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md border-2 border-outline bg-chada/60 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                            ৳{Math.round(p.walletTk)}
                          </span>
                          {p.isKilled ? (
                            <span className="rounded-md border-2 border-outline bg-red-800 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                              KILLED
                            </span>
                          ) : p.isDetained ? (
                            <span className="rounded-md border-2 border-outline bg-panic px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                              DETAINED (OSD)
                            </span>
                          ) : null}
                          {p.isDisconnected && (
                            <span className="rounded-md border-2 border-outline bg-amber-300 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-outline">
                              RECONNECTING
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* Confirm / Cancel inline controls */}
                    {isSelected && canVote ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConfirmVote(p.sessionId)}
                          aria-label={`Confirm vote for ${p.name}`}
                          className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-civic text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
                        >
                          <Check className="h-5 w-5 stroke-[3]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedTarget(null)}
                          aria-label="Cancel vote"
                          className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-panic text-white shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
                        >
                          <X className="h-5 w-5 stroke-[3]" />
                        </button>
                      </div>
                    ) : (
                      p.hasVoted && (
                        <span className="shrink-0 -rotate-12 rounded-lg border-[3px] border-red-700 bg-red-100 px-2 py-0.5 font-mono text-[11px] font-extrabold tracking-tight text-red-700 shadow-sm">
                          I VOTED
                        </span>
                      )
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Skip Bar */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[3px] border-outline bg-amber-50 px-3 py-2 shadow-[0_3px_0_0_#090d16]">
              <div className="flex items-center gap-2">
                {selectedTarget === 'skip' && canVote ? (
                  <>
                    <span className="font-display text-sm font-bold">
                      Skip vote?
                    </span>
                    <button
                      type="button"
                      onClick={() => handleConfirmVote('skip')}
                      aria-label="Confirm skip vote"
                      className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-civic text-outline shadow-[0_3px_0_0_#090d16]"
                    >
                      <Check className="h-5 w-5 stroke-[3]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTarget(null)}
                      aria-label="Cancel skip vote"
                      className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-panic text-white shadow-[0_3px_0_0_#090d16]"
                    >
                      <X className="h-5 w-5 stroke-[3]" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={!canVote}
                    onClick={() => setSelectedTarget('skip')}
                    className={`min-h-[44px] rounded-xl border-[3px] border-outline px-4 py-1.5 font-display text-sm font-bold shadow-[0_3px_0_0_#090d16] ${
                      canVote
                        ? 'cursor-pointer bg-slate-200 text-outline hover:bg-slate-300 active:translate-y-[1px]'
                        : 'cursor-not-allowed bg-slate-300/70 text-slate-600 opacity-70'
                    }`}
                  >
                    SKIP VOTE
                  </button>
                )}
                {meVoted && (
                  <span className="font-mono text-xs font-bold text-emerald-700">
                    Vote locked ✓
                  </span>
                )}
              </div>

              <span className="font-mono text-xs font-bold text-slate-700">
                Voted: {votedCount} / {alivePlayers.length}
              </span>
            </div>
          </div>

          {/* RIGHT 32% — Docked Dhaka Slang Soundboard & Chat */}
          <aside
            className={`min-h-0 flex-col rounded-2xl border-[3px] border-outline bg-amber-50 p-2.5 shadow-[0_3px_0_0_#090d16] md:flex md:w-[32%] ${
              mobileTab === 'chat' ? 'flex flex-1' : 'hidden'
            }`}
          >
            <div className="mb-2 text-xs font-extrabold tracking-wide uppercase text-outline">
              Dhaka Slang Soundboard &amp; Chat
            </div>

            {/* Quick-Chat Buttons (1–4) */}
            <div className="mb-2.5 grid grid-cols-1 gap-1.5">
              {QUICK_CHAT_LINES.map((line) => (
                <button
                  key={line.key}
                  type="button"
                  disabled={isGhostLocal}
                  onClick={() => sendBoithokChat(line.text, true, line.key)}
                  className={`flex min-h-[38px] items-center gap-2 rounded-xl border-2 border-outline px-2.5 py-1 text-left text-xs font-bold shadow-[0_2px_0_0_#090d16] transition-transform active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-50 ${QUICK_TONE_CLASSES[line.tone]}`}
                >
                  <span className="rounded border border-outline bg-white px-1 font-mono text-[10px] font-bold text-outline">
                    {line.key}
                  </span>
                  <span className="font-bangla truncate">{line.text}</span>
                </button>
              ))}
            </div>

            {/* Auto-scrolling chat feed */}
            <div className="mb-2 min-h-[140px] flex-1 space-y-1.5 overflow-y-auto rounded-xl border-2 border-outline bg-white p-2">
              {boithokChat.length === 0 ? (
                <p className="py-4 text-center text-xs font-bold text-slate-400">
                  Start the debate! Press 1–4 for Bangla slang.
                </p>
              ) : (
                boithokChat.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg border border-outline/20 px-2 py-1 text-xs ${
                      msg.isQuickChat ? 'bg-amber-50' : 'bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-outline"
                        style={{ backgroundColor: msg.senderColor }}
                      />
                      <span className="font-display font-bold text-outline">
                        {msg.senderName}
                      </span>
                    </div>
                    <p className="font-bangla mt-0.5 font-semibold text-slate-800 break-words">
                      {msg.text}
                    </p>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input */}
            {isGhostLocal ? (
              <div className="rounded-xl border-2 border-outline bg-cyan-100 px-3 py-2 text-center text-[11px] font-bold text-cyan-950">
                OSD Ghosts cannot chat with alive players.
              </div>
            ) : (
              <form onSubmit={handleChatSubmit} className="flex gap-1.5">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) =>
                    setChatText(
                      e.target.value.slice(0, BOITHOK_CONFIG.CHAT_MAX_LENGTH),
                    )
                  }
                  placeholder="Type your accusation..."
                  maxLength={BOITHOK_CONFIG.CHAT_MAX_LENGTH}
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border-[3px] border-outline bg-white px-3 text-xs font-bold text-outline focus:bg-yellow-50 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send chat message"
                  className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-civic text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
