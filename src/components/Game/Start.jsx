'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CheckCircle, ChevronRight } from 'react-feather';
import { useI18n } from '@/i18n/LocalizationProvider';
import styles from './Game.module.css';

export default function Start({ expired = false, onStarted }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [status, setStatus] = useState('');
  const pending = status === 'pending';

  async function start() {
    setStatus('pending');
    try {
      const response = await fetch('/api/play', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start', locale }), signal: AbortSignal.timeout(15000),
      });
      if (response.ok) {
        const { id } = await response.json();
        if (id) {
          onStarted?.();
          router.push('/verified/' + id);
          setStatus('');
          return;
        }
      }
      if (response.status === 422) return setStatus('Insufficient verified facts.');
      if (response.status === 429) return setStatus('Pack limit reached. Try again later.');
    } catch { /* Allow a retry. */ }
    setStatus('Pack unavailable. Try again.');
  }

  return <div className={styles.start}>
    {expired && <p>{t('Private or expired pack.')}</p>}
    <button type="button" disabled={pending} onClick={start}>
      <CheckCircle size={16} aria-hidden />
      <span>{t('Solar System')}<small>{t('Verified · 10 questions')}</small></span>
      <ChevronRight size={16} aria-hidden />
    </button>
    {status && <p role="status">{pending ? t('Loading question…') : t(status)}</p>}
  </div>;
}
