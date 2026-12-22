'use client';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {useI18n} from '@/i18n/LocalizationProvider';

export default function Start({expired=false}) {
  const {locale}=useI18n();
  const router=useRouter();
  const pt=locale==='pt-BR';
  const [status,setStatus]=useState('');
  async function start(){
    setStatus('…');
    try {
      const response=await fetch('/api/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'start',locale})});
      if(response.ok) {
        router.push('/verified/'+(await response.json()).id);
        setStatus(''); return;
      }
      if(response.status===422) return setStatus(pt?'Fatos verificados insuficientes.':'Insufficient verified facts.');
    } catch { /* Retry below */ }
    setStatus(pt?'Pacote indisponível. Tente novamente.':'Pack unavailable. Try again.');
  }
  return <div style={{padding:12,textAlign:'center'}}>
    {expired && <p>{pt?'Pacote privado ou expirado.':'Private or expired pack.'}</p>}
    <button className="button" disabled={status==='…'} onClick={start}>{pt?'Jogar · Sistema Solar verificado':'Play verified · Solar System'}</button>
    <p role="status">{status || (pt?'Recomendado · 10 perguntas · sem IA':'Recommended · 10 questions · no AI')}</p>
  </div>;
}
