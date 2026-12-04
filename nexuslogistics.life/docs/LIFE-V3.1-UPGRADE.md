# nexuslogistics.life v3.1 (Dec 4 2026)

Theme `nexuslogistics.life/theme/nexuslogistics-life-v3.1.xml`. It pins `nexuslogistics.life/owakas-inpage.js` 1.3 at commit `5e1e19c8534fca67be483a216682a08d68db85bc`. **Not installed on Blogger.**

- O'WAKA'S 1.3 is the item-vault view (52 items). There is no Storefront call at page load.
- `/p/nexus-logistics-space.html` redirects to www.nexuslogistics.space.
- UBI-HARD weather uses the correct `api.open-meteo.com/v1/forecast` URL. It fetches only when the panel is opened or a city is picked, caches for 30 minutes per session, and says when live data is unavailable.
- Activities shows the Overview. Gadget panel rows and dock items whose target isn't on the page are hidden.
- On a computer, the TV app button explains that it opens Web Video Caster on a phone and copies the link. A blocked clipboard no longer throws.
- Still open: Google Fonts (Ubuntu) is the one third-party request at load.
