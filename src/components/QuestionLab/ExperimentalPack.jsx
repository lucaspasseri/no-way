'use client';

import { useI18n } from "@/i18n/LocalizationProvider";
import Link from 'next/link';
import { topicLabel } from '@/features/lab/config.mjs';
import styles from './ExperimentalPack.module.css';
export default function ExperimentalPack({
  pack,
  index,
  showNavigation = true
}) {
  const {
    t, locale
  } = useI18n();
  return <aside className={styles.banner} aria-label={t("Experimental question pack")}>
    <div className={styles.top}><strong>{t("✳ Experimental ·")} {t(topicLabel(pack.config, locale))}</strong><span>{index + 1} / {pack.accepted}</span></div>
    <p>{t('This pack keeps its original language and measurements. New preferences apply to new packs.')} · {t(pack.config.locale === 'pt-BR' ? 'Brazilian Portuguese' : 'English')} · {t(pack.config.unitSystem === 'metric' ? 'Metric' : 'Original units')}</p>
    <p>{t("AI-generated answers are unverified and may be incorrect. Casual play only; these results don’t count toward competitive records.")}</p>
    {pack.accepted < pack.config.count && <p>{t('{available} of {requested} requested questions are available. This batch is ready to play.', { available: pack.accepted, requested: pack.config.count })}</p>}
    <div className={styles.actions}>{showNavigation && <><Link href='/'>{t("Return to regular game")}</Link><Link href='/question-lab'>{t("Back to AI Lab")}</Link></>}
    </div>
  </aside>;
}
