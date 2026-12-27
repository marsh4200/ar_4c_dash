<p align="center">
  <img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/hero.jpg" alt="AR 4C Dash on three phones: lights, the home screen and the TV remote">
</p>

<p align="center">
  <a href="https://hacs.xyz"><img src="https://img.shields.io/badge/HACS-Custom-41BDF5?style=for-the-badge" alt="HACS custom repository"></a>
  <img src="https://img.shields.io/github/manifest-json/v/marsh4200/ar_4c_dash?filename=custom_components%2Far_4c_dash%2Fmanifest.json&style=for-the-badge&label=Version&color=E3BF87" alt="Version">
  <img src="https://img.shields.io/badge/Home%20Assistant-2024.7%2B-18BCF2?style=for-the-badge&logo=homeassistant&logoColor=white" alt="Home Assistant 2024.7 or newer">
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#set-it-up">Set it up</a> ·
  <a href="#watch-a-tv-that-just-works">Watch</a> ·
  <a href="#full-guide">Full guide</a> ·
  <a href="#something-not-right">Help</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

**AR 4C Dash turns the Home Assistant app into a finished home controller.** Install it, choose your rooms, and everyone in the house gets the same clean dashboard on their own phone. No YAML, no extra app, no cloud account. It uses Home Assistant's own login, so it works at home and away.

## See it

<table>
<tr>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/home.webp" width="240" alt="Home screen"><br><b>Home</b><br>Your room at a glance</td>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/lights.webp" width="240" alt="Lights page"><br><b>Lights</b><br>Slide to dim, hold for colour</td>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/climate.webp" width="240" alt="Comfort page"><br><b>Comfort</b><br>A proper dial for every aircon</td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/scenes.webp" width="240" alt="Scenes page"><br><b>Scenes</b><br>Picture tiles, and scenes people make themselves</td>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/utilities.webp" width="240" alt="Solar page"><br><b>Solar</b><br>What the sun, battery and grid are doing now</td>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/look.webp" width="240" alt="Look settings"><br><b>Your look</b><br>Built-in backgrounds, or your own photo</td>
</tr>
</table>

## What you get

| Page | What it does |
|---|---|
| **Lights** | Dimming, colour, All on / All off, and a real picture of each lamp type |
| **Comfort** | Aircons, fans and heaters |
| **Watch** | One tap per source, then a full remote. It knows whether the TV is on |
| **Listen** | Music Assistant and Spotify, with speaker groups |
| **Shades and garage** | Curtains, blinds, garage doors and gates |
| **Cameras** | Live Home Assistant and RTSP cameras. Swipe between them full screen |
| **Security** | Arm and disarm, with a keypad when the alarm needs a code |
| **Solar and utilities** | Your house in 3D with the live energy flow, your own weather and today's totals; pool, geysers, irrigation and borehole as plain buttons or in 3D |
| **Timers and scenes** | Anyone can make them on their phone, no admin needed |
| **Homes and people** | Several homes on one Home Assistant, each with its own people. Choose which rooms and pages each person sees |
| **Your brand** | Your logo on the home screen, your own icons and backgrounds |

## Install

[![Open this repository in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=marsh4200&repository=ar_4c_dash&category=integration)

1. **Add it to HACS.** Use the button above, or HACS → ⋮ → **Custom repositories** → `https://github.com/marsh4200/ar_4c_dash`, category **Integration**. Download **AR 4C Dash** and restart Home Assistant.
2. **Add the integration.** Settings → Devices & services → Add integration → **AR 4C Dash**.

   [![Add the integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=ar_4c_dash)
3. **Open it.** In the Home Assistant app, choose **4C Dash** in the sidebar.

To open it first every time, go to Settings → Dashboards → **4C Dash** → ⋮ → **Set as default**. You can rename it there too, for example "Smith Residence".

## Set it up

You set it up once, as an admin, and every phone follows.

1. Tap the **gear**, then tap **12 times quickly** just left of the **✕**. **Setup** appears. Guests never see it.
2. Tap **Add room** and choose the room's lights, aircons, speakers, TVs and curtains.
3. Add **Whole House** if you want everything on one page.
4. Tap **Save for everyone**.

## Watch: a TV that just works

<table>
<tr>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/pick.webp" width="240" alt="Choosing a source"><br><b>Pick</b><br>What would you like to watch?</td>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/starting.webp" width="240" alt="Devices starting up"><br><b>Go</b><br>The remote opens while the devices come up</td>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/remote.webp" width="240" alt="The remote"><br><b>Watch</b><br>Remote, volume and every other source</td>
</tr>
</table>

IR switches on almost any TV, but it can't tell you whether the TV heard it. AR 4C Dash lets IR do the switching and something else do the watching.

| How the dash knows the TV is on | Best for |
|---|---|
| **Smart plug** with power readings | Any TV |
| **Smart TV** media player. It is only watched, never used for power | TVs already in Home Assistant |
| **Nothing** | It goes by what it last sent, and the phone asks if the TV is off |

With a smart plug or smart TV, you get this:

- **Change source and the TV stays on.** Only the input changes, and a decoder you've left switches off.
- **Power is only sent when it's needed**, so an on / off button never switches the TV off by mistake.
- **It checks before it presses.** If the TV missed a press, on or off, it is sent again.
- **The TV's own remote is fine to use.** Switch the TV off by hand and every phone catches up.

<table>
<tr>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/setup.webp" width="240" alt="The TV in this room"><br><b>One TV per room</b><br>Set it once and every source uses it</td>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/flow.webp" width="240" alt="Flow preview"><br><b>Flow preview</b><br>See what a tap will send, before you try it</td>
<td align="center" valign="top" width="33%"><img src="https://raw.githubusercontent.com/marsh4200/ar_4c_dash/main/docs/images/whole.webp" width="240" alt="Whole House Watch page"><br><b>Whole House</b><br>Every TV in the house on one page</td>
</tr>
</table>

**To set it up:** Setup → your room → **Watch sources** → **The TV in this room**. Choose the power button, choose how the dash knows it's on, then add your sources.

## Works with

Everything here is optional. The dash uses what you already have.

| Type | Supported |
|---|---|
| **IR and RF** | Broadlink, Tuya Local, LocalTuya, AR Smart IR, AR Smart IR Builder, SmartIR |
| **TV remotes** | Apple TV, Android TV, Roku, ADB |
| **Music** | Music Assistant, Spotify, SpotifyPlus |
| **Cameras** | Home Assistant cameras, RTSP, go2rtc, WebRTC Camera |
| **Wall panels** | AR NSPanel Pro: copy a panel's setup, and see the same Watch source on both |

## Full guide

<details>
<summary><b>Every setting in Setup</b></summary>

Open 4C Dash → tap the **gear** top right → Settings opens on **Look** → tap **12 times quickly** just left of the **✕** → **Icons** and **Setup** appear → **Setup**. (Guests only ever see Look; it locks again each time Settings is opened.)

- **Add room**, name it, and add what is in it: Lights (lights and switches), Comfort (climate), Listen and Watch (media players), Shades (covers), Scenes (scenes and scripts). Tap a device to remove it; Move up / Move down sets the room order.
- **Whole House room**: add it with the Whole House chip. It shows every room's lights (grouped by room), speakers and TVs together. Move it up or down like any other room, so it can sit at the top. Its **Whole-house scenes** show on the home screen and on Scenes and Lights in every room; a room's own scenes only show in that room.
- **Listen in this room**: On / Off per room (and for Whole House), so Listen only shows where there are speakers. Rooms not set yet show it only if they have speakers under Listen.
- **Music**: shows whether Music Assistant and Spotify are linked, with a Link / Open button. Music Assistant's server address and login go into Home Assistant's Music Assistant integration (Settings → Devices & services → Add integration → Music Assistant, e.g. `http://<server-ip>:8095`), not into the dash.
- **Listen**: choose whether Listen opens on Music Assistant or Spotify. Music Assistant goes through Home Assistant's Music Assistant integration (which holds the Music Assistant login); its speakers are found by themselves. Spotify uses Home Assistant's Spotify integration or SpotifyPlus (HACS), no extra login. Nothing needs AR NSPanel Pro.
- **Watch sources**: "What would you like to watch?" Each source (Netflix, DStv…) has a name, a logo (pick one, or **Upload** your own: a plain background is taken off so only the logo shows), Name under logo or Logo only, and steps run in order: Turn on, Switch input, Open app, Wait. Turning on is skipped when the device is already on. The phone shows that source's remote straight away, while the steps run.
  - **Info, Exit, Record, Play and Pause** (a DStv decoder has them all) are in a row under the numbers. Each one shows once it has a code; Play and Pause show apart when the decoder has a code for both. Codes named Info, i, Exit, Record, Rec, Play and Pause are found by themselves. An Android TV and a Roku have Info of their own; the others can be given a button in **Buttons and numbers**.
  - **Any button from any device.** Up, OK, the numbers, volume up / down / mute, and what switches the TV on and off don't have to be the same device or blaster. Choose **From another device…** and pick from everything in Home Assistant: codes learned on any blaster, AR Smart IR Builder devices, pre-built code sets, media players, other remotes, buttons, scripts and scenes. Search by device and button, e.g. "soundbar up". The TV can be switched on by one blaster and off by another. On an Android TV, Apple TV or Roku remote, open **Buttons and numbers** to give single buttons to another device; the rest stay its own.
  - **Number keypad** (under a source's **Remote**): **On the remote** or **Hidden**. For an IR remote, open **Numbers, channels, Info, Record…** to see what each number, channel up / down, Info, Exit, Record, Play and Pause sends. Codes named 1, KEY_1, Num 1, Digit 1 or One, and CH+ or Channel Up, are found by themselves; or choose another code, button, script or scene, as for the other buttons. A number without a code is grey, and without any numbers there's no **123** button. Android TV (also over ADB) and Roku need nothing chosen. An Apple TV has no number buttons of its own, but gets the keypad once you give it another device's numbers.
  - **The TV in this room** (top of a room's Watch sources), once for every source:
    - **Switched on by**: its IR button (a blaster's learned code, a button, or a player made in AR Smart IR), and **Switched off by**. A smart TV with an IR button is never switched on or off over the network.
    - **Its remote has** one power button, or separate On / Off codes. Choose separate only if they really are two different codes; it's the safest.
    - **Ready after**: how long the TV needs before it takes an input.
    - **How the dash knows it's on**: **Smart plug** (its power reading, on above 15 W or what you set), **Smart TV** (its media player, only watched and used for inputs; offline for a minute counts as off, unless you choose Can't say) or **Nothing** (the dash goes by what it last sent).
    - With a plug or smart TV, the power button is only sent when the TV needs it, is sent again if the TV didn't react (on and off), and the room goes off by itself when someone uses the TV's own remote. The dash learns how late the plug or TV reports, so a slow one never gets the button sent twice.
  - **Uses the TV**: No for a source that is sound only: the TV stays off, or goes off.
  - **Power button of** The TV / Another device: under each power button step, so a decoder's button isn't mistaken for the TV's. Worked out from its name; change it if it's wrong. **Switched off by**: the same button, another one, or nothing.
  - **Flow preview**: what a tap really sends, from off, with the TV already on, and at power off.
  - Media players made by AR Smart IR, its Builder or SmartIR only send IR, so their own on / off in Home Assistant is a guess and is never used (a power sensor set on them is).
- **Who's home**: Off / Show, then the people (or phones: device trackers such as the Home Assistant app) to show under the clock (photo in colour with a green dot when home; greyed with Away or the zone name when not).
- **Solar (in Utilities)**: Off, 3D house (panels, inverter, battery and grid, under a sky that follows your weather and sunrise), Gold lines (the same as a light drawing), Classic (the round icons) or Energy Flow Card (your HACS Energy Flow Card, sized for the phone). A sensor for grid online / offline shows load-shedding on the picture. Pick the sensors once for all of them; leave out what you don't have.
- **Whole home**: Cameras, Alarm, **Garage doors**, Utilities (pumps, geysers, sensors…; a geyser can have a thermostat and a water temperature sensor; the page can be plain buttons, Sculpture, Gallery, Smoked glass or 3D icons, and each phone can pick its own in Settings › Look) and the Weather shown on the home screen.
- **Top right** (under the settings corner): temperature or humidity (your weather, a temperature sensor, a humidity sensor shown as %, or an aircon's room temperature), sunrise & sunset (Off / Show) and motion (Off / Show). Motion shows each room, one under the other, only while its presence / motion sensor sees someone. Their size: Gear → Look → Top right size (100–150%, anyone, every phone).
- **Presence / motion sensor** (each room): the room's occupancy, presence or motion sensor(s), for the motion shown top right.
- **Garage doors**: garage doors and gates (covers), or a relay / button wired to the motor. Shown on the Whole House home screen with Open and Close. Optional per door: an open/closed sensor (e.g. a door contact) so the dash shows whether it's open.
- **Names**: the dash's own name for any device (lights, aircons, speakers, TVs, shades, scenes, garage doors…). Leave empty for the Home Assistant name. Every phone shows it.
- **RTSP cameras**: cameras that aren't in Home Assistant, by their RTSP address. Home Assistant turns them into live video for the phones; only admins ever see the address (it has the camera's password in it).
- **Copy from an AR NSPanel Pro panel** (only shown when AR NSPanel Pro is installed): takes the rooms, devices, lamp types and background from a panel's Device Setup in one go. Check it, then Save.
- **Save for everyone**: every phone shows the new setup.

</details>

<details>
<summary><b>Using it on a phone</b></summary>

Open the Home Assistant app → sidebar → **4C Dash** (Settings → Profile can hide the other sidebar items, or make it the app's default page). The ☰ button top left opens Home Assistant's own menu.

- **Home**: clock, date and weather, the room's buttons three across, Room Off (not on Whole House). Tap the room name to switch rooms.
- **Lights**: slide along a light to dim it, tap it for on/off; All on and All off above, **Scenes** opens the room's scenes as pictures over the lights, the pencil renames. In Whole House the lights are under their rooms, each room with its own on/off switch. **Rename** gives lights the dash's own names (every phone; empty goes back to Home Assistant's name); hold a light there and drag it to move it up or down.
- **Comfort**: a dial with − and +, modes and fan speeds.
- **Listen**: works like the panels. Music Assistant: now playing, speakers (tap one to join or leave the group), Favourites, Playlists, Artists, Radio and Search; open a playlist to play it or one song. Spotify: your playlists, Liked songs, Search, and which speaker plays.
- **Watch**: tap a source and its remote opens at once, with a bar at the top while the devices come up (tap it for the steps). The room's other sources are along the top, one tap away; the red button switches everything off. If the TV is off when it shouldn't be, the phone says so, with **Switch it on**. **No picture?** sends the power button or the input again. While something is on, the room's home screen has a bar with it, the volume and off. **123** beside the arrows swaps them for a number keypad (with channel up / down when there are codes for them); tap the same spot for the arrows again.
- **Shades**: up/stop/down and position. **Scenes**, **Security** (arm/disarm; a keypad when the alarm needs a code), **Cameras** (all live as soon as you open them; tap one for full screen, swipe sideways for the next; Home Assistant cameras and RTSP cameras), **Utilities**.
- Gear → 12 taps left of the ✕ → **Icons**: change the home buttons' icons for the whole home: every phone shows the new icon straight away (by category, or **Upload** your own: a plain background is taken off; icons uploaded in AR Lighting Scenes show too). Gear → **Look**: Rings or Icons only (the same on every phone), and the background (or **Upload photo**; each phone has its own). Gear → 12 taps left of the ✕ → **Look** → **Your logo** (admins): switch on **Show your logo**, pick your company logo (a plain background is taken off), and it shows small at the bottom right of the home screen on every phone. Small, Medium or Large; **White** makes a dark logo readable on the dark dash. Uploaded logos, icons and backgrounds are kept in Home Assistant's config folder (`ar_4c_dash/`), so updates keep them.

Icons are the same on every phone. Look and background are saved with each person's Home Assistant login, so they follow them to every phone. The room is kept on each phone or panel: a panel in the master bedroom stays on the master bedroom, whatever room another device on the same login picks.

</details>

<details>
<summary><b>Timers and your own scenes</b></summary>

Anyone who uses a home can make these on their phone, no admin needed. They only ever use that home's own lights, aircons, curtains, speakers and utilities (the devices set up in Setup). Locks, garage doors and anything else are never offered, and Home Assistant checks every save again.

- **Timers** (home button): **New timer**, choose devices, then add as many times as you like. Each time switches them **on / open** or **off / close**, at a **time**, at **sunrise** or at **sunset** (earlier or later in 15-minute steps), on every day or only some days. Example: on 15 min before sunset every day, off at 23:00 on weekdays, off at 00:30 on weekends. The switch on each timer turns it on or off; "Turn on now / Turn off now" tries the devices.
- **Scenes** (home button): the room's scenes as before, then **Your scenes**: **New scene**, choose devices and how each should be (on / off and brightness, open / closed and how far, aircon mode and temperature). **Copy how they are now** takes the devices as they are; **Try it** sets them without saving; **Save scene** asks for the name. Tap a scene to run it; the pencil changes it.

They are ordinary Home Assistant automations and scenes, so they also show in Settings › Automations & scenes. The dash only lists and changes the ones it made. Needs `automation: !include automations.yaml` and `scene: !include scenes.yaml` in `configuration.yaml` (there by default).

Coming from **Auto & Scenes**: its timers and scenes show in the first home here. Remove the Auto & Scenes integration (Settings › Devices & services) so there is one place; what it made keeps working.

**Keeping them from the kids:** Gear › Setup › **Who sees what**. See below.

</details>

<details>
<summary><b>Who sees what: rooms and pages for each person</b></summary>

Everyone sees everything, until you change it for someone. Gear › Setup › **Who sees what** is a drop-down of everyone who logs in (admins are listed, but always see everything). Choose a person; it saves straight away and their phone follows.

- **Rooms:** **All rooms**, or **Only chosen rooms** and tap the ones they may see. The other rooms aren't on their dash at all, and their devices aren't offered in Timers, Scenes or Listen. A timer or scene that uses one of those rooms isn't shown to them.
- **Whole House** is one of the choices. With it, it only has the rooms chosen for them. Without it, they have no whole-house scenes or garage, and no utilities unless Utilities shows in every room.
- **Pages:** switch Timers, Scenes, Cameras, Security, Garage or Utilities off for them.
- A room you add later stays hidden from someone with **Only chosen rooms** until you choose it for them. Renaming or moving a room changes nothing.
- With several homes, rooms are chosen for the home that's open in Setup. Pages are the same in every home.

Each person needs their own Home Assistant login that isn't an administrator. This is about the 4C Dash: someone who can open other Home Assistant dashboards can still reach the devices there.

</details>

<details>
<summary><b>More than one home</b></summary>

One Home Assistant can run several homes on one property, e.g. a main house and a cottage. Gear › Setup › **Homes**: **Add a home**, name it, and tick **who can use it** (none ticked: everyone; admins always can). Each home has its own rooms, Whole House, cameras, alarm, garage, utilities, weather, timers and scenes. Icons, look and names are shared.

- Someone with one home never sees the others: the dash is just their home.
- Someone with more taps the room name at the top: **Homes & rooms** shows the homes, then that home's rooms. The home's name shows above the room name.
- Setup sets up the home that's open; "Open this home to set it up" switches.
- Your existing setup is the first home. It can be renamed, not removed. Removing another home removes its rooms, timers and scenes.

</details>

<details>
<summary><b>Live video for RTSP cameras</b></summary>

RTSP cameras play through **go2rtc**, the same engine the WebRTC Camera card uses: WebRTC first (well under a second behind), then MSE over Home Assistant's own connection (about a second behind, works through Nabu Casa). Home Assistant's HLS stream (4-10 s behind, slow to start) is used only when no go2rtc is found.

go2rtc is found automatically, in this order: the WebRTC Camera integration's server, `http://localhost:1984` (go2rtc add-on), `http://localhost:11984` (the go2rtc built into Home Assistant 2024.11+). The camera's RTSP address and password stay in Home Assistant: the phone only asks for camera number N, and every phone shares one connection to the camera. Snapshots come from go2rtc too.

For the quickest start set the camera's stream to **H.264** with an I-frame (keyframe) interval of 1-2 s (e.g. GOP = frame rate). H.265 cameras play by MSE on browsers that can decode H.265.

</details>

<details>
<summary><b>Use it as a card</b></summary>

`type: custom:ar-4c-dash` shows the same dash on any dashboard (best on a Panel view).

</details>

## Something not right?

| What you see | What to do |
|---|---|
| **4C Dash isn't in the sidebar** | Check that you added the integration as well as downloading it in HACS, and that you restarted |
| **An update doesn't show on a phone** | Restart Home Assistant, then close and reopen the app |
| **I can't find Setup** | Tap 12 times quickly just left of the ✕ in Settings, signed in as an admin |
| **The TV doesn't come on** | Open the source in Setup and look at **Flow preview**. It shows what is sent, and what is skipped and why |
| **On and off are the wrong way round** | A press was missed and nothing could tell. After TV off, tap **Still on**. To stop it happening, add a smart plug or smart TV under **How the dash knows it's on** |
| **TV off doesn't switch the TV off** | Check **Switched off by** in **The TV in this room** |
| **Watch takes too long to change the input** | Set a shorter **Ready after** time in **The TV in this room** |
| **The TV is on the wrong input** | Set a longer **Ready after** time for the TV |
| **The dash says the TV is on when it's off** | Raise **Counts as on**. Choose the plug's power sensor in watts, not its switch |
| **People can't save timers or scenes** | `configuration.yaml` needs `automation: !include automations.yaml` and `scene: !include scenes.yaml`. They are there by default |

Still stuck? [Open an issue](https://github.com/marsh4200/ar_4c_dash/issues) with your version, what you tapped and what happened. Lines from Settings → System → Logs that mention **4C Dash** help a lot.

## Credits

Made by [@marsh4200](https://github.com/marsh4200). The screenshots show a demo home.

<details>
<summary><b>Photo credits</b></summary>

Scene photographs, free to use (Unsplash and Pexels), by way of the elementary OS wallpapers collection: Jetty (unsplash.com/photos/ces8_Bo7bhQ), Waves (Ai2TRdvI6gM), Fern (_1UF_3TlKcQ), First light by Luca Bravo (4yta6mU66dE), Night peak (pexels.com/photo/2440024), Canyon by Ashim D'Silva (WeYamle9fDM), Mist by Carmine De Fazio (3ytjETpQMNY), Deck by Jonas Nilsson Lee, Sand by David Emrich (A9mr3TPoj0k), Dahlia by Tj Holowaychuk (iGrsa9rL11o). Warm glow, Walnut, Chandelier, Lit steps and Morning light were rendered for this dash.

</details>
