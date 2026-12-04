# Smart-Tower Logistics: Smart Tower Linux

An early-2000s style Linux desktop (GNOME 2 panels, Bluecurve-like windows, original CSS/SVG art) for
Jonathan Kelly's Smart-Tower Logistics.

- **Live:** https://frionel-loveless.github.io/nexus-logistics/smart-tower/ (GitHub Pages, `smart-tower/index.html`)
- **Blog address:** https://smarttowerlogistics.blogspot.com/ redirects there (`theme/smart-tower-redirect.xml`)
- **Blogger version of the desktop:** `theme/smart-tower-logistics.xml` (keeps Blog1 inside a Posts window; not installed)
- **DOS core:** `dos/freedos722.img`, FreeDOS on the v86 emulator (see `dos/README.md` for licenses and source)

Apps: Posts, File Browser, Terminal (`help`), Text Editor (notes stay in the browser), Emulator, About.
Workspaces 1-4, Applications/Places/System menus (Alt+F1), draggable/resizable windows.

Network rule: nothing is fetched at page load. The emulator, BIOS and FreeDOS disk download from
cdn.jsdelivr.net (pinned versions) only when Boot is pressed; posts load from the blog's JSONP feed only
when Load posts is pressed and are cached in sessionStorage for the visit.
