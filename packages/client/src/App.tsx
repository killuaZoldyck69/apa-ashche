import { useEffect, useState } from 'react';
import { CantonmentRadarModal } from './components/CantonmentRadarModal';
import { EjectionCutsceneOverlay } from './components/EjectionCutsceneOverlay';
import { GolTableBoithokModal } from './components/GolTableBoithokModal';
import { IncomingBribeToast } from './components/IncomingBribeToast';
import { KillCutsceneOverlay } from './components/KillCutsceneOverlay';
import { LobbyEntry } from './components/LobbyEntry';
import { MatchEndOverlay } from './components/MatchEndOverlay';
import { PhaserGame } from './components/PhaserGame';
import { ReconnectBanner } from './components/ReconnectBanner';
import { RoleRevealOverlay } from './components/RoleRevealOverlay';
import { RotateDeviceOverlay } from './components/RotateDeviceOverlay';
import { TaskModalHost } from './components/tasks/TaskModalHost';
import { ThanaCctvModal } from './components/ThanaCctvModal';
import { VirtualJoystick } from './components/VirtualJoystick';
import { WardHud } from './components/WardHud';
import { WardMapModal } from './components/WardMapModal';
import { useGameStore } from './store/useGameStore';

function DevAnimPreviewBar() {
  const [previewRole, setPreviewRole] = useState(false);
  const setDevRole = useGameStore((s) => s.setDevRoleRevealPreview);
  const setDevKill = useGameStore((s) => s.setDevKillCutscenePreview);

  const openRole = (faction: 'coalition' | 'underground' | 'syndicate') => {
    const sample =
      faction === 'coalition'
        ? {
            myRole: 'db_inspector' as const,
            myFaction: 'coalition' as const,
            impostorCount: 2,
            durationMs: 5500,
            lineup: [
              { sessionId: 'a', name: 'Rahim', color: '#3b82f6', hatId: 'police_cap' },
              { sessionId: 'b', name: 'Karim', color: '#22c55e', hatId: 'none' },
              { sessionId: 'c', name: 'Nadia', color: '#ec4899', hatId: 'press_badge' },
              { sessionId: 'd', name: 'Tanvir', color: '#f97316', hatId: 'student_headband' },
              { sessionId: 'e', name: 'Salma', color: '#a855f7', hatId: 'none' },
            ],
          }
        : faction === 'underground'
          ? {
              myRole: 'sheikh_hasina' as const,
              myFaction: 'underground' as const,
              impostorCount: 3,
              durationMs: 5500,
              lineup: [
                { sessionId: 'a', name: 'Apa', color: '#ef4444', hatId: 'neta_shades', role: 'sheikh_hasina' as const },
                { sessionId: 'b', name: 'BCL Bro', color: '#f97316', hatId: 'none', role: 'chhatra_league' as const },
                { sessionId: 'c', name: 'Envoy', color: '#eab308', hatId: 'panjabi_cap', role: 'pm_modi' as const },
              ],
            }
          : {
              myRole: 'muscle' as const,
              myFaction: 'syndicate' as const,
              impostorCount: 2,
              durationMs: 5500,
              lineup: [{ sessionId: 'a', name: 'Mastan', color: '#eab308', hatId: 'neta_shades' }],
            };
    setDevRole(sample);
    setPreviewRole(true);
  };

  return (
    <>
      {previewRole && (
        <RoleRevealOverlay
          previewMode
          onPreviewDone={() => {
            setPreviewRole(false);
            setDevRole(null);
          }}
        />
      )}
      <div className="pointer-events-auto fixed bottom-3 left-3 z-[60] flex flex-wrap gap-1 rounded-xl border-2 border-outline bg-slate-900/90 p-1.5 font-mono text-[10px] font-bold text-white shadow-lg">
        <button type="button" onClick={() => openRole('coalition')} className="cursor-pointer rounded bg-sky-600 px-2 py-1">RR:Coal</button>
        <button type="button" onClick={() => openRole('underground')} className="cursor-pointer rounded bg-red-600 px-2 py-1">RR:Imp</button>
        <button type="button" onClick={() => openRole('syndicate')} className="cursor-pointer rounded bg-amber-500 px-2 py-1 text-outline">RR:Syn</button>
        <button type="button" onClick={() => setDevKill({ killerName: 'Apa', killerColor: '#ef4444', killerRole: 'sheikh_hasina', victimName: 'You', victimColor: '#3b82f6', zoneId: 'shahbagh' })} className="cursor-pointer rounded bg-rose-700 px-2 py-1">K:Apa</button>
        <button type="button" onClick={() => setDevKill({ killerName: 'BCL', killerColor: '#f97316', killerRole: 'chhatra_league', victimName: 'You', victimColor: '#22c55e', zoneId: 'bus_stand' })} className="cursor-pointer rounded bg-orange-600 px-2 py-1">K:BCL</button>
        <button type="button" onClick={() => setDevKill({ killerName: 'Modi', killerColor: '#e11d48', killerRole: 'pm_modi', victimName: 'You', victimColor: '#a855f7', zoneId: 'hsia_airport' })} className="cursor-pointer rounded bg-pink-700 px-2 py-1">K:Modi</button>
      </div>
    </>
  );
}

export default function App() {
  const status = useGameStore((s) => s.status);
  const showAnimPreview =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    window.location.search.includes('debug=anim');

  useEffect(() => {
    void useGameStore.getState().tryAutoReconnect();
  }, []);

  return (
    <>
      {status === 'connected' ? (
        <div className="relative h-dvh w-screen overflow-hidden bg-outline">
          <PhaserGame />
          <WardHud />
          <VirtualJoystick />
          <WardMapModal />
          <ThanaCctvModal />
          <CantonmentRadarModal />
          <TaskModalHost />
          <IncomingBribeToast />
          <GolTableBoithokModal />
          <EjectionCutsceneOverlay />
          <RoleRevealOverlay />
          <KillCutsceneOverlay />
          <MatchEndOverlay />
        </div>
      ) : (
        <>
          <LobbyEntry />
          <KillCutsceneOverlay />
        </>
      )}
      {showAnimPreview && <DevAnimPreviewBar />}
      <ReconnectBanner />
      <RotateDeviceOverlay />
    </>
  );
}
