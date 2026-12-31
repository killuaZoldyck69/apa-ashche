import { useEffect } from 'react';
import { CantonmentRadarModal } from './components/CantonmentRadarModal';
import { EjectionCutsceneOverlay } from './components/EjectionCutsceneOverlay';
import { GolTableBoithokModal } from './components/GolTableBoithokModal';
import { IncomingBribeToast } from './components/IncomingBribeToast';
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

export default function App() {
  const status = useGameStore((s) => s.status);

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
          <MatchEndOverlay />
        </div>
      ) : (
        <LobbyEntry />
      )}
      <ReconnectBanner />
      <RotateDeviceOverlay />
    </>
  );
}
