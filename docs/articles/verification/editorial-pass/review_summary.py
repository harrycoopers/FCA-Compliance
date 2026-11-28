"""Reconcile the independent page-version decisions against the preceding signed preview."""
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
VERIFY = HERE.parent
sys.path.insert(0, str(VERIFY))
from review_versions import read


def main():
    ledger = read(VERIFY / 'review-ledger.json')
    baseline = read(VERIFY / 'coverage/user-preview-final.json')
    changed = []
    unchanged = []
    findings = []
    for sid, previous in sorted(baseline['observed'].items()):
        page = ledger['pages'][sid]
        latest = page['history'][-1]
        events = [r for r in page['history'] if r.get('reviewKind') == 'Final editorial pass']
        if latest['evidence'] == previous and not events:
            unchanged.append(sid)
            continue
        changed.append({'page': sid, 'route': page['route'], 'previous': previous,
                        'events': [{'verdict': r['verdict'], 'evidence': r['evidence'], 'reviewTime': r['timestamp'],
                                    'layoutEvidence': r.get('layoutEvidence'), 'dealerRead': r['dealerRead'],
                                    'sources': r['sources'], 'commercial': r['commercial'],
                                    'findings': r['findings'], 'recheck': r['recheck']} for r in events]})
        for event in events:
            if event['verdict'] == 'correction required':
                findings.append([sid, event['evidence'], event['findings']])
    report = dict(baseline='../coverage/user-preview-final.json', reviewer='Independent verification agent',
                  ledger='../review-ledger.json', changed=changed, unchanged=unchanged, findings=findings)
    (HERE / 'independent-review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(f'{len(changed)} destinations reviewed in this pass; {len(unchanged)} retain the preceding version; '
          f'{len(findings)} versions returned with editorial findings.')


if __name__ == '__main__':
    main()
