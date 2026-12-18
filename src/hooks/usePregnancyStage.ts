import { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import {
  calculatePregnancyStage,
  PregnancyStageInfo,
  PregnancyStageInput
} from '../utils/pregnancy_stage';

export interface UsePregnancyStageResult extends PregnancyStageInfo {
  recordDeliveryOrEndTracking: (options: {
    status: 'delivered' | 'ended';
    deliveryDate?: string;
  }) => void;
  resumePregnancyTracking: (options: {
    lmpDate?: string;
    dueDate?: string;
    revisedDueDate?: string;
  }) => void;
  trimesterTransitionNotice: {
    fromTrimester: string | null;
    toTrimester: string;
    changes: string[];
  } | null;
  dismissTrimesterNotice: () => void;
}

/**
 * Shared single source of truth React hook for pregnancy stage tracking.
 * Derives week, trimester, and weeksToDelivery from LMP, due date, or revised due date
 * using the live local calendar date so midnight transitions update automatically.
 */
export function usePregnancyStage(
  profileOverride?: PregnancyStageInput | null,
  referenceDateOverride?: string
): UsePregnancyStageResult {
  const ctx = useAppContext();

  const stage = useMemo(() => {
    if (profileOverride !== undefined) {
      return calculatePregnancyStage(profileOverride, referenceDateOverride || ctx.todayDateStr);
    }
    if (referenceDateOverride) {
      return calculatePregnancyStage(ctx.userProfile, referenceDateOverride);
    }
    return ctx.pregnancyStage;
  }, [profileOverride, referenceDateOverride, ctx.todayDateStr, ctx.userProfile, ctx.pregnancyStage]);

  return {
    ...stage,
    recordDeliveryOrEndTracking: ctx.recordDeliveryOrEndTracking,
    resumePregnancyTracking: ctx.resumePregnancyTracking,
    trimesterTransitionNotice: ctx.trimesterTransitionNotice,
    dismissTrimesterNotice: ctx.dismissTrimesterTransitionNotice
  };
}
