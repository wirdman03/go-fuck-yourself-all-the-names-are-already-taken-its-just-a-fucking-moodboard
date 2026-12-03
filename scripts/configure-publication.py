#!/usr/bin/env python3
"""Set public GitHub links without storing credentials."""
from pathlib import Path
import argparse,json,re
p=argparse.ArgumentParser();p.add_argument('repository');p.add_argument('--tag',required=True);args=p.parse_args()
url=args.repository.rstrip('/')
if not re.fullmatch(r'https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',url):p.error('Use a public GitHub repository URL without credentials or query parameters.')
if not re.fullmatch(r'v[0-9A-Za-z._-]+',args.tag):p.error('Use a release tag such as v1.5.0-beta.2.')
r=Path(__file__).resolve().parents[1]
(r/'src/publication.json').write_text(json.dumps({'repositoryUrl':url,'releaseTag':args.tag},indent=2)+'\n')
p=r/'README.md';s=p.read_text();start='<!-- PUBLIC_LINKS -->';end='<!-- /PUBLIC_LINKS -->'
block=start+'\n[GitHub]('+url+') · [Téléchargements Mac et sources]('+url+'/releases/tag/'+args.tag+') · [Installer son serveur]('+url+'/blob/main/docs/INSTALLATION-SERVEUR.md)\n'+end
if start in s:s=s[:s.index(start)]+block+s[s.index(end)+len(end):]
else:s=s.replace('# Moodboard · MB','# Moodboard · MB\n\n'+block,1)
p.write_text(s)
print('Public repository links configured. Rebuild the client before publishing.')
