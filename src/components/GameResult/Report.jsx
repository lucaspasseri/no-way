import { useState } from 'react';
import { CheckCircle, ChevronDown, Flag } from 'react-feather';
import { categories } from '@/features/game/report.mjs';
import { useI18n } from '@/i18n/LocalizationProvider';
import styles from './GameResult.module.css';

export default function Report({ pack, questionId }) {
  const { locale, t } = useI18n();
  const [status, setStatus] = useState('');
  const pending = status === 'pending';

  async function send(event) {
    event.preventDefault();
    if (pending) return;
    const fields = Object.fromEntries([...new FormData(event.currentTarget)].filter(([, value]) => value.trim()));
    if (fields.answer) fields.answer = Number(fields.answer);
    setStatus('pending');
    try {
      const response = await fetch('/api/play', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, action: 'feedback', id: pack.id, verified: Boolean(pack.verified), questionId }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 409) return setStatus('duplicate');
      if (response.ok && (await response.json()).saved === true) return setStatus('saved');
      if (response.status === 400) return setStatus('invalid');
      if (response.status === 429) return setStatus('limited');
    } catch { /* Keep the entered details for a retry. */ }
    setStatus('error');
  }

  if (status === 'saved' || status === 'duplicate') return <p className={styles.reportSaved} role="status">
    <CheckCircle size={15} aria-hidden />{t(status === 'saved' ? 'Question reported' : 'This question has already been reported.')}
  </p>;

  return <details className={styles.report}>
    <summary><Flag size={14} aria-hidden />{t('Report questionable answer')}<ChevronDown size={15} aria-hidden /></summary>
    <form onSubmit={send}>
      <label>{t('Reason')}
        <select name="category" required defaultValue="">
          <option value="" disabled>{t('Choose a reason')}</option>
          {Object.entries(categories).map(([key, label]) =>
            <option key={key} value={key}>{label[locale === 'pt-BR' ? 1 : 0]}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>{t('Optional details')}</legend>
        <label>{t('Suggested correction')}<input name="correction" maxLength={500} /></label>
        <label>{t('Suggested answer')}<input name="answer" type="number" step="any" /></label>
        <label>{t('Source URL')}<input name="url" type="url" maxLength={500} /></label>
        <label>{t('Explanation')}<textarea name="explanation" rows={2} maxLength={500} /></label>
      </fieldset>
      <button className="button button-secondary" disabled={pending}>{t(pending ? 'Saving report…' : 'Send report')}</button>
      {status === 'invalid' && <p role="alert">{t('Check the report details and try again.')}</p>}
      {status === 'limited' && <p role="alert">{t('Report limit reached. Try again later.')}</p>}
      {status === 'error' && <p role="alert">{t('Could not save your report. Try again later.')}</p>}
    </form>
  </details>;
}
