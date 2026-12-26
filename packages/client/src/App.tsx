import { LobbyEntry } from './components/LobbyEntry';
import { PhaserGame } from './components/PhaserGame';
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
      </div>
    );
  }

  return <LobbyEntry />;
}
