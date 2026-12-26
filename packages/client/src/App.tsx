import { EjectionCutsceneOverlay } from './components/EjectionCutsceneOverlay';
import { GolTableBoithokModal } from './components/GolTableBoithokModal';
import { LobbyEntry } from './components/LobbyEntry';
import { MatchEndOverlay } from './components/MatchEndOverlay';
import { PhaserGame } from './components/PhaserGame';
import { RoleRevealOverlay } from './components/RoleRevealOverlay';
import { TaskModalHost } from './components/tasks/TaskModalHost';
import { WardHud } from './components/WardHud';
import { WardMapModal } from './components/WardMapModal';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const status = useGameStore((s) => s.status);

  if (status === 'connected') {
    return (
      <div className="relative h-screen w-screen overflow-hidden bg-outline">
        <PhaserGame />
        <WardHud />
        <WardMapModal />
        <TaskModalHost />
        <GolTableBoithokModal />
        <EjectionCutsceneOverlay />
        <RoleRevealOverlay />
        <MatchEndOverlay />
      </div>
    );
  }

  return <LobbyEntry />;
}
