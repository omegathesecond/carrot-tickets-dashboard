"""Attach only an existing published dev site. Never replace DNS records."""
import argparse
import json
import re
import subprocess
from urllib import request, error, parse

ACCOUNT = '9f074c8dd70baaa27e08c1602bdec69a'
PROJECT = 'carrot-partners-dev'
TARGET = PROJECT + '.pages.dev'
BASE = f'accounts/{ACCOUNT}/pages/projects/{PROJECT}'
PUBLIC = 'https://dev-api.carrottickets.com/api/public/partner-site?'


def cloudflare(path, payload=None):
    req = request.Request('https://api.cloudflare.com/client/v4/' + path,
                          headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'},
                          data=json.dumps(payload).encode() if payload is not None else None)
    try:
        with request.urlopen(req, timeout=30) as response:
            body = json.load(response)
    except error.HTTPError as exc:
        raise RuntimeError(f'Hosting HTTP {exc.code}: {exc.read()[:350]}') from exc
    if not body['success']:
        raise RuntimeError(body['errors'])
    return body['result']


def connect(slug, custom):
    if not re.fullmatch('[a-z][a-z0-9-]{1,38}[a-z0-9]', slug):
        raise ValueError('Invalid site name')
    host = custom or f'dev-p-{slug}.carrottickets.com'
    if custom and (custom.endswith('.carrottickets.com') or custom == 'carrottickets.com'):
        raise ValueError('Use only a verified third-party host with --custom')
    # The public resolver accepts a third-party host only after proof and publication.
    with request.urlopen(PUBLIC + parse.urlencode({'host': host}), timeout=30) as response:
        if json.load(response)['data']['slug'] != slug:
            raise ValueError('Site does not match domain')
    project = cloudflare(BASE)
    if project['subdomain'] != TARGET or project['production_branch'] != 'dev':
        raise RuntimeError('Unexpected Pages project')
    if not custom:
        zone, = cloudflare('zones?name=carrottickets.com&account.id=' + ACCOUNT)
        records = 'zones/' + zone['id'] + '/dns_records'
        existing = cloudflare(records + '?name=' + host)
        if any(r['type'] != 'CNAME' or r['content'] != TARGET for r in existing):
            raise RuntimeError('Conflicting DNS record. No changes made.')
    if host not in project['domains']:
        cloudflare(BASE + '/domains', {'name': host})
    if not custom and not existing:
        cloudflare(records, {'name': host, 'type': 'CNAME', 'content': TARGET, 'proxied': True, 'ttl': 1})
    print(host, cloudflare(BASE + '/domains/' + host)['status'])


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('slug')
    args.add_argument('--custom')
    options = args.parse_args()
    token = subprocess.check_output(['gcloud', '--configuration=deployer', 'secrets', 'versions',
                                     'access', 'latest', '--secret=CONTRACTS_CLOUDFLARE__API_TOKEN',
                                     '--project=contracts-470406'], text=True).strip()
    connect(options.slug, options.custom)
