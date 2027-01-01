# Partner site builder

Open [Partner site in production](https://manage.carrottickets.com/partners) or [Partner site on dev](https://carrot-tickets-admin-dev.pages.dev/partners) as the organiser owner. The same page on dev-manage.carrottickets.com requires Cloudflare Access.

## Building a site

1. Under Brand, choose a permanent address, name and headline. Upload a logo or cover, add an announcement and set the country and time zone. The address check is advisory. The first successful save reserves the name.
2. Pick a theme. Spotlight and Coast feature the first event. Agenda, Playbill and Stadium suit long lists. The other designs suit cards and galleries. Set the accent, background, font, corners and event layout after choosing the theme. Changing themes resets these five style choices.
3. Arrange the page sections. Add up to six questions, contact details and social links. Check the visibility settings in Preview. Hiding content changes presentation only. Keep sensitive information out of published designs.
4. Pick up to 60 published events and order them. Optional notes appear beside the event. Prices use each organiser's currency and available tiers. Cancelled and ended events disappear. Remove unavailable entries before saving.
5. Preview both widths. Save the draft, then publish. Undo and redo apply to design edits during the current session. Restore published design loads the current live version into the editor. Unpublishing removes that version and keeps the draft.
6. Under Domains, copy the share link or download the QR. Counts include repeated visits and clicks. Event clicks are counted from deployment of the new counters. A ticket link leads to the buyer site with a campaign source. Purchases, refunds and commissions are separate.

## Domain activation

Publishing makes the share link available and starts address activation. Production uses https://partners.carrottickets.com/p/your-name and p-your-name.carrottickets.com. Dev uses https://carrot-partners-dev.pages.dev/p/your-name and dev-p-your-name.carrottickets.com. Check & activate retries a pending or interrupted setup. A matching DNS record is reused. Conflicting records stop activation.

For a partner-owned subdomain, enter the hostname, save, then add the displayed TXT and DNS-only CNAME at the partner's DNS provider. Verify domain and publish. For a published site verification starts activation immediately. Leave both records in place. Check the actual HTTPS address before sharing. Replacing a verified name disconnects it on save. Coordinate cleanup of retired Pages associations with the owner. Never delete third-party DNS records.

## Operations

Deploy the API before the editor. Keep the contracts Cloudflare credential on the server. The root of each public site displays the theme gallery with sample events.

| Environment | Dashboard project | Storefront build | Upload dist-partners to | Branch |
| --- | --- | --- | --- | --- |
| Production | keshless-tickets-admin | `npm run build:partners` | carrot-partners | main |
| Dev | carrot-tickets-admin-dev | `npm run build:partners -- --mode development` | carrot-partners-dev | dev |

Check Cloud Run traffic, the dashboard and the storefront deployments separately. Test draft isolation, ordering, filters, domain verification, ticket redirects and unpublishing. Restore previous deployments if rollback is needed. Preserve partner records.
