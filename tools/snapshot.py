"""Snapshot a GitHub repo's file list at its current commit into data/repos/<id>.tree.json.
Usage: python3 tools/snapshot.py <id> <owner/repo>"""
import json, subprocess, sys
rid, repo = sys.argv[1], sys.argv[2]
gh = lambda p: json.loads(subprocess.check_output(['gh', 'api', p]))
info = gh(f'repos/{repo}')
sha = gh(f'repos/{repo}/commits/{info["default_branch"]}')['sha']
tree = gh(f'repos/{repo}/git/trees/{sha}?recursive=1')
paths = sorted(t['path'] for t in tree['tree'] if t['type'] == 'blob')
out = {'id': rid, 'repo': repo, 'commit': sha, 'license': (info.get('license') or {}).get('spdx_id'), 'files': paths}
json.dump(out, open(f'data/repos/{rid}.tree.json', 'w'), separators=(',', ':'))
print(rid, sha[:7], len(paths), 'files', 'truncated' if tree.get('truncated') else '')
