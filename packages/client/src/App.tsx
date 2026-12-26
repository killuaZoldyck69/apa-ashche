import { LobbyEntry } from './components/LobbyEntry';
import { MinimalRoomHud } from './components/MinimalRoomHud';
import { PhaserGame } from './components/PhaserGame';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const status = useGameStore((s) => s.status);

  if (status === 'connected') {
    return (
      <div className="relative h-screen w-screen overflow-hidden bg-outline">
        <PhaserGame />
        <MinimalRoomHud />
      </div>
    );
  }

  return <LobbyEntry />;
}
