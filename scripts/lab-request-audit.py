"""Run from repository root with the manifest path as the only argument."""
import csv
import hashlib
import json
import re
import sys
from collections import Counter

path = sys.argv[1]
run = json.load(open(path))
reviews = {r['id']: r for r in json.load(open(path.replace('.json', '-review.json')))}
writer = csv.writer(sys.stdout)
writer.writerow('pack topic locale arm repeat attempt remaining requested limit status finish raw parsed screened approved input output usd previous_duplicate previous_zero reasons'.split())
for index, pack in enumerate(run['packs']):
    cursor = 0
    previous_duplicate = previous_zero = None
    for attempt, sample in enumerate(pack['samples'], 1):
        request = sample['request']
        response = json.loads(sample['response'])
        batch = sample['batch']
        reasons = Counter(batch.get('reasons', {}))
        count = batch['accepted']
        approved = 0
        for offset in range(cursor, cursor + count):
            key = hashlib.sha256(f'{path}/{index}/{offset}'.encode()).hexdigest()[:16]
            failed = [k for k,v in reviews[key].items() if v is False]
            reasons.update(failed)
            approved += int(not failed)
        usage = response.get('usage') or {}
        raw = None
        for item in response.get('output', []):
            for part in item.get('content', []):
                try:
                    raw = len(json.loads(part['text'])['candidates'])
                except (KeyError, ValueError):
                    pass
        requested = re.search(r'(?:exactly|exatamente) (\d+)', request['input'], re.I)
        writer.writerow([index, pack['topic'], pack['locale'], pack['arm'], pack['repeat'], attempt, 10-cursor,
                         requested.group(1) if requested else '', request['max_output_tokens'], sample['status'],
                         response.get('status'), raw, batch['received'], count, approved, usage.get('input_tokens'),
                         usage.get('output_tokens'), usage.get('cost'), previous_duplicate, previous_zero, json.dumps(reasons)])
        cursor += count
        previous_duplicate = any('DUPLICATE' in k for k in reasons)
        previous_zero = approved == 0 if sample['status'] == 200 else None
    assert cursor == len(pack['state']['questions'])
