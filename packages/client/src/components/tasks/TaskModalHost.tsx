import { useEffect } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { BazaarStabilizeModal } from '../BazaarStabilizeModal';
import { BkashBribeModal } from '../BkashBribeModal';
import { HasinaGaslightModal } from '../HasinaGaslightModal';
import { MatchSettingsModal } from '../MatchSettingsModal';
import { ModiLeverageModal } from '../ModiLeverageModal';
import { SabotageMenu } from '../SabotageMenu';
import { TransitModal } from '../TransitModal';
import { WardrobeModal } from '../WardrobeModal';
import { BusArsonDefuseModal } from './BusArsonDefuseModal';
import { ConeDrillModal } from './ConeDrillModal';
import { DescoKeypadModal } from './DescoKeypadModal';
import { FamilyCardModal } from './FamilyCardModal';
import { PenaltyKickModal } from './PenaltyKickModal';
import { PumpFootballModal } from './PumpFootballModal';
import { TcbOilModal } from './TcbOilModal';
import { TongiEvidenceModal } from './TongiEvidenceModal';
import { TongiInformantModal } from './TongiInformantModal';
import { TongiMazarCandleModal } from './TongiMazarCandleModal';

export function TaskModalHost() {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, setActiveModal]);

  switch (activeModal) {
    case 'swipe_family_card':
      return <FamilyCardModal />;
    case 'desco_recharge':
      return <DescoKeypadModal />;
    case 'deliver_tcb_oil':
      return <TcbOilModal />;
    case 'milon_penalty_kick':
      return <PenaltyKickModal />;
    case 'milon_pump_football':
      return <PumpFootballModal />;
    case 'milon_cone_drill':
      return <ConeDrillModal />;
    case 'tongi_raid_evidence':
      return <TongiEvidenceModal />;
    case 'tongi_informant_tip':
      return <TongiInformantModal />;
    case 'tongi_mazar_candle':
      return <TongiMazarCandleModal />;
    case 'defuse_arson':
      return <BusArsonDefuseModal />;
    case 'sabotage_menu':
      return <SabotageMenu />;
    case 'wardrobe':
      return <WardrobeModal />;
    case 'bkash_bribe':
      return <BkashBribeModal />;
    case 'hasina_gaslight':
      return <HasinaGaslightModal />;
    case 'modi_leverage':
      return <ModiLeverageModal />;
    case 'bazaar_stabilize':
      return <BazaarStabilizeModal />;
    case 'match_settings':
      return <MatchSettingsModal />;
    case 'transit_picker':
      return <TransitModal />;
    default:
      return null;
  }
}
