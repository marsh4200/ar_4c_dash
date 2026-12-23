# AR 4C Dash

The AR Smart Home **Residence** look as a phone dashboard, for Home Assistant.

It adds a **4C Dash** dashboard (Settings → Dashboards) for every user, in the sidebar. Open it in the **Home Assistant app** on a phone: it uses HA's own login and remote access and talks to Home Assistant directly. A phone needs nothing else: no ADB, no APK, no MQTT broker. It works at home and away, wherever the HA app works.

A separate integration: it does not need AR NSPanel Pro.

## Install

1. HACS → Integrations → ⋮ → Custom repositories → `https://github.com/marsh4200/ar_4c_dash` (category Integration) → install **AR 4C Dash**, then restart Home Assistant.
2. Settings → Devices & services → Add integration → **AR 4C Dash**.
3. **4C Dash** is now in Settings → Dashboards and in the sidebar. Like any dashboard: ⋮ → **Edit** to rename it for the customer (e.g. "Smith Residence") or change its icon, ⋮ → **Set as default** to open it first. Renames and deletes are kept: the integration makes the dashboard only once. It fills the phone (Home Assistant's title bar is hidden on it).

## Set it up (admins)

Open 4C Dash → tap the **gear** top right → Settings opens on **Look** → tap **12 times quickly** just left of the **✕** → **Icons** and **Setup** appear → **Setup**. (Guests only ever see Look; it locks again each time Settings is opened.)

- **Add room**, name it, and add what is in it: Lights (lights and switches), Comfort (climate), Listen and Watch (media players), Shades (covers), Scenes (scenes and scripts). Tap a device to remove it; Move up / Move down sets the room order.
- **Whole House room**: add it with the Whole House chip. It shows every room's lights (grouped by room), speakers and TVs together. Move it up or down like any other room, so it can sit at the top. Its **Whole-house scenes** show on the home screen and on Scenes and Lights in every room; a room's own scenes only show in that room.
- **Listen in this room**: On / Off per room (and for Whole House), so Listen only shows where there are speakers. Rooms not set yet show it only if they have speakers under Listen.
- **Music**: shows whether Music Assistant and Spotify are linked, with a Link / Open button. Music Assistant's server address and login go into Home Assistant's Music Assistant integration (Settings → Devices & services → Add integration → Music Assistant, e.g. `http://<server-ip>:8095`), not into the dash.
- **Listen**: choose whether Listen opens on Music Assistant or Spotify. Music Assistant goes through Home Assistant's Music Assistant integration (which holds the Music Assistant login); its speakers are found by themselves. Spotify uses Home Assistant's Spotify integration or SpotifyPlus (HACS), no extra login. Nothing needs AR NSPanel Pro.
- **Watch sources**: "What would you like to watch?" Each source (Netflix, DStv…) has a name, a logo (pick one, or **Upload** your own: a plain background is taken off so only the logo shows), Name under logo or Logo only, and steps run in order: Turn on, Switch input, Open app, Wait. Turning on is skipped when the device is already on. The phone shows that source's remote straight away, while the steps run.
  - **The TV in this room** (top of a room's Watch sources), once for every source:
    - **Switched on by**: its IR button (a blaster's learned code, a button, or a player made in AR Smart IR), and **Switched off by**. A smart TV with an IR button is never switched on or off over the network.
    - **Its remote has** one power button, or separate On / Off codes. Choose separate only if they really are two different codes; it's the safest.
    - **Ready after**: how long the TV needs before it takes an input.
    - **How the dash knows it's on**: **Smart plug** (its power reading, on above 15 W or what you set), **Smart TV** (its media player, only watched and used for inputs; offline for a minute counts as off, unless you choose Can't say) or **Nothing** (the dash goes by what it last sent).
    - With a plug or smart TV, the power button is only sent when the TV needs it, is sent again if the TV didn't react, and the room goes off by itself when someone uses the TV's own remote. The dash learns how late the plug or TV reports, so a slow one never gets the button sent twice.
  - **Uses the TV**: No for a source that is sound only: the TV stays off, or goes off.
  - **Power button of** The TV / Another device: under each power button step, so a decoder's button isn't mistaken for the TV's. Worked out from its name; change it if it's wrong. **Switched off by**: the same button, another one, or nothing.
  - **Flow preview**: what a tap really sends, from off, with the TV already on, and at power off.
  - Media players made by AR Smart IR, its Builder or SmartIR only send IR, so their own on / off in Home Assistant is a guess and is never used (a power sensor set on them is).
- **Who's home**: Off / Show, then the people (or phones: device trackers such as the Home Assistant app) to show under the clock (photo in colour with a green dot when home; greyed with Away or the zone name when not).
- **Solar (in Utilities)**: Off, Dash view (the dash's own solar flow and today's totals) or Energy Flow Card (your HACS Energy Flow Card, sized for the phone). Pick the sensors once for either; leave out what you don't have.
- **Whole home**: Cameras, Alarm, **Garage doors**, Utilities (pumps, geysers, sensors…) and the Weather shown on the home screen.
- **Top right** (under the settings corner): temperature or humidity (your weather, a temperature sensor, a humidity sensor shown as %, or an aircon's room temperature), sunrise & sunset (Off / Show) and motion (Off / Show). Motion shows each room, one under the other, only while its presence / motion sensor sees someone. Their size: Gear → Look → Top right size (100–150%, anyone, every phone).
- **Presence / motion sensor** (each room): the room's occupancy, presence or motion sensor(s), for the motion shown top right.
- **Garage doors**: garage doors and gates (covers), or a relay / button wired to the motor. Shown on the Whole House home screen with Open and Close. Optional per door: an open/closed sensor (e.g. a door contact) so the dash shows whether it's open.
- **Names**: the dash's own name for any device (lights, aircons, speakers, TVs, shades, scenes, garage doors…). Leave empty for the Home Assistant name. Every phone shows it.
- **RTSP cameras**: cameras that aren't in Home Assistant, by their RTSP address. Home Assistant turns them into live video for the phones; only admins ever see the address (it has the camera's password in it).
- **Copy from an AR NSPanel Pro panel** (only shown when AR NSPanel Pro is installed): takes the rooms, devices, lamp types and background from a panel's Device Setup in one go. Check it, then Save.
- **Save for everyone**: every phone shows the new setup.

## Timers and your own scenes

Anyone who uses a home can make these on their phone, no admin needed. They only ever use that home's own lights, aircons, curtains, speakers and utilities (the devices set up in Setup). Locks, garage doors and anything else are never offered, and Home Assistant checks every save again.

- **Timers** (home button): **New timer**, choose devices, then add as many times as you like. Each time switches them **on / open** or **off / close**, at a **time**, at **sunrise** or at **sunset** (earlier or later in 15-minute steps), on every day or only some days. Example: on 15 min before sunset every day, off at 23:00 on weekdays, off at 00:30 on weekends. The switch on each timer turns it on or off; "Turn on now / Turn off now" tries the devices.
- **Scenes** (home button): the room's scenes as before, then **Your scenes**: **New scene**, choose devices and how each should be (on / off and brightness, open / closed and how far, aircon mode and temperature). **Copy how they are now** takes the devices as they are; **Try it** sets them without saving; **Save scene** asks for the name. Tap a scene to run it; the pencil changes it.

They are ordinary Home Assistant automations and scenes, so they also show in Settings › Automations & scenes. The dash only lists and changes the ones it made. Needs `automation: !include automations.yaml` and `scene: !include scenes.yaml` in `configuration.yaml` (there by default).

Coming from **Auto & Scenes**: its timers and scenes show in the first home here. Remove the Auto & Scenes integration (Settings › Devices & services) so there is one place; what it made keeps working.

**Keeping them from the kids:** Gear › Setup › **Who sees Timers & Scenes** is a drop-down of everyone who logs in (admins are listed, but always see both). Choose a person, switch Timers and / or Scenes off for them and they don't see them at all; everyone else still does. Each kid needs their own Home Assistant login that isn't an administrator.

## More than one home

One Home Assistant can run several homes on one property, e.g. a main house and a cottage. Gear › Setup › **Homes**: **Add a home**, name it, and tick **who can use it** (none ticked: everyone; admins always can). Each home has its own rooms, Whole House, cameras, alarm, garage, utilities, weather, timers and scenes. Icons, look and names are shared.

- Someone with one home never sees the others: the dash is just their home.
- Someone with more taps the room name at the top: **Homes & rooms** shows the homes, then that home's rooms. The home's name shows above the room name.
- Setup sets up the home that's open; "Open this home to set it up" switches.
- Your existing setup is the first home. It can be renamed, not removed. Removing another home removes its rooms, timers and scenes.

## Using it on a phone

Open the Home Assistant app → sidebar → **4C Dash** (Settings → Profile can hide the other sidebar items, or make it the app's default page). The ☰ button top left opens Home Assistant's own menu.

- **Home**: clock, date and weather, the room's buttons three across, Room Off (not on Whole House). Tap the room name to switch rooms.
- **Lights**: slide along a light to dim it, tap it for on/off; All on and All off above, **Scenes** opens the room's scenes as pictures over the lights, the pencil renames. In Whole House the lights are under their rooms, each room with its own on/off switch. **Rename** gives lights the dash's own names (every phone; empty goes back to Home Assistant's name); hold a light there and drag it to move it up or down.
- **Comfort**: a dial with − and +, modes and fan speeds.
- **Listen**: works like the panels. Music Assistant: now playing, speakers (tap one to join or leave the group), Favourites, Playlists, Artists, Radio and Search; open a playlist to play it or one song. Spotify: your playlists, Liked songs, Search, and which speaker plays.
- **Watch**: tap a source and its remote opens at once, with a bar at the top while the devices come up (tap it for the steps). The room's other sources are along the top, one tap away; the red button switches everything off. If the TV is off when it shouldn't be, the phone says so, with **Switch it on**. **No picture?** sends the power button or the input again. While something is on, the room's home screen has a bar with it, the volume and off.
- **Shades**: up/stop/down and position. **Scenes**, **Security** (arm/disarm; a keypad when the alarm needs a code), **Cameras** (all live as soon as you open them; tap one for full screen, swipe sideways for the next; Home Assistant cameras and RTSP cameras), **Utilities**.
- Gear → 12 taps left of the ✕ → **Icons**: change the home buttons' icons for the whole home: every phone shows the new icon straight away (by category, or **Upload** your own: a plain background is taken off; icons uploaded in AR Lighting Scenes show too). Gear → **Look**: Rings or Icons only (the same on every phone), and the background (or **Upload photo**; each phone has its own). Gear → 12 taps left of the ✕ → **Look** → **Your logo** (admins): switch on **Show your logo**, pick your company logo (a plain background is taken off), and it shows small at the bottom right of the home screen on every phone. Small, Medium or Large; **White** makes a dark logo readable on the dark dash. Uploaded logos, icons and backgrounds are kept in Home Assistant's config folder (`ar_4c_dash/`), so updates keep them.

Icons are the same on every phone. Look and background are saved with each person's Home Assistant login, so they follow them to every phone. The room is kept on each phone or panel: a panel in the master bedroom stays on the master bedroom, whatever room another device on the same login picks.

## Also as a card

`type: custom:ar-4c-dash` shows the same dash on any dashboard (best on a Panel view).

## Changes

- **8.0.0**: **Watch works like Control4 / Savant, and knows whether the TV is on.**
  - **One TV per room** (Setup › a room › Watch sources › **The TV in this room**): switched on and off by its IR button, and watched by a smart plug, its media player, or nothing. Every source uses it. A smart TV with an IR button is no longer switched on or off over the network as well.
  - **Changing source** leaves the TV on and only changes the input; a decoder the next source doesn't use goes off. A slow plug or TV no longer causes a second press, a press the TV missed is sent again, and switching the TV off with its own remote ends the room on every phone.
  - **Tap a source and its remote opens straight away** while the devices come up. The room's other sources are one tap away, **No picture?** sends the power or input again, and the home screen has a bar with what's on, volume and off.
  - **Setup:** Flow preview shows what each tap really sends. A source can be sound only (Uses the TV: No).
  - **Fixed:** a decoder on the same blaster as the TV wasn't switched off when you left it, or was switched off by its own power button when you came back; Switch input through a button entity wasn't sent when changing source; a TV made in AR Smart IR or its Builder was believed when it said it was on; what's on was forgotten when Home Assistant restarted; the alarm keypad's keys were squashed.
  - Restart Home Assistant after updating. In each room with an IR TV, open **The TV in this room** and check it.
- **1.7.26**: **Scrolling the lights no longer switches them.** A light switches only on a clean tap and dims only on a clearly sideways slide; any other movement is a scroll, also at the top or bottom of the list. Touching a list that is still gliding just stops it. Restart Home Assistant after updating.
- **1.7.25**: Watch sync also matches a source by name when the ids differ, and logs a warning (Settings > System > Logs) when a room or source on one side has no match on the other.
- **1.7.24**: **Watch is the same on the phone and the panel** (when AR NSPanel Pro is installed; without it nothing changes). Start CCTV on the phone and the panel's Watch page shows CCTV on, and the other way round, TV off included. Rooms are matched by name. **New timer / New scene**: while the editor is open, Back, Home and the room name are hidden, so the ✕ is the only way out and the page behind can no longer be left open. Restart Home Assistant after updating.
- **1.7.22**: **Lights come on at 100%** when switched on from the dash (one light, All on, or a room's switch in Whole House), whatever they were dimmed to before; the colour is kept. **New timer**: every room is a drop-down, and shows how many devices are chosen. **Scenes**: Save scene asks for the name in a pop-up, clearer Change picture button, and 15 new pictures (the first 12 are under Classic). Photo credits are at the bottom. Restart Home Assistant after updating.
- **1.7.21**: **Clear room names in Watch.** On Whole House each room is its own card with a big name at the top, and what is on there now next to it. Restart Home Assistant after updating.
- **1.7.20**: **The screen stays put.** Sliding up or down no longer moves the whole page or leaves a white bar at the bottom; only lists longer than the screen scroll. A long pull down on the home screen still refreshes. **Hidden menu stays hidden:** with Home Assistant menu on Hide, the phone app's swipe no longer opens the sidebar on the dash (hold the strip top left for 3 seconds). **Lights:** All on and All off always in view, with the scenes behind one Scenes button. Restart Home Assistant after updating.
- **1.7.19**: **Any integration can be the Watch remote, all from lists.** Remote › Choose now lists every device with buttons, whatever integration made it, your scripts, AR Smart IR / SmartIR code sets (with the arrows, OK and Menu when the set has them) and AR Smart IR Builder devices. Each button on the remote can also be any button, script, scene or switch in Home Assistant. Restart Home Assistant after updating.
- **1.7.18**: **Pick what you learned in AR Smart IR Builder.** A source's Remote can be the builder's media player, or your blaster with any device made in the builder: **Which IR device?** lists them, and each button has a drop-down of the buttons you learned, matched by name. Remote command steps list them too. The builder sends the code itself, with its repeats (Broadlink or Tasmota). Restart Home Assistant after updating.
- **1.7.17**: **IR / other works with any IR remote, not only a Broadlink.** Choosing it always shows the learned device and a code for each button: from a list for Broadlink, Tuya Local, LocalTuya and LocalTuya RC, otherwise type the names you learned them with. If a Watch button can't be sent, the phone says why. Restart Home Assistant after updating.
- **1.7.16**: **Learned Broadlink codes now send from the Watch page.** A Broadlink whose remote entity is off ignored every code without saying so: the dash switches it on first, and TV off no longer switches it off. If it's offline, the phone says so. Codes picked in Switch input / Open app steps are sent with their learned device. Buttons you didn't set in Setup find their code by name, and Setup has **Read codes again**. **Who sees Timers & Scenes** is a drop-down. Restart Home Assistant after updating.
- **1.7.15**: **Move lights.** Lights › Rename: hold a light (or its grip) and drag it up or down, rename what you like, then Done. Every phone shows the new order; Whole House keeps each room's lights under its room. Outside Rename, holding a light still opens its colours. **Utilities only on Whole House**: the button is out of the rooms (Setup › Utilities › Show in every room puts it back; without a Whole House room it shows everywhere, as before). **No Room Off on Whole House.** **Who sees Timers & Scenes** (Setup, admins): keep Timers and / or Scenes from chosen people, e.g. the kids; the buttons and scene chips are gone on their phone and Home Assistant refuses them there too. Restart Home Assistant after updating.
- **1.7.14**: **Broadlink remotes work on the Watch page.** With a Broadlink as a source's remote (IR / other), Setup now asks which learned device it controls and which learned code goes with each button (matched by name, change any that are wrong). If a button can't be sent, the phone says why.
- **1.6.27**: When an RTSP camera's live video can't start, the message now says exactly why, and the picture refreshes about once a second meanwhile.
- **1.6.26**: **RTSP cameras live again.** Opening an RTSP camera no longer asks for pictures while its live stream is starting, the stream gets several tries and up to 40 seconds to start (Hikvision can be slow), and if it still can't play the message now says why.
- **1.6.25**: **Live cameras for H.265.** A camera whose video the phone can't play (most often H.265) now plays live as Home Assistant's picture stream (MJPEG) instead of standing still on a picture; H.265 is spotted straight away. Restart Home Assistant after updating.
- **1.6.24**: **Hide the Home Assistant menu button.** Settings › Home Assistant menu: Show or Hide, the same on every phone. Hidden, the ☰ button is gone and the room name keeps its place; press and hold the thin strip above the room name for 3 seconds to open Home Assistant's sidebar (a ring fills while you hold). **Weather card.** Tap the date and weather line under the clock: now (feels like, high and low, rain, humidity, wind), the next 12 hours and the next 7 days, from the weather entity in Setup. Restart Home Assistant after updating.
- **1.6.23**: **Live camera view fixed.** Opening a camera starts live video again: WebRTC now counts only once a picture really shows, and if it doesn't within a few seconds the dash switches to HLS ("Connecting another way…") and remembers that camera for next time. Restart Home Assistant after updating.
- **1.6.22**: **Scenes are pictures.** Each scene is a photo tile with a white icon: pick one of 12 pictures or your own photo, and one of 20 icons. Making a scene is one screen: every room with its devices, each set to On, Off or left out, with ideas to start from (Movie night, Good morning, Dinner, Good night, Away, Romantic), Copy how it is now and Everything off. **Spotify room by room.** In a room, Listen › Spotify plays on that room's own amp (found by name, or chosen in Setup under the room), with Bring it here and Play along when music is on elsewhere; Whole House shows every speaker by room, with All rooms. **Cameras start faster.** The Cameras page shows quick, smaller pictures; tap one for live video, which uses Home Assistant's WebRTC where the camera has it (HLS otherwise). The picture stays until the video really shows, so live view no longer goes black; a camera the phone can't play (often H.265) says so. **Comfort:** each aircon has a card, the dial shows just the set temperature, Off sits with the modes, and aircons and fans can be renamed. **Solar:** a clearer page with what's happening in words, a bigger flow, a battery card, today's totals and Self-powered today. Restart Home Assistant after updating.
- **1.6.18**: **Watch is per room.** Each phone or panel keeps its own room: one login on several devices no longer drags them all to the room picked last, so Watch in the master bedroom opens the master bedroom, not the Lounge's DSTV. Whole House › Watch always asks what to watch, with what's on marked **On now**, rather than jumping into the first room that's playing. A source that shares a device with something on in another room (one DSTV decoder, one amp) says **On in Lounge**; it still starts in this room. Each room's start runs on its own: starting a source in one room no longer cancels another room's start. The home screen's Watch button lights for this room's own source, not a shared TV playing elsewhere. Restart Home Assistant after updating.
- **1.6.13**: **Power is set in each Watch source**: open a source in Setup and, under its steps, **Power for <source>** lists every device it switches on with a **TV off** switch and a **Change source** switch. The room-level table is gone (what you set there carries over until you change it). "When leaving <source>" (optional steps) stays below it.
- **1.6.12**: **Devices and power** is now a clear table under each room's Watch sources, like the preview: every device with a **TV off** switch and a **Change** switch (change source), always shown. Inside a source, "When leaving this source" says where the switches are.
- **1.6.11**: **Watch works like Control4 / Savant.** Setup › a room › **Devices and power**: every device the room's sources switch on, with **Off at TV off** and **Off on change** (both on as standard). Changing source switches off what the new source doesn't use (or stops its playback if you keep it on); what both use (TV, amp) stays on and only changes input. Each source can have **When leaving this source** steps (e.g. a scene to put the lights back). Copying from a panel brings the room's power settings too.
- **1.6.8**: **Gear always shows** top right (no more 10 hidden taps). The gear opens **Look** only: buttons and background. **12 quick taps just left of the ✕** in Settings unlock **Icons**, **Setup** and **Show your logo**. Settings locks again every time it's opened from the gear.
- **1.6.5**: **Light colour**: hold a light that can change colour (a small colour dot by its name) and a colour sheet slides up: a colour wheel and White (warm to cool) for RGB lights, just White for white-tone lights, a brightness bar and quick colours (Warm, Daylight, Red, Orange, Pink, Purple, Blue, Green). The lamp and the card follow the colour as you drag. Tap still switches, slide still dims; plain dimmers and unavailable lights don't open it. Tap outside the sheet to close it.
- **1.6.4**: **Unavailable lights grey out**: a light (or switch) on the Lights page that Home Assistant can't reach is greyed out, says Unavailable · Offline, and can't be switched or dimmed. All on, All off, Room Off and the room switches on Whole House leave it out.
- **1.6.3**: **Fans under Comfort**: in Setup, Comfort › Add still lists the aircons, with an optional **Show switches & fans** button underneath. Pick a fan (or heater) that's only a switch and it shows on the room's Comfort page under the aircon as an on/off card; a real fan entity also gets Low / Medium / High. The Comfort button lights up when one is on.
- **1.6.2**: **Your logo** (admins): Gear › Look › Your logo › Show your logo asks for a picture, takes its plain background off and shows it small, bottom right of the home screen (next to Room Off), on every phone and in every home. Small / Medium / Large, and White for a dark logo. Off by default.
- **1.6.1**: A Timers set of icons in Gear › Icons: stopwatch, alarm clock, hourglass, clock, sunrise and night timers, schedule, plug timer and a 3D Timers badge.
- **1.6.0**: **Timers** and **your own scenes** on the dash (from Auto & Scenes, now built in: no sidebar item). **More than one home** on one Home Assistant, each with its own rooms, devices, cameras, timers and scenes, and its own people. Restart Home Assistant after updating.

- **1.5.1**: The Utilities choice in Setup is now one switch, "3D view". On gives the 3D icons, off gives the plain list as before.
- **1.5.0**: Utilities can be a 3D slider. In Setup, under Utilities, switch on "3D view" and put each switch into Pool, Irrigation, Geysers or Other. The page then opens on the section icons, which swipe round without an end; tap one for its switches. Each section icon can be changed or replaced with your own picture (background removed, icon only) in Settings, Icons. "List" stays the default, so nothing changes until you choose the slider. Restart Home Assistant after updating.
- **1.4.2**: Same as 1.4.0, new version number.

- **1.4.0**: Top right of the home screen, beside the clock: temperature or humidity, sunrise & sunset, and motion (each room with someone moving, one under the other; nothing when nobody is). Each room can have a presence / motion sensor. Look → Top right size makes them bigger (every phone).

- **1.3.9**: Cameras play live as soon as you open them; tap one for full screen, swipe sideways (or the arrows) for the next. Streams keep playing while other things in the house change, and stop when you leave Cameras.

- **1.3.8**: Always live: the dash could stop updating (lights, who's home, everything) until the page was reloaded, after a touch whose lift it missed. It now catches up by itself, and redraws when you come back to the app. The "slide a light to dim it" line is gone from the Lights page.

- **1.3.7**: Spotify speakers can be renamed on the dash (Listen → Spotify → Rename): some amps give Spotify a code instead of a name. Play here moves the music to a speaker so you can hear which one it is. Every phone shows the names.

- **1.3.6**: Whole House curtains/blinds are grouped by room, with open / close for each room. Rings or Icons only now applies to every phone (the background stays each phone's own).

- **1.3.5**: Garage doors on the Whole House home screen (open / close, optional open/closed sensor). Names in Setup for every device. Utilities: all switches in one card, Solar on its own tab; the Energy Flow Card no longer rebuilds (looked like a reload) when something else changes. Watch logos keep to their size (a single source no longer shows huge).

- **1.3.4**: Full screen on a phone: the top bar (menu, back, home) sits below the phone's status bar so it can be tapped, and Room Off stays above the gesture bar.

- **1.3.3**: Who's home can also show device trackers (e.g. the Home Assistant app on a phone), not only people.

- **1.3.2**: Listen On / Off per room. Setup shows whether Music Assistant and Spotify are linked, with a button to link them in Home Assistant.

- **1.3.1**: 4C Dash is a real dashboard now (Settings → Dashboards): rename it per customer and set it as the default. Fixes: the dash sometimes didn't load when opened straight from a link, and didn't open on a fresh install before any rooms were set up. Who's home shows only the people you add (it no longer fills in everyone).

- **1.3.0**: Solar in Utilities: the dash's own solar view or your Energy Flow Card. Who's home under the clock (optional). Whole-house scenes on the home screen and in every room. Upload your own icons and background photos (no AR NSPanel Pro or AR Lighting Scenes needed). Spotify also works with SpotifyPlus.

- **1.2.1**: Whole House Lights are grouped by room, each room with an on/off switch. Rename lights on the dash. Watch: logos without a tile, the name under the logo or logo only, upload your own logo with the background taken off; Whole House shows every room's sources. The settings gear is hidden: tap the top-right corner 10 times to show it for 20 seconds.

- **1.2.0**: Listen and Watch now work like AR NSPanel Pro. Listen: Music Assistant (speakers and grouping, favourites, playlists, artists, radio, search) or Spotify (playlists, liked songs, search, choosing the speaker). Watch: sources with start-up steps, then a remote with volume; sources are set up in Setup and copied from a panel too. Whole House is now a room you can add and move anywhere in the room order.

- **1.1.0**: The home buttons sit right under the clock. Icons are for the whole home: change one on a phone and every phone updates straight away (Setup changes too). Cameras: tap one for live video; RTSP cameras can be added in Setup (Home Assistant's Stream integration makes the video; needs `stream`, part of default_config).

- **1.0.1**: No more glitching. The dash only redraws when one of its own devices changes (it was redrawing for every change anywhere in Home Assistant, many times a second), never while a finger is on the screen, and the settings sheet slides in only when it opens. Camera pictures refresh on their own timer instead of reloading with every redraw.
- **1.0.0**: First version.

## Live video for RTSP cameras (1.7.9)

RTSP cameras now play through **go2rtc**, the same engine the WebRTC Camera card uses: WebRTC first (well under a second behind), then MSE over Home Assistant's own connection (about a second behind, works through Nabu Casa). Home Assistant's HLS stream (4-10 s behind, slow to start) is used only when no go2rtc is found.

go2rtc is found automatically, in this order: the WebRTC Camera integration's server, `http://localhost:1984` (go2rtc add-on), `http://localhost:11984` (the go2rtc built into Home Assistant 2024.11+). The camera's RTSP address and password stay in Home Assistant: the phone only asks for camera number N, and every phone shares one connection to the camera. Snapshots come from go2rtc too.

For the quickest start set the camera's stream to **H.264** with an I-frame (keyframe) interval of 1-2 s (e.g. GOP = frame rate). H.265 cameras play by MSE on browsers that can decode H.265.

## Photo credits

Scene photographs, free to use (Unsplash and Pexels), by way of the elementary OS wallpapers collection: Jetty (unsplash.com/photos/ces8_Bo7bhQ), Waves (Ai2TRdvI6gM), Fern (_1UF_3TlKcQ), First light by Luca Bravo (4yta6mU66dE), Night peak (pexels.com/photo/2440024), Canyon by Ashim D'Silva (WeYamle9fDM), Mist by Carmine De Fazio (3ytjETpQMNY), Deck by Jonas Nilsson Lee, Sand by David Emrich (A9mr3TPoj0k), Dahlia by Tj Holowaychuk (iGrsa9rL11o). Warm glow, Walnut, Chandelier, Lit steps and Morning light were rendered for this dash.
