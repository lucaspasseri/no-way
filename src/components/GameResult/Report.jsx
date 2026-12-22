import {useState} from 'react';
import {categories} from '@/features/game/report.mjs';
import {useI18n} from '@/i18n/LocalizationProvider';

export default function Report({pack,questionId}) {
  const {locale,t}=useI18n();
  const pt=locale==='pt-BR';
  const [status,setStatus]=useState('');
  async function send(event){
    event.preventDefault();
    const fields=Object.fromEntries([...new FormData(event.currentTarget)].filter(([,value])=>value.trim()));
    if(fields.answer) fields.answer=Number(fields.answer);
    setStatus('pending');
    try {
      const response=await fetch('/api/play',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...fields,action:'feedback',id:pack.id,verified:Boolean(pack.verified),questionId})});
      if(response.ok || response.status===409) return setStatus('saved');
    } catch { /* allow retry */ }
    setStatus('error');
  }
  if(status==='saved') return <p role="status">{t('Question reported')}</p>;
  return <details style={{padding:16}}>
    <summary style={{cursor:'pointer'}}>{t('Report questionable answer')}</summary>
    <form onSubmit={send} style={{display:'grid',gap:10,marginTop:12}}>
      <select name="category" required aria-label={pt?'Motivo':'Reason'} style={{width:'100%'}}>
        <option value="">{pt?'Escolha o motivo':'Choose a reason'}</option>
        {Object.entries(categories).map(([key,label])=><option key={key} value={key}>{label[Number(pt)]}</option>)}
      </select>
      <small>{pt?'Campos opcionais':'Optional details'}</small>
      {[['correction','text','Suggested correction','Correção sugerida'],['answer','number','Suggested answer','Resposta sugerida'],['url','url','Source URL','URL da fonte'],['explanation','text','Explanation','Explicação']].map(([name,type,en,br])=>
        <label key={name}>{pt?br:en}<input style={{display:'block',width:'100%',padding:8}} name={name} type={type} step={type==='number'?'any':undefined} maxLength={500}/></label>)}
      <button className="button" disabled={status==='pending'}>{t('Send')}</button>
      {status==='error' && <p role="alert">{pt?'Falha ao enviar. Confira os dados.':'Could not submit. Check your details.'}</p>}
    </form>
  </details>;
}
