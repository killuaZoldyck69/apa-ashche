import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const PACKETS = [
  { id: 'p1', label: 'প্যাকেট ১' },
  { id: 'p2', label: 'প্যাকেট ২' },
  { id: 'p3', label: 'প্যাকেট ৩' },
] as const;

export function TongiEvidenceModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [tagged, setTagged] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const tagPacket = (id: string) => {
    if (done || tagged.includes(id)) return;
    const next = [...tagged, id];
    setTagged(next);
    if (next.length >= PACKETS.length) {
      setDone(true);
      playTaskSuccess();
      completeTask('tongi_raid_evidence');
      window.setTimeout(() => setActiveModal(null), 550);
    }
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Collect Stash Evidence"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-amber-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Search className="h-6 w-6 text-rose-700" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                Collect Stash Evidence
              </h2>
              <p className="font-bangla text-xs font-bold text-rose-900">
                গোপন প্রমাণ সংগ্রহ ({tagged.length}/{PACKETS.length})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-3 rounded-2xl border-[3px] border-outline bg-amber-900/20 p-4">
          {PACKETS.map((p, idx) => {
            const isTagged = tagged.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => tagPacket(p.id)}
                disabled={isTagged || done}
                className={`flex min-h-[76px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-2 font-bangla text-sm font-extrabold shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] ${
                  isTagged
                    ? 'bg-emerald-400 text-outline'
                    : 'bg-white text-rose-900 hover:bg-rose-50'
                }`}
              >
                <span className="text-xl">{isTagged ? '✓' : '📦'}</span>
                <span>{isTagged ? `TAG #${idx + 1}` : p.label}</span>
              </button>
            );
          })}
        </div>

        <p className="rounded-2xl border-[3px] border-outline bg-white px-3 py-2 text-center font-bangla text-sm font-bold text-outline">
          {done
            ? 'সব আলামত সিলগালা হয়েছে! ✓'
            : 'র‍্যাব/পুলিশ রেইডের জন্য ৩টি প্যাকেটে ট্যাগ লাগান'}
        </p>
      </section>
    </div>
  );
}
