"""Run after live-v2.js with uv run --with tiktoken python tests/benchmark.py."""
import json
import subprocess
import time
from pathlib import Path
import tiktoken

scripts = Path(__file__).resolve().parents[1] / 'skills/after-effects/scripts'
enc = tiktoken.get_encoding('o200k_base')
cases = [
    ('Project summary', 'project-overview', {}),
    ('Find Batch comp', 'project-overview', dict(mode='search',type='comp',nameContains='Batch')),
    ('All layer details', 'comp-detail', dict(compName='Design')),
    ('Layer names', 'comp-detail', dict(compName='Design',compact=True)),
    ('Text layers', 'find-layers', dict(compName='Design',type='text')),
    ('Title details', 'layer-detail', dict(compName='Batch',layerNames=['Title'])),
    ('Title opacity only', 'layer-detail', dict(compName='Batch',layerNames=['Title'],transformOnly=['ADBE Opacity'],includeKeys=False)),
    ('Check expressions and sources', 'preflight', dict(compName='Design')),
    ('Find animated opacity', 'property-search', dict(compName='Batch',query='opacity',animated=True)),
    ('Preview batch', 'batch-execute', dict(compName='AE Test',target=dict(type='text'),actions=[dict(op='animate-in'),dict(op='stagger',frames=3)],dryRun=True)),
]
print('| Task | JSON tokens | Wall ms |')
print('|---|---:|---:|')
for label, name, args in cases:
    start = time.perf_counter()
    raw = subprocess.check_output(['bash',scripts/'runner.sh','--background',scripts/(name+'.jsx'),json.dumps(args)],text=True)
    elapsed = round((time.perf_counter()-start)*1000)
    assert 'error' not in json.loads(raw)
    print(f'| {label} | {len(enc.encode(raw.strip()))} | {elapsed} |')
