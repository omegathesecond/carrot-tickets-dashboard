# Partner sites on dev

Open [Partner site](https://dev-manage.carrottickets.com/partners) with an organiser owner login. New partners can use the organiser signup from that login screen. This dev host and the dev buyer domain use Cloudflare Access. The [dev dashboard Pages deployment](https://carrot-tickets-admin-dev.pages.dev/partners) supports direct testing with a dev organiser account.

## Publishing

1. Choose a permanent site address, brand, headline, colours, template and images. Save a private draft.
2. Choose up to 60 published events, including events from other organisers. Order them using the arrows. Cancelled and expired events disappear automatically. Remove unavailable entries before saving further edits.
3. Choose an audience country and time zone. Add translated headlines, introductions and event notes under Languages. The first language is the default. A visitor can switch languages or share a link with `?lang=pt`. Event identity, original currency and checkout remain under the event organiser’s control.
4. Preview the design and publish the saved snapshot. Unpublish takes the public site offline and keeps the draft. Share links work immediately. Views and event clicks are aggregate counts, including repeat visits. A click leads to the existing dev event page with the partner slug as a campaign source. No payout or commission logic is connected.

## Connecting hosts

The published share link uses `https://carrot-partners-dev.pages.dev/p/<slug>`. A separate dev Pages project serves the same renderer used for the editor preview. It forwards only the public catalogue and event redirects. Private session tokens stay on the dashboard.

For a Carrot subdomain, an operator runs the command below from the dashboard repo. It checks for a published site, adds the hostname to the dev project and creates only the matching dev CNAME. It refuses conflicting records. Repeating it checks Cloudflare's activation status.

```sh
python3 scripts/connect-partner-dev.py weekender
```

For a partner-owned hostname, first save it under Domains. Set the TXT and DNS-only CNAME records exactly as shown. Select Verify domain, then publish the site. The operator checks the request and attaches the verified host for HTTPS. Replace the example values with the actual slug and host.

```sh
python3 scripts/connect-partner-dev.py weekender --custom tickets.example.org
```

Confirm active status and open the actual HTTPS hostname before sharing it. Changing or removing a verified host disconnects the public lookup on save. Remove the retired host from this dev Pages project after confirming the change with its owner. Never delete third-party DNS records. The Cloudflare contract credential stays in Secret Manager and is used by the operator script only.

## Release boundaries

The dev API uses the API repository's cloudbuild-dev.yaml with additive configuration. The dashboard dev branch builds on carrot-tickets-admin-dev. The public site is an independent build from this same repository. Run `npm run build:partners` and deploy dist-partners to carrot-partners-dev on branch dev using the contracts Cloudflare account. The worker is pinned to the dev API, checkout and dashboard. Keep these bindings isolated from production.

Verify dev API traffic, the dashboard Pages deployment and the public storefront separately. Test draft isolation, event order, alternate languages, the ticket redirect and paused-site behaviour. Test DNS records again for each new hostname. To roll back, restore the previous dev Pages deployments and Cloud Run dev revision. Keep the partner records for recovery.
