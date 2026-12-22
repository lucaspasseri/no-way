import { createHash } from 'node:crypto';

const retainedFacts = 64;
export const factContextBytes = 640;

export function topicKey(topic) {
  return createHash('sha256').update(topic.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ')).digest('hex');
}

export function factKey(label) {
  return label.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? '';
}

export function mergeFacts(previous, fresh) {
  return [...new Set([...fresh.toReversed(), ...previous])].slice(0, retainedFacts);
}

export function promptFacts(facts) {
  const selected = [];
  for (const fact of facts) {
    const next = [...selected, fact];
    if (Buffer.byteLength(JSON.stringify(next)) > factContextBytes) break;
    selected.push(fact);
  }
  return selected;
}

export async function lockTopicFacts(client, owner, topic) {
  const key = topicKey(topic);
  const { rows: [{ acquired }] } = await client.query(
    "SELECT pg_try_advisory_xact_lock(hashtextextended('lab facts:' || $1 || ':' || $2, 0)) AS acquired", [owner, key]);
  if (!acquired) throw Object.assign(new Error('Another pack is generating for this topic.'), { code: '55P03' });
  const { rows } = await client.query(`SELECT facts FROM public.question_lab_topic_memory
    WHERE owner_hash = $1 AND topic_key = $2 AND expires_at > CURRENT_TIMESTAMP`, [owner, key]);
  return rows[0]?.facts ?? [];
}

export async function saveTopicFacts(client, owner, topic, previous, fresh) {
  if (!fresh.length) return;
  await client.query(`INSERT INTO public.question_lab_topic_memory (owner_hash, topic_key, facts, expires_at)
    VALUES ($1, $2, $3::text[], CURRENT_TIMESTAMP + interval '24 hours')
    ON CONFLICT (owner_hash, topic_key) DO UPDATE SET facts = EXCLUDED.facts, expires_at = EXCLUDED.expires_at`,
  [owner, topicKey(topic), mergeFacts(previous, fresh)]);
}

// Keep qualifiers and token order inside the subject. Only reorder recognized
// count properties, where the two supported phrasings have the same meaning.
export function canonicalFactKey(label) {
  const text = factKey(label)
    .replace(/\b(?:u s a|usa|united states of america|estados unidos)\b/g, 'united states')
    .replace(/\b(?:cubo|cubos)\b/g, 'cube')
    .replace(/\b(?:triangulo|triangulos)\b/g, 'triangle')
    .replace(/\b(?:numero de|quantidade de)\b/g, 'number of')
    .replace(/\b(?:lados|sides)\b/g, 'side')
    .replace(/\b(?:arestas|edges)\b/g, 'edge')
    .replace(/\b(?:vertices|vertexes)\b/g, 'vertex')
    .replace(/\bfaces\b/g, 'face');
  const prefix = /^(?:number of |count of )?(edge|side|face|vertex)(?: count)? (?:of|on|in|do|da|de) (?:a |an |the )?(.+)$/.exec(text);
  if (prefix) return prefix[2] + ' ' + prefix[1] + ' count';
  return text.replace(/ (edge|side|face|vertex)(?: number| count)?$/, ' $1 count');
}
