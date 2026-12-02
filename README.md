# Bhagyashree & Abhijeet's wedding invitation

A self-contained, responsive invitation in `invitation/`, with an animated envelope, original instrumental music, countdown, calendar links, photo lightbox, directions and RSVP form. Fonts and artwork are stored locally; the optional embedded map and external sharing/calendar services require internet access.

> **Preview only:** The date, time, venue, deadline and illustrative photos are placeholders, not confirmed wedding details. Replace them before sharing and only then set `confirmed: true`.

## Preview locally

From the repository root, run:

```sh
python3 -m http.server 8000 --directory invitation
```

Open `http://localhost:8000/`. No build step or dependencies are required. Deploy the contents of `invitation/` to any static web host. The existing `docs/` directory is a separate demo and is not the invitation.

## Personalize

Edit the `WEDDING` object near the top of `invitation/app.js`: names and text, start and end (ISO timestamps with timezone offsets), IANA timezone, venue, RSVP deadline, photo paths and captions, and music volume. Replace the sample images and `assets/audio/music.mp3` with assets you have permission to share. Also update the fallback text, image references, page title and social metadata in `invitation/index.html` to match, since those appear before JavaScript runs or when it is disabled. The preview banner in the HTML is retained for the no-JavaScript fallback; remove it there once details are confirmed. Check the rendered page, calendar times and directions before sharing.

## RSVP delivery

By default, an RSVP is saved **only on the guest's device** and is not sent to the couple. To receive responses, configure `rsvp.endpoint` as a service accepting a JSON POST with appropriate CORS support, or set `rsvp.whatsapp` (digits including country code) and/or `rsvp.email`. WhatsApp and email require the guest to follow the displayed link and send the message themselves. If an endpoint fails, the guest can use the configured sharing options; otherwise their response remains local. Ensure any service used handles guests' personal information appropriately.

Music starts on the guest's opening gesture where the browser permits it, and can be paused with the music button. Reduced-motion and no-JavaScript fallbacks are included.
