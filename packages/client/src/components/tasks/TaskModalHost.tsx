import {
  TASK_DEFINITIONS,
  getActiveTaskStep,
  type TaskId,
  type TransitNetworkHint,
} from '@apa-ashche/shared';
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
import { BusJamModal } from './BusJamModal';
import { CantRadarModal } from './CantRadarModal';
import { CarromBoardModal } from './CarromBoardModal';
import { ConeDrillModal } from './ConeDrillModal';
import { CustomsXrayModal } from './CustomsXrayModal';
import { DescoBreakerModal } from './DescoBreakerModal';
import { DescoKeypadModal } from './DescoKeypadModal';
import { FamilyCardModal } from './FamilyCardModal';
import { HatirSkimModal } from './HatirSkimModal';
import { HighCourtWaxSealModal } from './HighCourtWaxSealModal';
import { PenaltyKickModal } from './PenaltyKickModal';
import { PumpFootballModal } from './PumpFootballModal';
import { RooppurAuditModal } from './RooppurAuditModal';
import { RooppurGridTripModal } from './RooppurGridTripModal';
import { SadarLaunchModal } from './SadarLaunchModal';
import { ScaleMagnetModal } from './ScaleMagnetModal';
import { ShahbaghGraffitiModal } from './ShahbaghGraffitiModal';
import { ShredderRescueModal } from './ShredderRescueModal';
import { TcbOilModal } from './TcbOilModal';
import { TeaPourModal } from './TeaPourModal';
import { WasaFloodFixModal } from './WasaFloodFixModal';
import { WasaPipeModal } from './WasaPipeModal';
import { AuditStampTemplate } from './templates/AuditStampTemplate';
import { ChoiceDialogueTemplate } from './templates/ChoiceDialogueTemplate';
import { ClearSweepTemplate } from './templates/ClearSweepTemplate';
import {
  CHAIN_STEP_CONFIGS,
  SATIRE_TASK_CONFIGS,
} from './templates/satireTaskConfigs';
import { SliderBalanceTemplate } from './templates/SliderBalanceTemplate';
import { TimingLockTemplate } from './templates/TimingLockTemplate';
import { ToggleGridTemplate } from './templates/ToggleGridTemplate';
import { TongiEvidenceModal } from './TongiEvidenceModal';
import { TongiInformantModal } from './TongiInformantModal';
import { TongiMazarCandleModal } from './TongiMazarCandleModal';
import { TongiNeshaModal } from './TongiNeshaModal';
import { TongiRoomModal } from './TongiRoomModal';

const TRANSIT_PILL_LABELS: Record<TransitNetworkHint, string> = {
  mrt6: '🚇 MRT-6',
  water_taxi: '🚤 Water Taxi',
  shuttle: '🚐 Shuttle',
  walk: '🚶 Walk',
};

export function TaskModalHost() {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const taskSteps = useGameStore((s) => s.taskSteps);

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
    case 'tong_carrom_board':
      return <CarromBoardModal />;
    case 'bus_bumper_jam':
      return <BusJamModal />;
    case 'shahbagh_graffiti':
      return <ShahbaghGraffitiModal />;
    case 'hsia_customs_scan':
      return <CustomsXrayModal />;
    case 'desco_master_breaker':
      return <DescoBreakerModal />;
    case 'wasa_pressure_valve':
      return <WasaPipeModal />;
    case 'sec_shredder_rescue':
      return <ShredderRescueModal />;
    case 'tong_brew_tea':
      return <TeaPourModal />;
    case 'sadar_cargo_manifest':
      return <SadarLaunchModal />;
    case 'cant_radar_console':
      return <CantRadarModal />;
    case 'rooppur_console_left':
      return <RooppurAuditModal />;
    case 'karwan_scale_magnet':
      return <ScaleMagnetModal />;
    case 'hatir_lake_skim':
      return <HatirSkimModal />;
    case 'hc_case_file_desk':
      return <HighCourtWaxSealModal />;
    case 'tongi_bosti_nesha':
      return <TongiNeshaModal />;
    case 'tongi_bosti_room':
      return <TongiRoomModal />;
    case 'defuse_arson':
      return <BusArsonDefuseModal />;
    case 'desco_blackout_fix':
      return <DescoKeypadModal mode="blackout" />;
    case 'rooppur_left':
      return <RooppurGridTripModal side="left" />;
    case 'rooppur_right':
      return <RooppurGridTripModal side="right" />;
    case 'wasa_flood_fix':
      return <WasaFloodFixModal />;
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
    case null:
      return null;
    default: {
      const taskId = activeModal as TaskId;
      const def = TASK_DEFINITIONS[taskId];
      if (!def) return null;

      const stepIdx = def.isChain ? (taskSteps[taskId] ?? 0) : 0;
      const activeStep = def.isChain ? getActiveTaskStep(def, stepIdx) : undefined;
      const config = activeStep
        ? CHAIN_STEP_CONFIGS[`${taskId}:${activeStep.stepIndex}`]
        : SATIRE_TASK_CONFIGS[taskId];
      if (!config) return null;

      const stepDef = activeStep
        ? {
            ...def,
            label: activeStep.titleEn,
            banglaLabel: activeStep.titleBn,
            zoneId: activeStep.zoneId,
            interactableId: activeStep.interactableId,
            template: activeStep.template,
          }
        : def;

      const renderTemplate = () => {
        if (activeStep?.interactableId === 'hsia_customs_scan') {
          return (
            <CustomsXrayModal
              taskId={taskId}
              subtitleBn={activeStep.titleBn}
            />
          );
        }
        if (activeStep?.interactableId === 'wasa_pressure_valve') {
          return (
            <WasaPipeModal
              taskId={taskId}
              subtitleBn={activeStep.titleBn}
            />
          );
        }
        if (activeStep?.interactableId === 'sadar_cargo_manifest') {
          return (
            <SadarLaunchModal
              taskId={taskId}
              subtitleBn={activeStep.titleBn}
            />
          );
        }
        if (activeStep?.interactableId === 'rooppur_console_left') {
          return (
            <RooppurAuditModal
              taskId={taskId}
              subtitleBn={activeStep.titleBn}
            />
          );
        }
        if (activeStep?.interactableId === 'hatir_lake_skim') {
          return (
            <HatirSkimModal
              taskId={taskId}
              subtitleBn={activeStep.titleBn}
            />
          );
        }
        if (activeStep?.interactableId === 'hc_case_file_desk') {
          return (
            <HighCourtWaxSealModal
              taskId={taskId}
              subtitleBn={activeStep.titleBn}
            />
          );
        }
        switch (config.template) {
          case 'audit_stamp':
            return <AuditStampTemplate def={stepDef} config={config} />;
          case 'slider_balance':
            return <SliderBalanceTemplate def={stepDef} config={config} />;
          case 'toggle_grid':
            return <ToggleGridTemplate def={stepDef} config={config} />;
          case 'timing_lock':
            return <TimingLockTemplate def={stepDef} config={config} />;
          case 'clear_sweep':
            return <ClearSweepTemplate def={stepDef} config={config} />;
          case 'choice_dialogue':
            return <ChoiceDialogueTemplate def={stepDef} config={config} />;
        }
      };

      if (!def.isChain || !activeStep || !def.steps) {
        return renderTemplate();
      }

      return (
        <>
          <div className="pointer-events-none fixed top-3 left-1/2 z-40 -translate-x-1/2">
            <div className="inline-flex items-center gap-2 rounded-full border-[3px] border-outline bg-amber-300 px-3.5 py-1 text-[11px] font-extrabold text-outline shadow-[0_3px_0_0_#090d16]">
              <span className="font-mono uppercase">
                CHAIN STEP {activeStep.stepIndex + 1}/{def.steps.length}
              </span>
              <span>·</span>
              <span className="font-bangla">{def.banglaLabel}</span>
              <span>·</span>
              <span>{TRANSIT_PILL_LABELS[activeStep.transitHint]}</span>
            </div>
          </div>
          {renderTemplate()}
        </>
      );
    }
  }
}
