/* AR 4C Dash: the AR Smart Home Residence look as a phone dashboard.
 *
 * The "4C Dash" sidebar item (a Home Assistant panel, element ar-4c-dash-panel).
 * Open it in the Home Assistant app on a phone: HA's own login and remote
 * access, and it talks to HA directly. The rooms and devices are set up here
 * too (gear > Setup, admins) and kept by the integration (ar_4c_dash/config).
 * Each person's own choices (room, icons, button look, background) are saved
 * with their HA login, so they follow them to every phone.
 *
 * Also usable as a card on any dashboard: type: custom:ar-4c-dash
 */
(() => {
const VERSION = "8.5.2";
// weather: a small coloured picture for each of Home Assistant's conditions
const WXP = {
  sun: '<circle cx="12" cy="12" r="4.2" stroke="#f6c15b"/><path stroke="#f6c15b" d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7"/>',
  moon: '<path stroke="#c9d4ff" d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  part: '<circle cx="9" cy="9" r="3.3" stroke="#f6c15b"/><path stroke="#f6c15b" d="M9 2.8v1.4M3.2 9h1.4M4.9 4.9l1 1M13.1 4.9l-1 1"/><path stroke="#dfe6ee" d="M8 19h9.5a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 19z"/>',
  cloud: '<path stroke="#dfe6ee" d="M7 18.5h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.6A3.2 3.2 0 0 0 7 18.5z"/>',
  rain: '<path stroke="#dfe6ee" d="M7 15h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.6A3.2 3.2 0 0 0 7 15z"/><path stroke="#7fc6ff" d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
  pour: '<path stroke="#dfe6ee" d="M7 14h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.6A3.2 3.2 0 0 0 7 14z"/><path stroke="#7fc6ff" d="M8 16.5l-1.5 4M12 16.5l-1.5 4M16 16.5l-1.5 4M18.5 16.5l-1 2.5"/>',
  storm: '<path stroke="#dfe6ee" d="M7 14h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.6A3.2 3.2 0 0 0 7 14z"/><path stroke="#f6c15b" d="M12.5 14l-2 3.5h3l-2 3.5"/>',
  snow: '<path stroke="#dfe6ee" d="M7 14h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.6A3.2 3.2 0 0 0 7 14z"/><path stroke="#e8f4ff" d="M9 17.5v3M7.7 18.2l2.6 1.6M10.3 18.2l-2.6 1.6M15 17.5v3M13.7 18.2l2.6 1.6M16.3 18.2l-2.6 1.6"/>',
  fog: '<path stroke="#dfe6ee" d="M4 9h16M6 13h12M4 17h16"/>',
  wind: '<path stroke="#dfe6ee" d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/>',
};
const WXC = { sunny: ["sun", "Sunny"], "clear-night": ["moon", "Clear"], partlycloudy: ["part", "Partly cloudy"], cloudy: ["cloud", "Cloudy"], rainy: ["rain", "Rain"], pouring: ["pour", "Heavy rain"], lightning: ["storm", "Storms"], "lightning-rainy": ["storm", "Storms and rain"], snowy: ["snow", "Snow"], "snowy-rainy": ["snow", "Sleet"], hail: ["snow", "Hail"], fog: ["fog", "Fog"], windy: ["wind", "Windy"], "windy-variant": ["wind", "Windy"], exceptional: ["cloud", "Unusual weather"] };
const wxPic = (c, px) => '<svg viewBox="0 0 24 24" width="' + (px || 24) + '" height="' + (px || 24) + '" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (WXP[(WXC[c] || ["cloud"])[0]] || WXP.cloud) + "</svg>";
const wxName = (c) => (WXC[c] ? WXC[c][1] : String(c || "").replace(/-/g, " "));
// a Broadlink's remote keys: [key, name, the usual names of its learned code]
const IR_KEYS = [["up", "Up", ["up"]], ["down", "Down", ["down"]], ["left", "Left", ["left"]], ["right", "Right", ["right"]], ["ok", "OK", ["ok", "enter", "select", "okenter", "enterok", "okselect", "selectok", "center", "centre", "confirm"]], ["back", "Back", ["back", "return", "goback"]], ["home", "Home", ["home", "smarthub"]], ["menu", "Menu", ["menu", "mainmenu"]], ["rew", "Rewind", ["rewind", "rew", "fastrewind", "reverse", "skipback", "skipbackward", "previous"]], ["play", "Play / pause", ["playpause", "pauseplay", "play"]], ["ff", "Fast forward", ["fastforward", "ff", "forward", "fwd", "fastfwd", "skipforward", "next"]]];
// the number keypad: "1", "KEY_1", "Num 1", "Digit 1" and "One" are all 1; then channel up and down
// (the same names as IR_NAMES in watch.py)
const NUM_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((i) => ["n" + i, String(i), [String(i), ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][i]].concat(["num", "number", "numeric", "digit", "numpad", "kp"].map((p) => p + i))]);
const CH_KEYS = [["chup", "Channel up", ["up", "plus"]], ["chdn", "Channel down", ["down", "dn", "minus"]]].map((k) => [k[0], k[1], [].concat(...["channel", "ch", "chan", "program", "programme", "prog", "pr"].map((c) => k[2].map((d) => c + d)))]);
// under the numbers, for a decoder: Play and Pause apart, when it has both
const MORE_KEYS = [["info", "Info", ["info", "information", "i", "moreinfo", "programinfo", "programmeinfo"]], ["exit", "Exit", ["exit", "quit"]], ["rec", "Record", ["record", "rec", "recording", "mediarecord", "pvrrecord"]], ["pplay", "Play", ["play", "mediaplay"]], ["ppause", "Pause", ["pause", "mediapause"]]];
const PAD_KEYS = NUM_KEYS.concat(CH_KEYS, MORE_KEYS);
const ARROWS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6.5l3-3 3 3M9 17.5l3 3 3-3M6.5 9l-3 3 3 3M17.5 9l3 3-3 3"/><circle cx="12" cy="12" r="1.6"/></svg>';
// lists of codes that aren't a device a whole remote can be
const NOT_REMOTE = ["Streaming remotes", "Media players"];
// the volume buttons of an IR / RF device
const VOL_KEYS = [["vup", "Volume up", ["volumeup", "volup", "volumeplus"]], ["vdn", "Volume down", ["volumedown", "voldown", "voldn", "volumeminus"]], ["mute", "Mute", ["mute", "volumemute"]]];
// the learned codes that go with the remote's keys, by name: "Cursor Up", "KEY_UP" and "up" are all Up
// (cmds: [command, name])
const irMatch = (cmds, list) => {
  const flat = (x) => String(x).toLowerCase().replace(/\+/g, "plus").replace(/-\s*$/, "minus").replace(/[^a-z0-9]/g, ""); // "CH+" and "CH -"
  const bare = (x) => flat(x).replace(/^(key|btn|button|cursor|arrow|dpad|nav)+(?=.)/, "").replace(/(.)(key|btn|button|arrow)$/, "$1");
  const out = {};
  (list || IR_KEYS).forEach((k) => {
    for (const f of [flat, bare]) for (const n of k[2]) {
      const hit = cmds.filter((c) => f(c[1]) === n)[0];
      if (hit) { out[k[0]] = hit[0]; return; }
    }
  });
  return out;
};
const MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const SETUP_CATS = [["lights", "Lights"], ["climate", "Comfort"], ["music", "Listen"], ["watch", "Watch"], ["shades", "Shades"], ["scenes", "Scenes"], ["presence", "Presence / motion sensor"]];
const HOUSE_CATS = [["cameras", "Cameras"], ["security", "Alarm"], ["garage", "Garage doors"], ["utilities", "Utilities"]];
const HOUSE_KEYS = ["cameras", "security", "utilities", "garage"]; // whole home, the same in every room
const SOLAR_KEYS = [["solar_power", "Solar power"], ["grid_power", "Grid power (+ in, \u2212 out)"], ["battery_power", "Battery power (+ charging)"], ["battery_soc", "Battery %"], ["home_power", "Home use"], ["solar_daily", "Solar today"], ["grid_import_daily", "Grid in today"], ["grid_export_daily", "Grid out today"], ["home_daily", "Home today"], ["grid_online", "Grid online / offline"]];
// the solar page: "simple" is what older setups have saved for the dash's own view
const SO_MODES = [["simple", "3D house", "The house in 3D with its panels, inverter, battery and grid, under your own sky and weather"], ["lines", "Gold lines", "The same in fine gold lines, light on any phone"], ["classic", "Classic", "The four round icons with dots running between them"]];
// Home Assistant's weather, as the sky over the 3D house shows it
const SKY = { sunny: "sunny", "clear-night": "sunny", partlycloudy: "partlycloudy", cloudy: "cloudy", rainy: "rainy", pouring: "pouring", lightning: "lightning", "lightning-rainy": "storm", snowy: "snowy", "snowy-rainy": "sleet", hail: "pouring", fog: "fog", windy: "windy", "windy-variant": "windy", exceptional: "cloudy" };
const INVERTERS = [["default", "Other"], ["sunsynk", "Sunsynk"], ["deye", "Deye"], ["inverex", "Inverex"], ["solis_hybrid", "Solis"], ["goodwe_hybrid", "GoodWe"], ["growatt", "Growatt"], ["victron", "Victron"], ["solaredge", "SolarEdge"], ["fronius_gen24", "Fronius"], ["huawei_luna", "Huawei"]];
const PICK_DOM = { presence: ["binary_sensor", "input_boolean"], ptemp: ["sensor", "weather", "climate"], lights: ["light", "switch"], climate: ["climate"], music: ["media_player"], watch: ["media_player", "remote"], shades: ["cover"], scenes: ["scene", "script"], cameras: ["camera"], security: ["alarm_control_panel"], gset: ["climate", "water_heater", "number", "input_number"], gtemp: ["sensor", "climate", "water_heater"], utilities: ["climate", "switch", "input_boolean", "sensor", "binary_sensor", "fan", "light", "valve", "water_heater", "lock"], weather: ["weather"], solar: ["sensor"], gsensor: ["binary_sensor", "sensor", "input_boolean"], garage: ["cover", "switch", "button", "input_button", "lock"], people: ["person", "device_tracker"] };
const BASE = "/ar_4c_dash_static";
const PREF_KEY = "ar_4c_dash";
const DROP = '<svg viewBox="0 0 24 24"><path d="M12 3.5c3 3.6 5.5 6.9 5.5 10a5.5 5.5 0 0 1-11 0c0-3.1 2.5-6.4 5.5-10z"/></svg>';
const SUNUP = '<svg viewBox="0 0 24 24"><path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 6.5L12 4l2.5 2.5M4.5 13l1.6.9M19.5 13l-1.6.9"/></svg>';
const SUNDN = '<svg viewBox="0 0 24 24"><path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 5.5L12 8l2.5-2.5M4.5 13l1.6.9M19.5 13l-1.6.9"/></svg>';
const LINE = {
  timers: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.6M9.5 2.8h5M18.6 5.6l1.6 1.6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  sunup: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 6.5L12 4l2.5 2.5M4.5 13l1.6.9M19.5 13l-1.6.9"/>',
  sundn: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 5.5L12 8l2.5-2.5M4.5 13l1.6.9M19.5 13l-1.6.9"/>',
  garage: '<path d="M3 10.5L12 4l9 6.5V20H3z"/><path d="M6.5 20v-8h11v8M6.5 14.7h11M6.5 17.4h11"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  icons: '<circle cx="7.5" cy="7.5" r="3.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><path d="M7.5 13.5l4 6.5h-8z"/><circle cx="16.5" cy="16.5" r="3.5"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  rooms: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  lights: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  climate: '<path d="M10 4a2 2 0 0 1 4 0v9.3a4 4 0 1 1-4 0z"/><path d="M12 9v6.5"/><path d="M17.5 6h2.5M17.5 9.5h2.5"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  watch: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
  shades: '<path d="M4 3h16"/><path d="M5 3v11h14V3"/><path d="M5 6.5h14M5 10h14"/><path d="M12 14v3"/><circle cx="12" cy="18.5" r="1.5"/>',
  security: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  cameras: '<path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.5" r="3.5"/>',
  scenes: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  utilities: '<path d="M12 2.7 6.3 9a7 7 0 1 0 11.4 0z"/><path d="m12.5 10-2.5 4h4l-2.5 4"/>',
  fan: '<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4c-1-3.2-.4-6.4 2.4-6.4 2.4 0 2.6 3.4-1 6.6M13.6 12c3.2-1 6.4-.4 6.4 2.4 0 2.4-3.4 2.6-6.6-1M12 13.6c1 3.2.4 6.4-2.4 6.4-2.4 0-2.6-3.4 1-6.6M10.4 12c-3.2 1-6.4.4-6.4-2.4 0-2.4 3.4-2.6 6.6 1"/>',
  power: '<path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  chevl: '<path d="M15 5l-7 7 7 7"/>',
  lamp: '<path d="M8 3h8l3 8H5z"/><path d="M12 11v8M8 21h8"/>',
  curtain: '<path d="M3 4h18"/><path d="M5 4v16c2.5-2 3.5-7 3.5-16M19 4v16c-2.5-2-3.5-7-3.5-16"/>',
  acunit: '<rect x="3" y="5" width="18" height="8" rx="2"/><path d="M6 10h12M8 16c0 1.5-1 2-1 3.5M12 16v3.5M16 16c0 1.5 1 2 1 3.5"/>',
  speaker: '<rect x="6" y="3" width="12" height="18" rx="2.5"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="7.5" r="1"/>',
  plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0z"/><path d="M12 17v4"/>',
  coffee: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>',
  bath: '<path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z"/><path d="M6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2"/>',
  workout: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
  guests: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5 5.8"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19l8-8"/>',
  pool: '<path d="M3 17c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1"/><path d="M8 14V5a2 2 0 0 1 4 0M16 14V5a2 2 0 0 0-4 0M8 9h8"/>',
  sunrise: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 5v5M5 10l1.5 1.5M19 10l-1.5 1.5M9.5 7.5L12 5l2.5 2.5"/>',
  candle: '<path d="M9 10h6v11H9z"/><path d="M12 10V8M12 3c1.3 1.3 1.3 2.8 0 4-1.3-1.2-1.3-2.7 0-4z"/>',
  snow: '<path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  acauto: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  therm: '<path d="M10 4a2 2 0 0 1 4 0v9.3a4 4 0 1 1-4 0z"/><path d="M12 9v6.5"/>',
  chevr: '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M9 5H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12 9l6 6M18 9l-6 6"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  stop: '<rect x="8" y="8" width="8" height="8" rx="1.5"/>',
  open2: '<path d="M9 6l-6 6 6 6M3 12h8M15 6l6 6-6 6M21 12h-8"/>',
  close2: '<path d="M3 6l6 6-6 6M9 12H3M21 6l-6 6 6 6M15 12h6"/>',
  prev: '<path d="M19 6l-8 6 8 6zM7 6v12"/>',
  next: '<path d="M5 6l8 6-8 6zM17 6v12"/>',
  vol: '<path d="M4 10h3l5-4v12l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
  sparkle: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  movie: '<rect x="3" y="6" width="18" height="13" rx="1.5"/><path d="M3 10h18M7 6l2 4M12 6l2 4M17 6l2 4"/>',
  dinner: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 1-3 3.5-3 6v3h3v9"/>',
  relax: '<path d="M4 13h16v3a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M6 13V9a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M7 19v2M17 19v2"/>',
  party: '<path d="M4 20l5-14 9 9z"/><path d="M14 4l1 2M19 9l2-1M17 3l-1 3"/>',
  away: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  read: '<path d="M4 5c3-1 6-.5 8 1.5 2-2 5-2.5 8-1.5v14c-3-1-6-.5-8 1.5-2-2-5-2.5-8-1.5z"/><path d="M12 6.5v14"/>',
};
const PRESETS = {"villa": "villa.jpg", "cape": "cape.jpg", "sunset-sea": "sunset-sea.jpg", "mountains": "mountains.jpg", "forest-mist": "forest-mist.jpg", "dunes": "dunes.jpg", "stars": "stars.jpg", "aurora": "aurora.jpg", "city-night": "city-night.jpg", "lounge": "lounge.jpg", "marble-white": "marble-white.jpg", "marble-black": "marble-black.jpg", "slate": "slate.jpg", "concrete": "concrete.jpg", "steel": "steel.jpg", "walnut": "walnut.jpg", "oak": "oak.jpg", "leather": "leather.jpg", "linen": "linen.jpg", "colour-midnight": "colour-midnight.jpg", "colour-emerald": "colour-emerald.jpg", "colour-bordeaux": "colour-bordeaux.jpg", "colour-champagne": "colour-champagne.jpg", "colour-graphite": "colour-graphite.jpg", "colour-twilight": "colour-twilight.jpg", "colour-lagoon": "colour-lagoon.jpg", "colour-amber": "colour-amber.jpg", "sky-blue": "sky-blue.jpg", "sky-high": "sky-high.jpg", "sky-golden": "sky-golden.jpg", "sky-dawn": "sky-dawn.jpg", "sky-moon": "sky-moon.jpg"};
const BG_NAMES = { villa: "Villa at dusk", cape: "Cape dusk", "sunset-sea": "Sunset sea", mountains: "Misty mountains", "forest-mist": "Forest mist", dunes: "Desert dunes", stars: "Night sky", aurora: "Aurora", "city-night": "City lights", lounge: "Evening lounge", "marble-white": "White marble", "marble-black": "Black marble", slate: "Slate", concrete: "Concrete", steel: "Brushed steel", walnut: "Walnut", oak: "Oak", leather: "Leather", linen: "Linen", "colour-midnight": "Midnight blue", "colour-emerald": "Emerald", "colour-bordeaux": "Bordeaux", "colour-champagne": "Champagne silk", "colour-graphite": "Graphite silk", "colour-twilight": "Twilight", "colour-lagoon": "Lagoon", "colour-amber": "Amber glow", "sky-blue": "Blue sky", "sky-high": "High clouds", "sky-golden": "Golden hour", "sky-dawn": "Pastel dawn", "sky-moon": "Moonlit clouds" };
const TITLES = { garage: "Garage", lights: "Lights", climate: "Comfort", music: "Listen", watch: "Watch", shades: "Shades", cameras: "Cameras", utilities: "Utilities", security: "Security", scenes: "Scenes", timers: "Timers" };
const ORDER = ["lights", "climate", "music", "watch", "shades", "garage", "cameras", "utilities", "security", "scenes", "timers"];
// Utilities sections (3D slider): key, title, built-in icon, glow colour
const U_SECT = [["pool", "Pool", "r2_pool", "70,190,255"], ["irrigation", "Irrigation", "r2_irrigation", "96,214,120"], ["geyser", "Geysers", "r2_geyser", "255,138,64"], ["more", "Other", "r2_utilities", "250,204,80"]];
// the Utilities page: plain buttons, or one of the 3D designs. Setup picks one for the house;
// each phone can pick its own in Settings > Look
const U_MODES = [["list", "Plain buttons", "Every switch and reading on one page"], ["sculpt", "Sculpture", "One 3D piece per section, swipe between them"], ["gallery", "Gallery", "All the 3D pieces together, turn them round"], ["glass", "Smoked glass", "Dark glass panels that turn over to their switches"], ["icons", "3D icons", "The big round icons to swipe through"]];
// what a saved choice means: "slider" is the old "3D view" switch, now the sculptures
const uPage = (m) => (m === "slider" ? "sculpt" : U_MODES.some((x) => x[0] === m) ? m : "");
const U_TOG = ["switch", "light", "fan", "input_boolean", "water_heater", "climate"];
// where a utility goes when nothing has been sorted into sections yet: by its name
const uGuess = (n) => (/pool|\bspa\b|jacuzzi|hot ?tub/i.test(n) ? "pool" : /irrigat|sprinkl|\blawn|garden|flower ?bed|\bdrip/i.test(n) ? "irrigation" : /geyser|boiler|water ?heater|hot ?water/i.test(n) ? "geyser" : "more");
const uWave = (y) => "M-60 " + y + Array.from({ length: 13 }, (_, i) => "q15 " + (i % 2 ? 7 : -7) + " 30 0").join("");
// the fine drawings on the smoked glass; what has class mv or dr moves while something runs
const U_ART = {
  pool: (c) => '<defs><clipPath id="' + c + '"><circle cx="143" cy="140" r="78"/></clipPath></defs><circle cx="143" cy="140" r="78"/><g clip-path="url(#' + c + ')"><g class="mv">' + [140, 158, 176, 194].map((y) => '<path d="' + uWave(y) + '"/>').join("") + '</g></g><path d="M128 176V104a13 13 0 0 1 26 0M166 176V104a13 13 0 0 1 26 0M128 128h38M128 148h38"/>',
  irrigation: () => '<path d="M143 214V128M126 214h34"/>' + [24, 46, 68].map((x, i) => '<path class="dr" d="M143 126C' + (143 - x) + " " + (74 - i * 8) + " " + (143 - x * 1.5) + " " + (104 - i * 6) + " " + (143 - x * 1.55) + " 212M143 126C" + (143 + x) + " " + (74 - i * 8) + " " + (143 + x * 1.5) + " " + (104 - i * 6) + " " + (143 + x * 1.55) + ' 212"/>').join("") + '<path d="M30 214h226"/>',
  geyser: () => '<rect x="104" y="58" width="78" height="160" rx="39"/><path d="M104 92h78M104 184h78"/><path class="dr" d="M126 170c8-10-8-20 0-32s-8-20 0-30M143 170c8-10-8-20 0-32s-8-20 0-30M160 170c8-10-8-20 0-32s-8-20 0-30"/>',
  borehole: (c) => '<defs><clipPath id="' + c + '"><rect x="96" y="58" width="94" height="160" rx="8"/></clipPath></defs><rect x="96" y="58" width="94" height="160" rx="8"/><g clip-path="url(#' + c + ')"><g class="mv">' + [118, 136, 154, 172, 190, 208].map((y) => '<path d="' + uWave(y) + '"/>').join("") + '</g></g><path d="M58 218V84a14 14 0 0 1 14-14h24"/>',
  plain: () => '<circle cx="143" cy="138" r="78"/><circle cx="143" cy="138" r="62" class="dr"/><path d="M149 96l-26 48h20l-6 36 28-50h-21z"/>',
};
const ROOM_KEYS = ["lights", "climate", "music", "watch", "shades", "scenes", "presence"];
const IC_CATS = ["Lighting", "Climate", "Security", "Media", "Doors & shades", "Utilities", "Scenes & rooms", "Timers"];
const IC_FOR = { garage: "Doors & shades", lights: "Lighting", climate: "Climate", security: "Security", cameras: "Security", music: "Media", watch: "Media", shades: "Doors & shades", utilities: "Utilities", scenes: "Scenes & rooms", timers: "Timers" };
const LAMP_K = { warm: 2700, soft: 3000, neutral: 4000, cool: 5000, daylight: 6500, dim: 2200 };
const LAMP_NAME = { lamp: "Pendant", edison: "Filament", downlight: "Downlight", bulb: "Bulb" };
const MODE = { off: "Off", heat: "Heat", cool: "Cool", heat_cool: "Heat / cool", auto: "Auto", dry: "Dry", fan_only: "Fan" };
const MODE_ICON = { cool: "snow", heat: "sun", heat_cool: "acauto", auto: "acauto", dry: "drop", fan_only: "fan", off: "power" };
const MODE_COL = { cool: "#7fc6ff", heat: "#ffb070", heat_cool: "#f3d39a", auto: "#f3d39a", dry: "#b9e3a8", fan_only: "#cfd6de", off: "#8a8a8a" };
const ALARM = { disarmed: "Disarmed", armed_home: "Armed home", armed_away: "Armed away", armed_night: "Armed night", armed_vacation: "Armed vacation", armed_custom_bypass: "Armed", arming: "Arming\u2026", pending: "Pending\u2026", disarming: "Disarming\u2026", triggered: "Alarm!" };

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
LINE.speaker = '<rect x="6" y="3" width="12" height="18" rx="2"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="7.5" r="1"/>';
LINE.mute = '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/>';
const line = (k, cls) => '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + (LINE[k] || LINE.sparkle) + "</svg>";
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5h3v14H8zM13 5h3v14h-3z"/></svg>';
const list = (v) => (Array.isArray(v) ? v : typeof v === "string" && v ? [v] : []).filter((e) => typeof e === "string" && e && e.indexOf("rtsp:") !== 0);
const domain = (e) => e.split(".")[0];
// whose power button is it? the same words as tv.py
const wordSet = (x) => new Set(x.split(" "));
const TV_WORDS = wordSet("tv tvs telly television screen display projector");
const NOT_TV = wordSet("dstv appletv androidtv firetv googletv iptv catv cctv");
const BOX_WORDS = new Set([...NOT_TV, ...wordSet("explora decoder openview amp amplifier receiver avr soundbar matrix splitter switcher box apple android fire firestick chromecast roku xbox playstation ps4 ps5 bluray dvd pc sonos denon yamaha marantz onkyo speaker speakers stb nvr dvr hifi subwoofer cable satellite sky")]);
const POWER_WORDS = wordSet("pwr onoff standby on off");
const IR_PLATFORMS = ["ar_smart_ir", "ar_smart_ir_builder", "smartir"]; // media players that only send IR
const BOX_PLATFORMS = ["androidtv", "androidtv_remote", "apple_tv", "cast"];
const isBtn = (e) => /^(input_)?button\./.test(e || "");

function kelvinRgb(k) {
  const t = k / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
  return [clamp(Math.round(r), 0, 255), clamp(Math.round(g), 0, 255), clamp(Math.round(b), 0, 255)];
}

function hsvRgb(h, sat, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * sat * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5), f(3), f(1)].map((x) => Math.round(x * 255));
}
// quick colours on the colour sheet: [name, "ct", kelvin] or [name, "rgb", hue, saturation]
const CSWATCH = [["Warm", "ct", 2700], ["Daylight", "ct", 5000], ["Red", "rgb", 0, 1], ["Orange", "rgb", 28, 1], ["Pink", "rgb", 330, 0.55], ["Purple", "rgb", 275, 0.8], ["Blue", "rgb", 220, 1], ["Green", "rgb", 130, 0.85]];

let hlsLoading = null; // hls.js (comes with the integration), for live video where the browser can't play HLS itself
function loadHls() {
  if (window.Hls) return Promise.resolve(window.Hls);
  if (!hlsLoading) hlsLoading = new Promise((ok) => {
    const sc = document.createElement("script");
    sc.src = BASE + "/hls.light.min.js?v=" + VERSION;
    sc.onload = () => ok(window.Hls || null);
    sc.onerror = () => ok(null);
    document.head.appendChild(sc);
  });
  return hlsLoading;
}
let LIB = null; // built-in icons (AR NSPanel Pro), loaded once
let libLoading = null;
function loadLib() {
  if (LIB || libLoading) return libLoading;
  libLoading = fetch(BASE + "/icons.json?v=" + VERSION).then((r) => r.json()).then((j) => (LIB = j)).catch(() => (LIB = {}));
  return libLoading;
}

// ---- live updates without redrawing the page ------------------------------------------
// Like Home Assistant's own cards: when a light changes, only that light's tile changes.
// The new page is compared with what's on screen and only the differences are patched in,
// so pictures, lamps, camera video and scroll position stay exactly where they are.
const MORPH_KEEP = ["in", "hit", "down", "hold", "drag", "inr", "inl"]; // classes the dash adds itself
const MORPH_ID = ["data-e", "data-lt", "data-cv", "data-vv", "data-cam", "data-lamp", "data-n", "data-nn", "data-rl"];
// parts of a page that something else fills or listens to: never turned into another part of the page
const MORPH_HOST = ["s3v", "efc-host", "rtchost", "u5v", "u5g", "u3w"];
const morphHost = (a) => MORPH_HOST.filter((c) => a.classList && a.classList.contains(c))[0] || "";
function morphSame(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
  if (a.nodeType !== 1) return true;
  if (morphHost(a) !== morphHost(b)) return false;
  for (let i = 0; i < MORPH_ID.length; i++) if (a.getAttribute(MORPH_ID[i]) !== b.getAttribute(MORPH_ID[i])) return false;
  return true;
}
// elements whose own runtime attributes must stay (video streams, live pictures, painted canvases)
function morphLive(a) {
  return a.nodeName === "VIDEO" || a.nodeName === "CANVAS" || (a.nodeName === "IMG" && a.hasAttribute("data-cam")) || (a.classList && a.classList.contains("vmsg"));
}
function morphAttrs(a, b) {
  const live = morphLive(a);
  const ba = b.attributes;
  for (let i = 0; i < ba.length; i++) {
    const n = ba[i].name;
    let v = ba[i].value;
    if (n === "class") {
      const keep = MORPH_KEEP.slice();
      if (a.nodeName === "VIDEO" || a.classList.contains("cam")) keep.push("on");
      const add = keep.filter((c) => a.classList.contains(c) && (" " + v + " ").indexOf(" " + c + " ") < 0);
      if (add.length) v = (v + " " + add.join(" ")).trim();
    }
    if (a.getAttribute(n) !== v) a.setAttribute(n, v);
  }
  if (live) return;
  const aa = a.attributes;
  for (let i = aa.length - 1; i >= 0; i--) {
    const n = aa[i].name;
    if (!b.hasAttribute(n)) {
      if (n === "class" && MORPH_KEEP.some((c) => a.classList.contains(c))) { a.className = MORPH_KEEP.filter((c) => a.classList.contains(c)).join(" "); continue; }
      a.removeAttribute(n);
    }
  }
}
function morphNode(a, b, act) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  // form fields: what's in them now (not while someone is typing in them)
  let selVal = null;
  if (a.nodeName === "SELECT") { const o = b.querySelector("option[selected]") || b.querySelector("option"); selVal = o ? o.getAttribute("value") != null ? o.getAttribute("value") : o.textContent : ""; }
  const taVal = a.nodeName === "TEXTAREA" ? b.textContent : null;
  morphAttrs(a, b);
  if (a.nodeName === "VIDEO" || a.nodeName === "CANVAS" || (a.classList && (a.classList.contains("efc-host") || a.classList.contains("rtchost") || a.classList.contains("u5v") || a.classList.contains("s3v")))) return; // their insides are live
  if (a.nodeName !== "TEXTAREA") morphKids(a, b, act);
  if (a === act) return;
  if (a.nodeName === "INPUT" && a.type !== "file") {
    if (a.type === "checkbox" || a.type === "radio") a.checked = b.hasAttribute("checked");
    else { const v = b.getAttribute("value") || ""; if (a.value !== v) a.value = v; }
  } else if (selVal !== null && a.value !== selVal) a.value = selVal;
  else if (taVal !== null && a.value !== taVal) a.value = taVal;
}
function morphKids(from, to, act) {
  let a = from.firstChild, b = to.firstChild;
  while (b) {
    const nb = b.nextSibling;
    if (!a) from.appendChild(b);
    else if (morphSame(a, b)) { morphNode(a, b, act); a = a.nextSibling; }
    else if (a.nextSibling && morphSame(a.nextSibling, b)) { const gone = a; a = a.nextSibling; from.removeChild(gone); morphNode(a, b, act); a = a.nextSibling; } // one went away
    else if (nb && morphSame(a, nb)) from.insertBefore(b, a); // one was added
    else { const old = a; a = a.nextSibling; from.replaceChild(b, old); } // something else in its place
    b = nb;
  }
  while (a) { const n = a.nextSibling; from.removeChild(a); a = n; }
}
function morph(el, html, act) {
  const t = document.createElement("template");
  t.innerHTML = html;
  morphKids(el, t.content, act);
}

// ---- the last setup on this phone: the dash shows straight away, then catches up -------
const CACHE_KEY = "ar_4c_dash_cache:";
function cacheGet(uid) {
  try { const v = JSON.parse(localStorage.getItem(CACHE_KEY + uid) || "null"); return v && v.v === VERSION ? v : null; } catch (e) { return null; }
}
function cachePut(uid, d) {
  try {
    // camera addresses (they hold passwords) never go into the phone's storage
    const s = JSON.stringify(Object.assign({ v: VERSION }, d), (k, val) => (typeof val === "string" && /^rtsps?:\/\//i.test(val) ? "" : val));
    localStorage.setItem(CACHE_KEY + uid, s);
  } catch (e) { /* full or not allowed: it just loads as before */ }
}
// ---- the room this phone / panel is on: its own, never another device's on the same login ----
const ROOM_KEY = "ar_4c_dash_room:";
function devRoomGet(uid) {
  try { const v = JSON.parse(localStorage.getItem(ROOM_KEY + uid) || "null"); return v && typeof v === "object" ? v : null; } catch (e) { return null; }
}
function devRoomPut(uid, d) {
  try { localStorage.setItem(ROOM_KEY + uid, JSON.stringify(d)); } catch (e) { /* not allowed: the login's last room is used, as before */ }
}
const libSrc = (n) => (LIB && LIB[n] ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(LIB[n].svg) : "");

// ---- timers and scenes made on the dash (Home Assistant checks them again) ----------
// [on / open, off / close] per kind of device; locks and garage doors are never on a timer
const TIMER_SVC = { light: ["turn_on", "turn_off"], switch: ["turn_on", "turn_off"], fan: ["turn_on", "turn_off"], input_boolean: ["turn_on", "turn_off"], cover: ["open_cover", "close_cover"], climate: ["turn_on", "turn_off"], media_player: ["turn_on", "turn_off"] };
const DAYS = [["mon", "M", "Mon"], ["tue", "T", "Tue"], ["wed", "W", "Wed"], ["thu", "T", "Thu"], ["fri", "F", "Fri"], ["sat", "S", "Sat"], ["sun", "S", "Sun"]];
const SCENE_ICONS = ["sparkle", "moon", "sunrise", "sun", "movie", "dinner", "coffee", "relax", "read", "candle", "heart", "party", "guests", "music", "bath", "workout", "leaf", "pool", "away", "home"];
// pictures for scenes that come with the dash: key, name, the colour that goes with it
// (SCENE_NEW are photographs and interior light; the 12 that came first are still there)
const SCENE_NEW = [["cove", "Warm glow", "255,196,130"], ["slats", "Walnut", "255,160,96"], ["rings", "Chandelier", "240,200,140"], ["stairs", "Lit steps", "245,200,150"], ["blinds", "Morning light", "245,180,130"], ["jetty", "Jetty", "255,160,130"], ["waves", "Waves", "130,200,245"], ["fern", "Fern", "130,205,140"], ["peak", "First light", "255,190,120"], ["night-peak", "Night peak", "160,190,225"], ["canyon", "Canyon", "255,150,100"], ["mist", "Mist", "205,205,140"], ["deck", "Deck", "150,185,235"], ["sand", "Sand", "225,195,155"], ["dahlia", "Dahlia", "245,140,200"]];
const SCENE_PICS = [["stars", "Starry night", "168,144,255"], ["sky-moon", "Moonlight", "130,170,255"], ["sky-dawn", "Dawn", "240,160,180"], ["city-night", "City lights", "243,200,130"], ["sunset-sea", "Sunset", "255,160,100"], ["forest-mist", "Forest", "150,200,160"], ["villa", "Villa", "243,211,154"], ["aurora", "Aurora", "100,220,200"], ["sky-golden", "Golden hour", "255,196,120"], ["lounge", "Lounge", "240,170,110"], ["cape", "Cape", "190,150,230"], ["dunes", "Dunes", "235,160,110"]];
// a scene with no picture chosen gets one that fits its name or icon
const SCENE_GUESS = [[/movie|cinema|\btv\b|film|watch/, "movie", "slats"], [/dinner|dine|\beat|lunch|breakfast/, "dinner", "rings"], [/party|guests/, "party", "dahlia"], [/romant|candle/, "candle", "cove"], [/sleep|\bbed/, "moon", "mist"], [/night/, "moon", "night-peak"], [/morning|wake|sunrise/, "sunrise", "blinds"], [/bath|\bspa\b/, "bath", "fern"], [/relax|chill|calm/, "relax", "waves"], [/\bread/, "read", "cove"], [/away|leave|holiday/, "away", "sand"], [/evening|sunset/, "candle", "jetty"], [/bright|\bday|all on/, "sun", "peak"], [/pool|swim/, "pool", "deck"], [/home|welcome|arrive/, "home", "stairs"]];
const ICON_PIC = { moon: "night-peak", sunrise: "blinds", sun: "peak", movie: "slats", dinner: "rings", coffee: "blinds", relax: "waves", read: "cove", candle: "cove", heart: "dahlia", party: "dahlia", guests: "rings", music: "canyon", bath: "fern", workout: "peak", leaf: "fern", pool: "deck", away: "sand", home: "stairs", sparkle: "cove" };
// what each idea fills in: name, icon, picture, and how it sets the devices
const SCENE_IDEAS = [["Movie night", "movie", "slats", "movie"], ["Good morning", "sunrise", "blinds", "morning"], ["Dinner", "dinner", "rings", "dinner"], ["Good night", "moon", "night-peak", "night"], ["Away", "away", "sand", "away"], ["Romantic", "candle", "cove", "romantic"]];
const scenePicSrc = (v) => (typeof v === "string" && v.indexOf("pic:") === 0 ? BASE + "/backgrounds/scenes/" + v.slice(4) + ".jpg?v=" + VERSION : v || "");
const scenePicCol = (v) => { const p = SCENE_NEW.concat(SCENE_PICS).filter((x) => "pic:" + x[0] === v)[0]; return p ? p[2] : "243,211,154"; };
const newEv = (o, w, at) => ({ o, w, at: at || "07:00", off: 0, days: [] });
const ids = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const hhmmss = (min) => { const a = Math.abs(Math.round(min)); return (min < 0 ? "-" : "") + String(Math.floor(a / 60)).padStart(2, "0") + ":" + String(a % 60).padStart(2, "0") + ":00"; };
const minutesOf = (o) => { if (!o) return 0; const neg = String(o).trim()[0] === "-"; const p = String(o).replace("-", "").split(":").map(Number); const m = (p[0] || 0) * 60 + (p[1] || 0) + (p[2] || 0) / 60; return Math.round(neg ? -m : m); };

// a timer is a Home Assistant automation: each time is a trigger (ev0, ev1…) and
// one "choose" switches the devices on or off for the time that fired
function buildTimer(t) {
  const triggers = [], choose = [];
  const by = {}; t.devs.forEach((e) => (by[domain(e)] = by[domain(e)] || []).push(e));
  t.ev.forEach((ev, i) => {
    const id = "ev" + i;
    if (ev.w === "time") triggers.push({ trigger: "time", at: ev.at + ":00", id });
    else { const tr = { trigger: "sun", event: ev.w, id }; if (ev.off) tr.offset = hhmmss(ev.off); triggers.push(tr); }
    const conditions = [{ condition: "trigger", id }];
    const days = DAYS.map((d) => d[0]).filter((d) => ev.days.indexOf(d) >= 0);
    if (days.length && days.length < 7) conditions.push({ condition: "time", weekday: days });
    const sequence = Object.keys(by).map((d) => ({ action: d + "." + TIMER_SVC[d][ev.o === "on" ? 0 : 1], target: { entity_id: by[d].length === 1 ? by[d][0] : by[d] } }));
    choose.push({ conditions, sequence });
  });
  return { alias: t.name.trim(), description: "Timer made on 4C Dash", mode: "queued", triggers, conditions: [], actions: [{ choose }] };
}
function parseTimer(c) {
  const opts = ids((ids(c.actions)[0] || {}).choose), by = {};
  let devs = null;
  opts.forEach((o) => {
    const cs = ids(o.conditions), es = [];
    let on = null;
    ids(o.sequence).forEach((a) => {
      const sv = String(a.action || a.service || "").split("."), pair = TIMER_SVC[sv[0]];
      if (!pair || pair.indexOf(sv[1]) < 0) throw new Error("step");
      const x = pair[0] === sv[1] ? "on" : "off";
      if (on && on !== x) throw new Error("mixed");
      on = x;
      ids(a.target && a.target.entity_id).forEach((e) => es.push(e));
    });
    if (devs === null) devs = es;
    else if (devs.slice().sort().join() !== es.slice().sort().join()) throw new Error("devices");
    by[cs[0] && cs[0].id] = { o: on || "on", days: cs.slice(1).reduce((a, x) => a.concat(ids(x.weekday)), []) };
  });
  const ev = ids(c.triggers).map((t) => {
    const b = by[t.id];
    if (!b) throw new Error("trigger");
    if (t.trigger === "time" && /^\d{1,2}:\d\d/.test(String(t.at))) return { o: b.o, w: "time", at: String(t.at).slice(0, 5).padStart(5, "0"), off: 0, days: b.days };
    if (t.trigger === "sun") return { o: b.o, w: t.event, at: "07:00", off: minutesOf(t.offset), days: b.days };
    throw new Error("trigger");
  });
  return { name: c.alias || "", devs: devs || [], ev };
}
// a scene the household made: Home Assistant scene, in scenes.yaml
function buildScene(s) {
  const entities = {};
  s.rows.forEach((r) => {
    const d = domain(r.e), o = { state: r.state };
    if (d === "light" && r.state === "on" && r.bri) o.brightness = Math.max(1, Math.min(255, Math.round(r.bri * 2.55)));
    if (d === "cover" && r.state === "open" && r.pos != null) o.current_position = Math.round(r.pos);
    if (d === "climate" && r.state !== "off" && r.temp) o.temperature = Number(r.temp);
    entities[r.e] = o;
  });
  return { name: s.name.trim(), icon: "line:" + (s.icon || "sparkle"), entities };
}
function parseScene(c) {
  const rows = Object.keys(c.entities || {}).map((e) => {
    const v = c.entities[e], o = v && typeof v === "object" ? v : { state: v === true ? "on" : v === false ? "off" : String(v) };
    const r = { e, state: String(o.state || "on") };
    if (o.brightness) r.bri = Math.max(1, Math.round(o.brightness / 2.55));
    if (o.current_position != null) r.pos = o.current_position;
    if (o.temperature) r.temp = o.temperature;
    return r;
  });
  return { name: c.name || "", icon: String(c.icon || "line:sparkle").replace(/^line:/, ""), rows };
}

const CSS = `
.hastrip{position:absolute;left:0;top:0;width:160px;height:24px;z-index:6;touch-action:none;-webkit-user-select:none;user-select:none}
.hastrip::after{content:"";position:absolute;left:18px;bottom:6px;width:28px;height:3px;border-radius:2px;background:rgba(255,255,255,.18)}
.top.nomenu{padding-top:26px}
.hahold{position:absolute;left:16px;top:-3px;width:30px;height:30px;z-index:7;pointer-events:none;display:none}
.hahold svg{width:30px;height:30px;transform:rotate(-90deg)}
.clock .d.wxl{cursor:pointer}
.clock .d.wxl i svg{width:18px;height:18px;vertical-align:-4px;margin:0 2px}
.wxsh .shb{display:flex;flex-direction:column;gap:12px;padding-bottom:24px}
.wxsh .shb>*{flex:none}
.wxnow{display:flex;align-items:center;gap:16px;padding:2px 4px 0}
.wxnow .big{font-size:64px;font-weight:300;line-height:1}
.wxnow .big sup{font-size:26px;vertical-align:top;position:relative;top:6px}
.wxnow b{display:block;font-size:18px;font-weight:400}
.wxnow small{display:block;color:var(--muted);font-size:13px;margin-top:2px}
.wxst{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.wxst div{border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);padding:10px 12px;min-width:0}
.wxst small{display:block;font-size:11.5px;color:var(--muted)}
.wxst b{font-size:17px;font-weight:500;white-space:nowrap}
.wxst b em{font-style:normal;font-size:12px;color:var(--muted);font-weight:400;margin-left:3px}
.wxhr{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px}
.wxhr::-webkit-scrollbar{display:none}
.wxhr div{flex:none;width:58px;border-radius:18px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);padding:10px 0;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:var(--muted)}
.wxhr div.n{background:rgba(var(--accrgb),.14);border-color:rgba(var(--accrgb),.4);color:var(--fg)}
.wxhr b{font-size:15px;font-weight:500;color:var(--fg)}
.wxhr i{font-style:normal;font-size:11px;color:#7fc6ff;min-height:13px}
.wxdl{border-radius:20px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);padding:4px 14px}
.wxd{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid rgba(255,255,255,.06)}
.wxd:first-child{border-top:none}
.wxd .dn{width:48px;font-size:14px}
.wxd .rp{width:34px;font-size:11.5px;color:#7fc6ff;text-align:right}
.wxd .lo{width:30px;text-align:right;color:var(--muted);font-size:14px}
.wxd .hi{width:30px;font-size:14px}
.wxd .tb{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.08);position:relative}
.wxd .tb i{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,#7fc6ff,#f6c15b,#ff9a6a)}
.wxlbl{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);padding:6px 4px 0}
.so{display:flex;flex-direction:column;gap:12px}
.sohd{padding:4px 4px 0}
.sohd .sok{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
.sohd .sonow{display:flex;align-items:baseline;gap:8px;font-size:44px;font-weight:300;line-height:1.1;margin-top:2px}
.sohd .sonow i{font-style:normal;font-size:18px;color:var(--muted)}
.sohd .sosay{margin:4px 0 0;font-size:14px;line-height:1.45;color:rgba(241,237,230,.82)}
.sohd .sosay em{font-style:normal}
.sofc{position:relative;border-radius:24px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);aspect-ratio:1/1;overflow:hidden;flex:none}.sofc.nob{aspect-ratio:10/7}
.sofc svg.soln{position:absolute;inset:0;width:100%;height:100%}
.sofc .sofl{stroke:rgba(255,255,255,.1);stroke-width:2;fill:none}
.sofc .sofd{fill:none;stroke-width:3.2;stroke-linecap:round;stroke-dasharray:.1 14;animation:sofd linear infinite;filter:drop-shadow(0 0 4px currentColor)}
.sofc .sofd.rev{animation-direction:reverse}
@keyframes sofd{to{stroke-dashoffset:-14.1}}
.sofc .sohub{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#121014;border:1.5px solid rgba(255,255,255,.25)}
.son{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;text-align:center;width:120px}
.son .soic{width:62px;height:62px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,rgba(var(--c),.22),rgba(16,14,18,.92) 70%);border:1.5px solid rgba(var(--c),.9);box-shadow:0 0 22px -6px rgba(var(--c),.9);color:rgb(var(--c))}
.son.idle .soic{border-color:rgba(255,255,255,.18);box-shadow:none;color:var(--muted);background:rgba(16,14,18,.9)}
.son .soic svg{width:28px;height:28px;color:inherit}
.son .sov{font-size:18px;font-weight:500;margin-top:7px;font-variant-numeric:tabular-nums}
.son .sol{font-size:12px;color:var(--muted);margin-top:1px}
.son.sovt{flex-direction:row;align-items:center;gap:12px;text-align:left;width:auto;transform:translate(-31px,-50%)}
.son.sovt .sov{margin-top:0}
.son .sotx{display:flex;flex-direction:column}
.sobat{display:flex;align-items:center;gap:14px;border-radius:22px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);padding:14px 16px;flex:none}
.sobat .sobar{flex:1;min-width:0}
.sobat .sobt{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.sobat .sobt b{font-size:26px;font-weight:300}
.sobat .sobt small{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sobat .sotr{height:12px;border-radius:6px;background:rgba(255,255,255,.08);margin-top:8px;overflow:hidden;position:relative}
.sobat .sotr i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#3f9fd0,#6cc7f0)}
.sobat .sotr i.sochg{background-image:linear-gradient(90deg,#3f9fd0,#8fe0ff,#3f9fd0);background-size:200% 100%;animation:sochg 2s linear infinite}
@keyframes sochg{to{background-position:-200% 0}}
.sobat .sobi{width:48px;height:48px;border-radius:16px;display:grid;place-items:center;background:rgba(108,199,240,.12);color:#6cc7f0;flex:none}
.sobat .sobi svg{width:26px;height:26px;color:inherit}
.solbl{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);padding:6px 4px 0}
.sotd{display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:none}
.sotd>div{border-radius:20px;border:1px solid rgba(255,255,255,.1);background:rgba(16,14,18,.62);padding:12px 14px;display:flex;align-items:center;gap:12px;min-width:0}
.sotd .soti{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(var(--c),.14);color:rgb(var(--c));flex:none}
.sotd .soti svg{width:20px;height:20px;color:inherit}
.sotd b{display:block;font-size:19px;font-weight:500;font-variant-numeric:tabular-nums}
.sotd b em{font-style:normal;font-size:12px;color:var(--muted);margin-left:3px;font-weight:400}
.sotd small{font-size:12px;color:var(--muted)}
.soself{border-radius:20px;border:1px solid rgba(95,211,160,.3);background:linear-gradient(135deg,rgba(95,211,160,.12),rgba(16,14,18,.6));padding:14px 16px;display:flex;align-items:center;gap:14px;flex:none}
.soself .sork{width:54px;height:54px;flex:none;position:relative}
.soself .sork svg{width:54px;height:54px;transform:rotate(-90deg)}
.soself .sork span{position:absolute;inset:0;display:grid;place-items:center;font-size:13px;font-weight:500}
.soself b{display:block;font-size:16px;font-weight:500}
.soself small{font-size:12.5px;color:var(--muted)}
.sgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.scn{--c:243,211,154;position:relative;height:148px;border-radius:22px;background:#1a1820 center/cover no-repeat;display:flex;flex-direction:column;justify-content:space-between;padding:12px 13px;cursor:pointer;overflow:hidden;transition:transform .15s,box-shadow .3s;box-shadow:0 10px 24px -14px rgba(0,0,0,.9)}
.scn::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 25%,rgba(0,0,0,.72));transition:background .3s}
.scn>*{position:relative;z-index:1}
.scn:active{transform:scale(.97)}
.scn .si{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;transition:all .3s}
.scn .si svg{width:19px;height:19px;color:inherit}
.scn .sct{font-size:16px;font-weight:500;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.6);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.scn small{display:block;font-size:11.5px;color:rgba(255,255,255,.75);margin-top:1px}
.scn .sed{position:absolute;top:10px;right:10px;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;z-index:2;background:rgba(0,0,0,.25);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.scn .sed svg{width:15px;height:15px;color:#fff}
.scn .sok{position:absolute;right:12px;bottom:12px;font-size:11px;padding:3px 9px;border-radius:999px;background:rgba(var(--c),.95);color:#1c1712;display:none;align-items:center;gap:4px}
.scn .sok svg{width:12px;height:12px;color:inherit}
.scn.hit{box-shadow:0 0 0 2px rgba(var(--c),.95),0 0 30px -4px rgba(var(--c),.8)}
.scn.hit::before{background:linear-gradient(180deg,rgba(var(--c),.25),rgba(0,0,0,.55))}
.scn.hit .si{background:rgb(var(--c));border-color:transparent;color:#1c1712}
.scn.hit .sok{display:flex;animation:sepop .3s ease-out}
.scn.add{background:rgba(16,14,18,.4);border:1px dashed rgba(255,255,255,.25);color:var(--muted);flex-direction:row;align-items:center;justify-content:center;gap:8px;box-shadow:none}
.scn.add::before{display:none}
.scn.add svg{width:20px;height:20px;color:var(--muted)}
.scn.add span{font-size:15px}
@keyframes sepop{from{transform:scale(.6);opacity:0}}
.sesh{overflow:hidden}
.sesh::before{content:"";position:absolute;left:-20%;right:-20%;top:-120px;height:320px;background:radial-gradient(50% 50% at 50% 50%,rgba(var(--c),.26),transparent 70%);pointer-events:none}
.sesh .shh,.sesh .shb{position:relative}
.sesh .shb{padding:4px 16px 16px}
.sehero{position:relative;height:190px;border-radius:26px;background:#1a1820 center/cover no-repeat;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:16px;box-shadow:0 18px 40px -18px rgba(0,0,0,.9)}
.sehero::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.75))}
.sehero>*{position:relative}
.sehero .hi{position:absolute;top:14px;left:14px;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.4);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff;cursor:pointer}
.sehero .hi svg{width:25px;height:25px}
.sehero .chg{position:absolute;top:14px;right:14px;display:flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:999px;background:rgba(0,0,0,.35);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.2);font-size:12.5px;color:#fff;cursor:pointer}
.sehero .chg svg{width:14px;height:14px}
.sehero input{width:100%;background:none;border:none;color:#fff;font:inherit;font-size:26px;padding:2px 0;outline:none;text-shadow:0 1px 10px rgba(0,0,0,.6)}
.sehero input::placeholder{color:rgba(255,255,255,.55)}
.sehero{height:150px}.sehero .hi u{position:absolute;right:-5px;bottom:-5px;width:24px;height:24px;border-radius:50%;background:#fff;color:#17161a;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.5)}.sehero .hi u svg{width:13px;height:13px;color:inherit}
.sehero .chg{height:44px;padding:0 16px;background:#fff;border-color:transparent;color:#17161a;font-size:14px;font-weight:500}.sehero .chg svg{width:16px;height:16px;color:inherit}
.seshade{position:absolute;inset:0;z-index:3;background:rgba(0,0,0,.66)}
.seask{position:absolute;z-index:4;left:20px;right:20px;top:56px;max-width:420px;margin:0 auto;border-radius:26px;background:rgb(34,31,38);border:1px solid rgba(255,255,255,.2);padding:18px;box-shadow:0 26px 60px -12px #000}
.seaskh{display:flex;align-items:center;gap:14px}.seaskh i{width:56px;height:56px;border-radius:16px;background:center/cover no-repeat;display:grid;place-items:center;color:#fff;flex:none}.seaskh i svg{width:24px;height:24px;color:inherit}
.seaskh b{display:block;font-size:20px;font-weight:500}.seaskh small{font-size:14px;color:#bdb5a9}
.seask input{width:100%;height:54px;margin:16px 0 14px;padding:0 16px;border-radius:16px;border:1.5px solid rgba(255,255,255,.4);background:rgba(0,0,0,.35);color:#fff;font:inherit;font-size:19px;outline:none}.seask input:focus{border-color:rgb(var(--c))}.seask input::placeholder{color:rgba(255,255,255,.5)}
.seaskb{display:flex;gap:10px}.seaskb div{flex:1;height:50px;border-radius:16px;border:1px solid var(--line);display:grid;place-items:center;font-size:16px;cursor:pointer}.seaskb .go{background:rgb(var(--c));border-color:transparent;color:#1c1712;font-weight:500}.seaskb .dis{opacity:.45}
.sesum{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;min-height:26px}
.sesum div{display:flex;align-items:center;gap:5px;font-size:12px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);color:rgba(241,237,230,.85)}
.sesum svg{width:13px;height:13px;color:rgb(var(--c))}
.sesum .em{background:none;border:none;color:var(--muted);padding-left:2px}
.seidea{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:12px -16px 0;padding:0 16px 2px}
.seidea::-webkit-scrollbar{display:none}
.seidea div{flex:none;display:flex;align-items:center;gap:7px;height:36px;padding:0 13px 0 5px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);font-size:13px;cursor:pointer}
.seidea i{width:27px;height:27px;border-radius:50%;display:grid;place-items:center;background:center/cover no-repeat;color:#fff}
.seidea i svg{width:14px;height:14px}
.selook{margin-top:14px;border-radius:22px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.035);padding:14px;animation:sepop .2s ease-out}
.selook .lh{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin:0 2px 10px}
.sepg{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:16px}
.sepg>div{position:relative;aspect-ratio:4/3;border-radius:14px;background:#222 center/cover no-repeat;cursor:pointer;overflow:hidden}
.sepg>div::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(0,0,0,.6))}
.sepg>div span{position:absolute;left:8px;bottom:6px;font-size:11px;color:#fff;z-index:1}
.sepg>div.on{box-shadow:0 0 0 2px #151318,0 0 0 4px rgb(var(--c))}
.sepg>div i{position:absolute;right:6px;top:6px;z-index:1;width:22px;height:22px;border-radius:50%;background:rgb(var(--c));color:#1c1712;display:grid;place-items:center}
.sepg>div i svg{width:13px;height:13px}
.sepg label{aspect-ratio:4/3;border-radius:14px;border:1px dashed rgba(255,255,255,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:11.5px;color:var(--muted);cursor:pointer;text-align:center}
.sepg label svg{width:20px;height:20px;color:rgb(var(--c))}
.seig{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.seig div{aspect-ratio:1;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;cursor:pointer;color:rgba(241,237,230,.8);transition:all .15s}
.seig div svg{width:22px;height:22px}
.seig div.on{background:#fff;color:#17161a;border-color:transparent;box-shadow:0 6px 16px -6px rgba(255,255,255,.6)}
.selbl{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);padding:22px 4px 8px;display:flex;align-items:center}
.selbl span{flex:1}
.selbl em{font-style:normal;letter-spacing:0;text-transform:none;font-size:12px;color:rgb(var(--c));cursor:pointer}
.seqs{display:flex;gap:8px;margin-bottom:10px}
.seqs div{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;height:42px;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.04);font-size:13px;cursor:pointer;color:rgba(241,237,230,.9)}
.seqs svg{width:16px;height:16px;color:rgb(var(--c))}
.serm{border-radius:20px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.035);margin-bottom:10px;overflow:hidden}
.sermh{display:flex;align-items:center;gap:10px;padding:12px 14px;cursor:pointer}
.sermh b{font-size:15px;font-weight:500}
.sermh .cnt{font-size:12px;color:var(--muted)}
.sermh .cnt.has{color:rgb(var(--c))}
.sermh .dots{display:flex;gap:3px;flex-wrap:wrap;max-width:90px}
.sermh .dots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.15)}
.sermh .dots i.on{background:rgb(var(--c))}
.sermh .chev{margin-left:auto;color:var(--muted);transition:transform .2s;display:grid}
.sermh .chev svg{width:18px;height:18px}
.serm.open .sermh .chev{transform:rotate(180deg)}
.tmr{--c:var(--accrgb)}.tmr .sermh{min-height:52px}.tmr .sermh b{font-size:16px}.tmr .sermh .cnt{font-size:13px}.tmrl{padding:0 14px 4px}
.sermq{display:flex;gap:6px;padding:0 14px 6px}
.sermq div{font-size:12px;padding:5px 11px;border-radius:999px;border:1px solid var(--line);cursor:pointer;color:var(--muted)}
.sedv{padding:10px 14px;border-top:1px solid rgba(255,255,255,.06)}
.sedvr{display:flex;align-items:center;gap:10px}
.sedvi{--g:0;width:38px;height:38px;border-radius:13px;border:1px solid var(--line);display:grid;place-items:center;color:var(--muted);flex:none;transition:all .2s}
.sedvi svg{width:19px;height:19px}
.sedv.in .sedvi{color:var(--fg);background:rgba(255,255,255,.06)}
.sedv.in.lit .sedvi{color:#2a1f10;border-color:transparent;background:rgba(255,206,130,calc(.35 + var(--g) * .65));box-shadow:0 0 calc(4px + var(--g) * 18px) rgba(255,200,120,calc(var(--g) * .7))}
.sedv.in.cool .sedvi{color:#0d2236;border-color:transparent;background:#8fcbff;box-shadow:0 0 14px rgba(127,198,255,.45)}
.sedv.in.heat .sedvi{color:#331b08;border-color:transparent;background:#ffb070;box-shadow:0 0 14px rgba(255,176,112,.45)}
.sedv.in.auto .sedvi,.sedv.in.open .sedvi{color:#1c1712;border-color:transparent;background:rgb(var(--c))}
.sedvn{flex:1;min-width:0}
.sedvn b{display:block;font-size:14px;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sedvn small{display:block;font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sedv:not(.in) .sedvn b{color:rgba(241,237,230,.55)}
.setri{display:flex;padding:3px;border-radius:14px;background:rgba(255,255,255,.07);flex:none}
.setri div{min-width:38px;height:30px;padding:0 7px;border-radius:11px;display:grid;place-items:center;font-size:12.5px;cursor:pointer;color:var(--muted)}
.setri div.on{background:var(--fg);color:#17161a}
.setri div.on.go{background:rgb(var(--c));color:#1c1712}
.seext{display:flex;align-items:center;gap:12px;padding:10px 0 2px 48px}
.seext span{font-size:12px;color:var(--muted);width:66px}
.seext b{font-size:13px;font-weight:500;width:40px;text-align:right;font-variant-numeric:tabular-nums}
.serng{flex:1;-webkit-appearance:none;appearance:none;height:6px;border-radius:3px;background:linear-gradient(90deg,rgb(var(--c)) var(--p),rgba(255,255,255,.14) var(--p));outline:none;margin:0}
.serng::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.4)}
.serng::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:none}
.sestp{display:flex;align-items:center;gap:6px;flex:1}
.sestp div{width:34px;height:34px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;cursor:pointer}
.sestp div svg{width:16px;height:16px}
.sestp b{width:auto;flex:1;text-align:center;font-size:16px}
.sedel{display:flex;align-items:center;justify-content:center;gap:8px;height:48px;margin-top:8px;color:#ff9a8a;cursor:pointer;font-size:14px}
.sedel svg{width:16px;height:16px}
.seneed{position:relative;font-size:12px;color:var(--muted);text-align:center;padding:0 16px 8px}
.sefoot{position:relative;flex:none;display:flex;gap:10px;padding:12px 16px 22px;border-top:1px solid rgba(255,255,255,.08)}
.sefoot div{height:52px;border-radius:18px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:15px;cursor:pointer;border:1px solid var(--line)}
.sefoot svg{width:18px;height:18px}
.sefoot .try{flex:1;background:rgba(255,255,255,.06)}
.sefoot .save{flex:1.4;background:linear-gradient(145deg,rgb(var(--c)),rgba(var(--c),.75));color:#1c1712;border-color:transparent;font-weight:500;box-shadow:0 10px 26px -12px rgba(var(--c),.9)}
.sefoot .dis{opacity:.4}
:host{display:block;--fg:#f1ede6;--muted:#a49d92;--line:rgba(255,255,255,.14);--glass:rgba(22,20,24,.58);--accrgb:243,211,154;--acc:rgb(var(--accrgb));--warm:255,196,128;font-family:Jost,"Jost",Roboto,system-ui,sans-serif;color:var(--fg)}
*{box-sizing:border-box}
svg{flex:none}
.app{position:relative;height:var(--dash-h,calc(100dvh - var(--header-height,56px)));min-height:480px;border-radius:var(--dash-r,var(--ha-card-border-radius,12px));overflow:hidden;background:#0b0b0e;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.bg{position:absolute;inset:0;background:#111 center/cover no-repeat;transition:opacity .4s}
.bg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,8,12,.4),rgba(8,8,12,.1) 30%,rgba(8,8,12,.55) 70%,rgba(8,8,12,.9))}
.app.inner .bg{filter:blur(16px) brightness(.6);transform:scale(1.08)}
.pg{position:relative;flex:1;display:flex;flex-direction:column;min-height:0;margin:var(--dash-top,0px) 0 var(--dash-bot,0px)}
.top{display:flex;align-items:center;gap:8px;padding:14px 16px 0}
.ib{width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:var(--glass);display:grid;place-items:center;flex:none;cursor:pointer;color:var(--fg)}
.ib svg{width:19px;height:19px}
.room{font-size:20px;font-weight:400;display:flex;align-items:center;gap:6px;cursor:pointer;min-width:0;white-space:nowrap;overflow:hidden}
.room small{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);display:flex;align-items:center;gap:2px}
.room small svg,.room>svg{width:14px;height:14px}
.sp{flex:1}
.clock{padding:22px 24px 0}
.hero{display:flex;align-items:flex-start;gap:8px;padding-right:16px}.hero .clock{flex:none;max-width:54%}
.stat{flex:1;min-width:0;margin-top:20px;display:flex;justify-content:flex-end;pointer-events:none}
.stz{display:flex;flex-direction:column;align-items:flex-end;gap:7px;max-width:100%}
.sti{max-width:100%;box-sizing:border-box}.sti.sun{flex-wrap:wrap;justify-content:flex-end;row-gap:3px}
.strow{display:flex;gap:6px}
.sti{display:flex;align-items:center;gap:6px;font-size:13px;color:rgba(241,237,230,.85);background:rgba(16,14,18,.45);border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:5px 10px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.sti svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;opacity:.85}
.sti b{font-weight:500;font-size:14px}
.sti.sun{gap:10px}.sti.sun span{display:flex;align-items:center;gap:4px}.sti.sun svg{color:var(--acc);opacity:1}
.sti.mot span{max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sti.mot{color:#fff;border-color:rgba(127,214,160,.5);animation:motIn .35s ease-out}.sti.mot i{width:8px;height:8px;border-radius:50%;background:#7fd6a0;box-shadow:0 0 10px #7fd6a0;animation:gblink 1.6s ease-in-out infinite}
@keyframes motIn{from{opacity:0;transform:translateX(12px)}}
.clock .t{font-size:64px;font-weight:300;line-height:1;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.clock .d{font-size:14px;color:rgba(241,237,230,.78);margin-top:8px}
.clock .d i{font-style:normal;color:var(--acc)}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px 6px;padding:30px 14px 0;margin-bottom:16px}
.btn{display:flex;flex-direction:column;align-items:center;gap:7px;cursor:pointer;min-width:0}
.ring{position:relative;width:72px;height:72px;border-radius:50%;border:1px solid rgba(255,255,255,.28);background:rgba(20,18,22,.42);display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.18);transition:transform .12s}
.btn:active .ring{transform:scale(.94)}
.ring svg{width:28px;height:28px}
.ring img{width:60%;height:60%;object-fit:contain}
.btn.lit .ring{border-color:rgba(var(--accrgb),.85);background:rgba(var(--accrgb),.16);box-shadow:0 0 22px -6px rgba(var(--accrgb),.7),inset 0 1px 0 rgba(255,255,255,.2)}
.btn.lit .ring svg{color:var(--acc)}
.badge{position:absolute;top:-3px;right:-3px;min-width:21px;height:21px;padding:0 4px;border-radius:11px;background:var(--acc);color:#2a2116;font-size:12px;font-weight:500;display:grid;place-items:center;border:2px solid #1a1612;font-style:normal}
.btn span{font-size:13px;letter-spacing:.04em;color:rgba(241,237,230,.92);text-align:center}
.bare .ring{border-color:transparent;background:transparent;box-shadow:none}
.bare .ring svg{width:38px;height:38px}
.bare .ring img{width:86%;height:86%}
.bare .btn.lit .ring{background:transparent;border-color:transparent;box-shadow:none}
.bare .btn.lit .ring svg{filter:drop-shadow(0 0 8px rgba(var(--accrgb),.8))}
.bot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 16px 18px;margin-top:auto}
.pill{height:42px;padding:0 16px;border-radius:21px;border:1px solid var(--line);background:var(--glass);display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;color:var(--fg)}
.pill svg{width:18px;height:18px}
.scroll{flex:1;overflow-y:auto;padding:10px 16px 10px;display:flex;flex-direction:column;gap:10px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.scroll::-webkit-scrollbar{display:none}
.scroll,.shb,.dialw{overscroll-behavior-y:none}
.ptr{position:absolute;left:50%;top:calc(var(--dash-top,0px) + 10px);width:44px;height:44px;z-index:7;border-radius:50%;background:rgba(16,14,18,.82);border:1px solid var(--line);opacity:0;transform:translate(-50%,-30px);pointer-events:none}
.ptr svg{width:42px;height:42px;display:block;transform:rotate(-90deg)}.ptr.full{border-color:var(--acc)}.ptr.spin svg{animation:ptrs .8s linear infinite}@keyframes ptrs{to{transform:rotate(270deg)}}
.lhd{display:flex;align-items:center;gap:8px;padding:14px 16px 4px;flex:none}
.lall{flex:1;min-width:0;display:flex;height:44px;border-radius:22px;border:1px solid var(--line);background:var(--glass);padding:3px}
.lall div{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;border-radius:19px;font-size:14px;white-space:nowrap;cursor:pointer;transition:background .2s}
.lall div.on{background:rgba(255,255,255,.13)}.lall div:active{background:rgba(255,255,255,.2)}
.lall i{width:16px;height:16px;border-radius:50%;flex:none;background:radial-gradient(circle at 40% 35%,#fff,#ffe2b4 55%,#c89350)}.lall .off i{background:radial-gradient(circle at 40% 35%,#9a9aa2,#4b4b52)}
.lall.hold div{color:var(--muted);background:none;cursor:default}.lall.hold em{font-style:normal;font-size:13px;min-width:16px;text-align:center;font-variant-numeric:tabular-nums;color:var(--acc)}
.lsb{height:44px;padding:0 15px 0 12px;border-radius:22px;border:1px solid var(--line);background:var(--glass);display:flex;align-items:center;gap:7px;font-size:14px;cursor:pointer;flex:none}.lsb svg{width:18px;height:18px;color:var(--acc)}.lsb:active{background:rgba(255,255,255,.2)}
.lhd .ib{width:44px;height:44px;margin-left:auto}
.sheet.lscs{top:auto;max-height:72%;z-index:9;padding-bottom:var(--dash-bot,0px)}.lscs .shb{padding-top:6px}.lscs .scn{height:118px;flex:none}
.chips{display:flex;gap:8px;padding:14px 16px 2px;overflow-x:auto;scrollbar-width:none;flex:none}
.chips::-webkit-scrollbar{display:none}
.chip{height:36px;padding:0 14px;border-radius:18px;border:1px solid var(--line);background:var(--glass);display:flex;align-items:center;gap:8px;font-size:13px;white-space:nowrap;cursor:pointer;flex:none;color:var(--fg)}
.chip.dot{padding-left:7px}
.chip.dot i{width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#ffe2b4 55%,#c89350)}
.chip.dot.off i{background:radial-gradient(circle at 40% 35%,#9a9aa2,#4b4b52)}
.chip.dot.sc i{background:radial-gradient(circle at 40% 35%,#ffd8a8,#b4562e)}
.chip.on{background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent}
.lt{position:relative;height:78px;border-radius:22px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);overflow:hidden;display:flex;align-items:center;gap:12px;padding:0 16px 0 10px;cursor:ew-resize;touch-action:pan-y;flex:none}
.lt .fill{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,rgba(var(--lc),.10),rgba(var(--lc),.34));border-right:2px solid rgba(var(--lc),.9);transition:width .15s linear}
.lt.drag .fill{transition:none}
.lt.off .fill{opacity:0}
.lt{transition:transform .45s ease,border-color .45s ease}.lt.hold{transform:scale(.97);border-color:rgba(var(--accrgb),.85)}
.cdot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:0;background:conic-gradient(red,#ff0,lime,cyan,blue,#f0f,red)}.cdot.ct{background:linear-gradient(90deg,#ffa54f,#dbe8ff)}
.cshade{position:absolute;inset:0;z-index:8;background:rgba(0,0,0,.45)}
.csh{position:absolute;left:0;right:0;bottom:0;z-index:9;background:rgb(18,16,20);border-radius:26px 26px 0 0;border-top:1px solid var(--line);padding:10px 18px calc(22px + var(--dash-bot,0px));display:flex;flex-direction:column;gap:14px}
.csh.in{animation:up .22s ease-out}
.csh .grab{width:40px;height:5px;border-radius:3px;background:rgba(255,255,255,.22);margin:0 auto 2px}
.csh .sh{display:flex;align-items:center;gap:12px}.csh .sh>div:not(.sw){flex:1;min-width:0}.csh .sh b{display:block;font-weight:400;font-size:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.csh .sh small{color:var(--muted);font-size:13px}
.csh .big{width:44px;height:44px;border-radius:50%;flex:none;border:1px solid rgba(255,255,255,.25)}
.csh .seg2{display:flex;border:1px solid var(--line);border-radius:14px;padding:3px;gap:3px}.csh .seg2 div{flex:1;height:34px;border-radius:11px;display:grid;place-items:center;color:var(--muted);font-size:14px;cursor:pointer}.csh .seg2 div.on{background:rgba(255,255,255,.1);color:var(--fg)}
.cwh{position:relative;width:220px;height:220px;margin:0 auto;touch-action:none}.cwh canvas{width:220px;height:220px;border-radius:50%;display:block}
.cknob{position:absolute;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.6);pointer-events:none}
.ctb{position:relative;height:44px;border-radius:22px;background:linear-gradient(90deg,#ffa54f,#ffd6a0 35%,#fff4e6 60%,#dbe8ff);touch-action:none;margin:6px 0}.ctb .cknob{top:50%}
.ctl{display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}
.cbr{display:flex;align-items:center;gap:12px}.cbr>svg{width:22px;height:22px;color:var(--muted);flex:none}
.cbb{position:relative;flex:1;height:36px;border-radius:18px;background:rgba(255,255,255,.08);overflow:hidden;touch-action:none}.cbb i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,rgba(var(--lc),.25),rgba(var(--lc),.85))}.cbb span{position:absolute;right:12px;top:50%;transform:translateY(-50%);font-size:13px;font-variant-numeric:tabular-nums}
.csw{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px}.csw div{aspect-ratio:1;border-radius:50%;border:1px solid rgba(255,255,255,.2);cursor:pointer}.csw div.on{outline:2px solid #fff;outline-offset:2px}
.lt.na{opacity:.38;filter:grayscale(1);pointer-events:none;cursor:not-allowed}.lt.na .fill{opacity:0}.lt.na .pc{font-size:13px;letter-spacing:.06em}
.lt canvas{width:52px;height:52px;flex:none;position:relative}
.nm{position:relative;flex:1;min-width:0}
.nm b{display:block;font-weight:400;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nm small{font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.pc{position:relative;font-size:24px;font-weight:300;font-variant-numeric:tabular-nums;min-width:56px;text-align:right}
.off .pc{color:var(--muted);font-size:18px}
.lgh{display:flex;align-items:center;justify-content:space-between;padding:8px 6px 0;flex:none}.lgh b{display:block;font-size:17px;font-weight:600}.lgh small{color:var(--muted);font-size:12px}.lgh+.lt{margin-top:-2px}
.lt.rn{cursor:default;padding:0 14px}.lt.rn .nm{flex:1;min-width:0}.lt.rn input{width:100%;box-sizing:border-box;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:12px;color:inherit;font:inherit;font-size:16px;padding:8px 10px;margin-bottom:3px}.lt.rn small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lt.rn[data-rl]{padding:0 14px 0 4px;gap:6px;cursor:grab;-webkit-touch-callout:none}.lt.rn[data-rl] input:not(:focus){pointer-events:none}
.grip{width:38px;height:64px;flex:none;display:grid;place-items:center;color:var(--muted);touch-action:none;cursor:grab}.grip svg{width:20px;height:20px}
.lt.rn.arm{transform:scale(.985);border-color:rgba(var(--accrgb),.6)}
.lt.rn.shift{transition:transform .18s ease}.lt.rn.mv{z-index:4;transition:none;cursor:grabbing;background:rgb(40,36,42);border-color:rgba(var(--accrgb),.95);box-shadow:0 18px 34px -8px rgba(0,0,0,.85)}.lt.rn.mv .grip{color:var(--acc)}
.accp .chip{max-width:100%}.accp .chip svg{width:14px;height:14px;flex:none}.accp .chip.no{color:var(--muted);border-style:dashed;text-decoration:line-through}
.sw{position:relative;width:46px;height:28px;border-radius:14px;background:rgba(255,255,255,.14);flex:none;cursor:pointer}
.sw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#bbb;transition:transform .15s}
.sw.on{background:rgba(var(--accrgb),.9)}
.sw.on::after{transform:translateX(18px);background:#fff}
.card{border-radius:22px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);padding:14px;display:flex;flex-direction:column;gap:12px;flex:none}
.row{display:flex;align-items:center;gap:12px}
.gd{gap:14px}.gdh{display:flex;align-items:flex-start;justify-content:space-between}.gdh b{display:block;font-size:18px;font-weight:500}.gdh small{color:var(--muted);font-size:13px}
.gdot{width:10px;height:10px;border-radius:50%;background:#7fd6a0;box-shadow:0 0 10px #7fd6a0;margin-top:6px}
.gd.open .gdot,.gd.opening .gdot,.gd.closing .gdot{background:var(--acc);box-shadow:0 0 12px var(--acc)}.gd.na .gdot{background:#ff8a7a;box-shadow:none}.gd.relay .gdot{display:none}
.gd.opening .gdot,.gd.closing .gdot{animation:gblink 1s ease-in-out infinite}@keyframes gblink{50%{opacity:.3}}
.gdoor{position:relative;aspect-ratio:2/1;border-radius:14px 14px 6px 6px;overflow:hidden;cursor:pointer;border:6px solid rgba(255,255,255,.1);border-bottom-width:0;background:linear-gradient(180deg,rgba(255,196,128,.18),rgba(20,18,22,.9) 70%);box-shadow:inset 0 0 0 1px rgba(0,0,0,.5)}
.gin{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:0 14% 6%}.gin svg{width:100%;fill:rgba(255,255,255,.08)}
.gd.open .gdoor,.gd.opening .gdoor{background:linear-gradient(180deg,rgba(255,206,140,.42),rgba(40,30,24,.9) 75%)}
.gpan{position:absolute;inset:0;background:repeating-linear-gradient(180deg,#c9c3ba 0 calc(25% - 3px),#8f8a82 calc(25% - 3px) 25%);box-shadow:0 4px 10px rgba(0,0,0,.5);transition:transform 1.4s cubic-bezier(.4,0,.2,1)}
.gpan::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.18),transparent 20%,transparent 80%,rgba(0,0,0,.18))}
.gd.relay .gpan{transform:none}
.gbt{display:flex;gap:8px;justify-content:center}.gbt .pill{flex:1;justify-content:center;height:46px;font-size:15px}
.gmain{background:rgba(var(--accrgb),.92) !important;color:#2a2116;border-color:transparent !important}
.u3d{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:pan-y;-webkit-user-select:none;user-select:none}
.u3w{position:absolute;top:0;bottom:0;left:50%;width:min(100%,520px,calc((100dvh - 250px)*1.05));transform:translateX(-50%);perspective:900px}
.u3h{position:absolute;left:4%;top:42%;width:92%;aspect-ratio:1;margin-top:-46%;border-radius:50%;pointer-events:none;opacity:.004;transition:opacity .35s ease;will-change:opacity}
.u3i{position:absolute;left:27%;top:42%;width:46%;aspect-ratio:1;margin-top:-23%;cursor:pointer;will-change:transform,opacity;-webkit-tap-highlight-color:transparent}
.u3i img,.u3i svg{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 14px 18px rgba(0,0,0,.45))}
.u3i svg{fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.u3l{position:absolute;left:0;right:0;top:42%;margin-top:27%;display:flex;flex-direction:column;align-items:center;text-align:center;pointer-events:none;opacity:.004;transition:opacity .35s ease}
.u3l b{font-size:30px;font-weight:500;letter-spacing:.01em;line-height:1.15}
.u3l span{margin-top:4px;font-size:15px;color:var(--muted)}
.u3d.drag .u3l,.u3d.drag .u3h{opacity:.004!important;transition:opacity .15s ease}
.u3dots{position:absolute;left:0;right:0;bottom:16px;display:flex;justify-content:center;align-items:center;gap:10px}
.u3dots i{width:7px;height:7px;border-radius:4px;background:rgba(255,255,255,.3)}
.u3dots i.cur{width:22px;background:rgba(var(--accrgb),.95)}
.u3hd{display:flex;align-items:center;gap:12px;margin:12px 16px 0;padding:8px 16px 8px 8px;border-radius:22px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);cursor:pointer;flex:none}
.u3hd .bk{width:40px;height:40px;border-radius:20px;border:1px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;flex:none}
.u3hd .bk svg{width:20px;height:20px}
.u3hd .ic{width:48px;height:48px;flex:none}
.u3hd .ic img,.u3hd .ic svg{width:100%;height:100%;object-fit:contain}
.u3hd b{display:block;font-size:19px;font-weight:500}
.u3hd small{display:block;font-size:13px;color:var(--muted)}
.ubs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding-bottom:20px}
@media(min-width:700px){.ubs{grid-template-columns:repeat(3,minmax(0,1fr))}}
.ub{display:flex;align-items:center;gap:10px;min-height:68px;padding:10px 14px;border-radius:18px;border:1px solid rgba(255,255,255,.1);background:rgba(16,14,18,.62);cursor:pointer;transition:border-color .3s,background .3s}
.ub .nm{flex:1;min-width:0}.ub b{display:-webkit-box;white-space:normal;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:16px;font-weight:400;line-height:1.2}
.ub small{display:block;font-size:13px;letter-spacing:0;text-transform:none;color:var(--muted);margin-top:2px}
.ub.on{border-color:rgba(var(--accrgb),.55);background:rgba(var(--accrgb),.12)}.ub.on small{color:rgb(var(--accrgb))}
.ub.rd{cursor:default}.ub.rd em{font-style:normal;font-size:19px;font-weight:300;white-space:nowrap}.ub.na{opacity:.45}
.ub:active{transform:scale(.985)}.ub.rd:active{transform:none}
.u5s{flex:none;width:46px;height:24px;border-radius:12px;border:1px solid rgba(241,237,230,.35);position:relative;transition:border-color .3s,background .3s}
.u5s::after{content:"";position:absolute;left:4px;top:4px;width:14px;height:14px;border-radius:7px;background:rgba(241,237,230,.7);transition:transform .3s,background .3s}
.on>.u5s{border-color:rgb(var(--accrgb));background:rgba(var(--accrgb),.14)}.on>.u5s::after{transform:translateX(22px);background:rgb(var(--accrgb))}
.u5{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;-webkit-user-select:none;user-select:none}
.pg>.top,.pg>.seg{position:relative;z-index:1}
.u5::before{content:"";position:absolute;inset:-180px 0 -120px;background:radial-gradient(120% 62% at 50% 40%,rgba(12,10,13,.8),rgba(12,10,13,.92) 70%,rgba(12,10,13,.96));pointer-events:none}
.u5v,.u5g{position:relative;flex:1;min-height:0;touch-action:pan-y;overflow:hidden;cursor:grab;-webkit-tap-highlight-color:transparent}
.u5v canvas{position:absolute;inset:0;width:100%;height:100%;-webkit-mask:linear-gradient(#000 82%,transparent);mask:linear-gradient(#000 82%,transparent)}
.u5w{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:15px}
.u5c{position:relative;flex:none;max-height:52%;display:flex;flex-direction:column;padding:0 22px 14px;width:100%;max-width:560px;margin:0 auto;box-sizing:border-box}
.u5h{flex:none;display:flex;align-items:center;margin:0 -10px 8px;min-height:62px}.u5h>div:nth-child(2){flex:1;min-width:0;text-align:center}
.u5h b{display:block;font-size:28px;font-weight:300;line-height:1.1}.u5h small{display:block;font-size:15px;color:var(--muted);margin-top:4px}
.u5a{width:46px;height:46px;flex:none;display:grid;place-items:center;color:var(--muted);cursor:pointer}.u5a svg{width:20px;height:20px;stroke-width:1.3}
.u5l{overflow-y:auto;min-height:0;scrollbar-width:none}.u5l::-webkit-scrollbar{display:none}
.u5r{display:flex;align-items:center;gap:14px;min-height:58px;border-top:1px solid rgba(241,237,230,.14);cursor:pointer}.u5r.rd{cursor:default}
.u5r .nm{flex:1;min-width:0}.u5r b{display:block;font-size:17px;font-weight:400;line-height:1.2;white-space:normal}.u5r small{display:block;font-size:14px;letter-spacing:0;text-transform:none;color:var(--muted)}.u5r.on small{color:rgb(var(--accrgb))}.u5r.na{opacity:.45}
.u5r em{font-style:normal;font-size:20px;font-weight:300;white-space:nowrap}
.u5d{flex:none;display:flex;justify-content:center;gap:9px;padding-top:12px}.u5d i{width:16px;height:1px;background:rgba(241,237,230,.28)}.u5d i.cur{background:rgb(var(--accrgb))}
@media(min-width:640px) and (orientation:landscape){.u5v{margin-right:min(44%,480px)}.u5v+.u5c{position:absolute;right:0;top:0;bottom:0;width:min(44%,480px);max-height:none;justify-content:center;padding-right:34px}}
.u5g{perspective:1300px;perspective-origin:50% 45%}
.u5p{position:absolute;left:50%;top:48%;width:min(290px,76%);height:min(500px,88%);transform-style:preserve-3d;will-change:transform,opacity}
.u5i{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.4,.1,.2,1)}.u5p.flip .u5i{transform:rotateY(180deg)}
.u5f,.u5e{position:absolute;inset:0;border-radius:22px}.u5e{background:#2b262b;border:1px solid rgba(var(--accrgb),.24);box-sizing:border-box}
.u5f{backface-visibility:hidden;-webkit-backface-visibility:hidden;cursor:pointer}
.u5f.fr{transform-style:preserve-3d;background:linear-gradient(118deg,rgba(255,255,255,.12) 0,rgba(255,255,255,.04) 28%,transparent 28.2%),linear-gradient(170deg,#262128,#131014 60%,#0d0b0e);box-shadow:inset 0 0 0 1px rgba(var(--accrgb),.3)}
.u5f.bk{transform:rotateY(180deg) translateZ(7px);background:linear-gradient(200deg,#241f26,#0f0d10 70%);box-shadow:inset 0 0 0 1px rgba(var(--accrgb),.3);padding:16px 20px;display:flex;flex-direction:column;box-sizing:border-box;cursor:default}
.u5p:not(.flip) .bk,.u5p.flip .fr{pointer-events:none}
.u5b{flex:none;display:flex;align-items:center;gap:10px;min-height:46px;margin:0 0 8px -6px;font-size:21px;font-weight:300;cursor:pointer}.u5b svg{width:20px;height:20px;stroke-width:1.3}
.u5t{position:absolute;left:0;right:0;top:0;height:56%;transform:translateZ(36px)}
.u5t svg{width:100%;height:100%;overflow:visible;fill:none;stroke:rgb(var(--accrgb));stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round;opacity:.5;transition:opacity .6s}.u5p.on .u5t svg{opacity:1}
.u5t::before{content:"";position:absolute;left:10%;top:5%;width:80%;aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,rgba(var(--accrgb),.2),rgba(var(--accrgb),0));opacity:0;transition:opacity .8s}.u5p.on .u5t::before{opacity:1}
.u5t .mv{animation:u5mv 5s linear infinite;animation-play-state:paused}.u5t .dr{stroke-dasharray:7 13;animation:u5dr 1.4s linear infinite;animation-play-state:paused}.u5p.on.fnt .mv,.u5p.on.fnt .dr{animation-play-state:running}
@keyframes u5mv{to{transform:translateX(-60px)}}@keyframes u5dr{to{stroke-dashoffset:-20}}
.u5x{position:absolute;left:24px;right:24px;bottom:24px;transform:translateZ(24px)}.u5x em{display:block;font-style:normal;font-size:60px;font-weight:200;line-height:1;min-height:60px;letter-spacing:-.02em}.u5x b{display:block;font-size:25px;font-weight:300;line-height:1.1;margin-top:10px}.u5x small{display:block;font-size:15px;color:var(--muted);margin-top:3px}
@media(prefers-reduced-motion:reduce){.u5t .mv,.u5t .dr{animation:none}.u5i{transition:none}}
.uth{display:flex;align-items:center;gap:10px;padding:0 0 12px}.uth .bt{width:48px;height:48px;flex:none;border-radius:24px;border:1px solid rgba(241,237,230,.25);display:grid;place-items:center;cursor:pointer}.uth .bt:active{background:rgba(var(--accrgb),.14);border-color:rgb(var(--accrgb))}.uth .bt svg{width:18px;height:18px;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;fill:none}
.uths{flex:1;min-width:0;height:82px;position:relative;touch-action:none;cursor:pointer}.uths .k,.uths .f{position:absolute;left:0;right:0;top:44px;height:4px;border-radius:2px;background:rgba(241,237,230,.12)}.uths .f{right:auto;overflow:hidden;background:none;transition:width .4s}.uths .f::after{content:"";position:absolute;left:0;top:0;bottom:0;width:var(--fw,100%);background:linear-gradient(90deg,#4fb0ee,#ffc27c 38%,#ff8420 72%)}
.uths .n{position:absolute;top:36px;width:20px;height:20px;margin-left:-10px;border-radius:10px;background:rgb(var(--accrgb));box-shadow:0 0 0 5px #100e12}.uths .n em{position:absolute;left:50%;bottom:23px;transform:translateX(-50%);font-style:normal;font-size:24px;font-weight:300;white-space:nowrap}.uths .q{position:absolute;z-index:1;top:63px;font-size:13px;color:var(--muted);transform:translateX(-50%);white-space:nowrap}
.ub.big{grid-column:span 2;display:block;padding:12px 16px 2px;cursor:default}.ub.big:active{transform:none}.ub.big .hd{display:flex;align-items:center;gap:14px;min-height:46px;cursor:pointer}.ub.big .hd.on>.u5s{border-color:rgb(var(--accrgb));background:rgba(var(--accrgb),.14)}.ub.big .hd.on>.u5s::after{transform:translateX(22px);background:rgb(var(--accrgb))}
.s3{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end}
.s3::before{content:"";position:absolute;inset:-180px 0 -120px;background:#0c0a0d;pointer-events:none}
.s3v,.s3l{position:absolute;left:0;right:0;top:calc(var(--dash-top,0px)*-1);height:calc(56% + var(--dash-top,0px));overflow:hidden}
.s3v canvas{position:absolute;inset:0;width:100%;height:100%;-webkit-mask:linear-gradient(#000 82%,transparent);mask:linear-gradient(#000 82%,transparent)}
.s3v::after{content:"";position:absolute;left:0;right:0;top:0;height:150px;background:linear-gradient(rgba(8,8,14,.5),rgba(8,8,14,0));pointer-events:none}
.pg>.seg.s3s{background:rgba(12,11,16,.55)}.pg>.seg.s3s>div:not(.on){color:#e9e4dc}
.s3g{position:absolute;left:0;top:0;z-index:1;pointer-events:none;display:flex;align-items:center;gap:6px;height:26px;padding:0 10px 0 9px;border-radius:13px;background:rgba(12,11,16,.66);font-size:14px;white-space:nowrap;font-variant-numeric:tabular-nums;opacity:0;transition:opacity .5s;will-change:transform}.s3g i{width:7px;height:7px;border-radius:4px;background:var(--c);box-shadow:0 0 8px var(--c)}
.s3w{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:15px}
.s3l{padding:104px 14px 30px;box-sizing:border-box}.s3l svg{width:100%;height:100%;overflow:visible}
.s3t{position:relative;align-self:flex-start;margin:14px 0 auto 20px;text-shadow:0 1px 14px rgba(0,0,0,.6),0 0 3px rgba(0,0,0,.4);pointer-events:none}.s3t.up{margin-top:-43px;max-width:100px}.s3t b{display:block;font-size:30px;font-weight:200;line-height:1}.s3t small{display:block;font-size:14px;line-height:1.2;margin-top:2px}
.s3b{position:relative;flex:none;height:55%;overflow-y:auto;padding:6px 22px 26px;scrollbar-width:none;-webkit-overflow-scrolling:touch;width:100%;max-width:560px;margin:0 auto;box-sizing:border-box}.s3b::-webkit-scrollbar{display:none}
.s3n{text-align:center;font-size:50px;font-weight:200;line-height:1;letter-spacing:-.02em}.s3n i{font-style:normal;font-size:20px;font-weight:300;color:var(--muted);margin-left:6px;letter-spacing:0}
.s3y{font-size:16px;line-height:1.35;color:var(--muted);margin:8px auto 14px;text-align:center;max-width:32ch;min-height:2.7em}
.s3r{display:flex;align-items:center;gap:14px;min-height:58px;border-top:1px solid rgba(241,237,230,.14)}.s3r u{width:7px;height:7px;border-radius:4px;background:var(--c);opacity:.3;flex:none}.s3r.on u{opacity:1;box-shadow:0 0 10px var(--c)}
.s3r .nm{flex:1;min-width:0}.s3r b{display:block;font-size:17px;font-weight:400;line-height:1.2}.s3r small{display:block;font-size:14px;letter-spacing:0;text-transform:none;color:var(--muted)}.s3r em{font-style:normal;font-size:21px;font-weight:300;white-space:nowrap}
.s3r .br{height:2px;background:rgba(241,237,230,.14);margin-top:7px;max-width:180px}.s3r .br i{display:block;height:2px;background:#6cc7f0;transition:width .8s}
.s3h{font-size:15px;color:var(--muted);margin:22px 0 10px}.s3d{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid rgba(241,237,230,.14)}.s3d div{padding:12px 0;border-bottom:1px solid rgba(241,237,230,.14)}.s3d b{display:block;font-size:24px;font-weight:300}.s3d b i{font-style:normal;font-size:14px;color:var(--muted);margin-left:4px}.s3d small{font-size:14px;color:var(--muted)}
.s3f{display:flex;align-items:center;gap:16px;padding-top:18px}.s3f svg{width:58px;height:58px;flex:none}.s3f b{display:block;font-size:17px;font-weight:400}.s3f small{font-size:14px;color:var(--muted);line-height:1.35;display:block;margin-top:2px}
.s3l .ln{fill:none;stroke:rgb(var(--accrgb));stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round}.s3l .wr{fill:none;stroke:rgba(241,237,230,.2);stroke-width:1}
.s3l .fl{fill:none;stroke-width:1.9;stroke-linecap:round;stroke-dasharray:3 13;animation:s3f 1.1s linear infinite}.s3l .rev{animation-direction:reverse}@keyframes s3f{to{stroke-dashoffset:-16}}
.s3l .cp{fill:#f1ede6;font-size:15px;text-anchor:middle}.s3l .sb{fill:#b5aea6;font-size:12.5px;text-anchor:middle}
.s3l .cd{animation:s3c 14s ease-in-out infinite alternate}@keyframes s3c{from{transform:translateX(-10px)}to{transform:translateX(14px)}}.s3l .rn{fill:none;stroke:#a9c8dc;stroke-width:1.1;stroke-linecap:round;stroke-dasharray:7 17;animation:s3r .8s linear infinite}@keyframes s3r{to{stroke-dashoffset:-24}}
@media(prefers-reduced-motion:reduce){.s3l *{animation:none!important}}
@media(min-width:640px) and (orientation:landscape){.s3v,.s3l{right:min(44%,480px);height:calc(100% + var(--dash-top,0px))}.s3b{position:absolute;right:0;top:64px;bottom:0;height:auto;width:min(44%,480px)}}
.ulist{gap:0;padding:4px 14px}.urow{min-height:58px;border-top:1px solid rgba(255,255,255,.08)}.urow:first-child{border-top:0}
.row>svg{width:22px;height:22px;color:var(--muted)}
.hint{font-size:12px;color:var(--muted);text-align:center;padding:2px 16px 6px;overflow-wrap:anywhere}
.empty{color:var(--muted);text-align:center;padding:40px 20px;font-size:15px}
.tabs{display:flex;gap:8px;padding:12px 16px 0;overflow-x:auto;scrollbar-width:none;flex:none}
.tabs::-webkit-scrollbar{display:none}
/* comfort */
.dialw{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:6px 16px;overflow-y:auto}
.dial{position:relative;width:min(260px,72vw);aspect-ratio:1}
.dial svg{width:100%;height:100%}
.dial .c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.dial .c small{font-size:12px;letter-spacing:.18em;text-transform:uppercase}
.dial .c b{font-size:68px;font-weight:300;line-height:1;font-variant-numeric:tabular-nums}
.dial .c b sup{font-size:26px;vertical-align:top;position:relative;top:8px}
.dial .c>span{font-size:13px;color:var(--muted)}
.pm{display:flex;gap:24px}
.pm .ib{width:56px;height:56px}
.pm .ib svg{width:24px;height:24px}
.wrapc{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
.lbl{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
.cfans{width:100%;display:flex;flex-direction:column;gap:10px}.cfans .lbl{padding:0 4px}
.acu{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:2px 16px 4px;flex:none}.acu::-webkit-scrollbar{display:none}.acun{flex:none;width:136px;border-radius:20px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);padding:12px 12px 11px;cursor:pointer;display:flex;flex-direction:column;gap:8px;transition:border-color .2s,background .2s}.acun.acsel{border-color:rgba(var(--accrgb),.85);background:rgba(var(--accrgb),.10)}.acun .u1{display:flex;align-items:center;justify-content:space-between}.acmi{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--line);color:var(--mc)}.acmi svg{width:16px;height:16px}.acun.isoff .acmi{color:var(--muted)}.acun .in{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}.acun b{font-size:14.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.acun small{font-size:12px;color:var(--muted);margin-top:-6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.acun:not(.isoff) small{color:var(--mc)}.accd{gap:14px;padding:16px;border-radius:24px}.achd{display:flex;align-items:center;gap:12px}.achd .nm{flex:1;min-width:0}.achd b{display:block;font-size:19px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.achd .nm small{display:block;font-size:12.5px;letter-spacing:0;text-transform:none;color:var(--muted);margin-top:1px}.acdr{display:flex;align-items:center;justify-content:center;gap:2px;margin:-6px -4px -10px}.acdr .dial{width:198px;flex:none}.acdr .dial .c b{font-size:58px}.acdr .dial .c small{color:var(--mc)}.acdr .dial .c>span{font-size:12px}.accd.off .dial .c b{color:rgba(241,237,230,.35)}.acpm{width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:var(--glass);display:grid;place-items:center;cursor:pointer;color:var(--fg);flex:none;margin-top:96px}.acpm svg{width:22px;height:22px}.acpm:active{background:rgba(var(--accrgb),.25)}.accd.off .acpm{opacity:.35;pointer-events:none}.acst{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.acst>div{display:flex;align-items:center;gap:7px;font-size:13px;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:rgba(241,237,230,.9)}.acst svg{width:15px;height:15px;color:var(--muted)}.acst em{font-style:normal;color:var(--muted)}.acsec{display:flex;flex-direction:column;gap:8px}.acseg{display:grid;grid-template-columns:repeat(auto-fit,minmax(42px,1fr));gap:4px;padding:4px;border-radius:18px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08)}.acseg div{min-height:54px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12px;cursor:pointer;color:rgba(241,237,230,.8);text-align:center;padding:0 2px;transition:background .15s}.acseg div svg{width:18px;height:18px}.acseg div.on{background:rgba(var(--accrgb),.92);color:#2a2116}.acseg.spd div{min-height:40px;font-size:13px}.accd.off .acseg.spd div.on{background:rgba(255,255,255,.14);color:var(--fg)}.acseg div.on.acoff{background:rgba(255,255,255,.2);color:var(--fg)}.acrn .mi{width:36px;height:36px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;color:var(--muted);flex:none}.acrn .mi svg{width:18px;height:18px}
.fico{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;flex:none;color:var(--muted)}.fico svg{width:22px;height:22px}
.card.fon .fico{border-color:rgba(var(--accrgb),.85);color:var(--acc);box-shadow:0 0 18px -6px rgba(var(--accrgb),.8)}.card.fon .fico svg{animation:fspin 1.6s linear infinite}@keyframes fspin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.card.fon .fico svg{animation:none}}
.pmore{display:flex;align-items:center;gap:12px;padding:14px;border-radius:16px;border:1px dashed rgba(var(--accrgb),.55);margin-top:14px;cursor:pointer;color:var(--acc)}.pmore svg{width:22px;height:22px;flex:none}.pmore div{flex:1}.pmore b{display:block;font-weight:500;font-size:15px}.pmore small{display:block;color:var(--muted);font-size:12.5px}
.pmode{display:flex;align-items:center;gap:8px;padding:8px 4px 2px}.pmode .hint{padding:0;text-align:left}
/* shades / media */
.slider{position:relative;height:30px;flex:1;cursor:pointer;touch-action:pan-y}
.slider::before{content:"";position:absolute;left:0;right:0;top:13px;height:4px;border-radius:2px;background:rgba(255,255,255,.16)}
.slider i{position:absolute;left:0;top:13px;height:4px;border-radius:2px;background:var(--acc)}
.slider b{position:absolute;top:4px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.5)}
.art{width:64px;height:64px;border-radius:14px;background:#222 center/cover;flex:none;display:grid;place-items:center;color:var(--muted)}
.art svg{width:26px;height:26px}
.ctrls{display:flex;justify-content:center;gap:18px}
.ctrls .ib{width:48px;height:48px}
.ctrls .ib.big{width:58px;height:58px;background:rgba(var(--accrgb),.9);color:#2a2116;border-color:transparent}
.ctrls .ib svg{width:22px;height:22px}
/* scenes */
/* security */
.alarm{width:min(220px,60vw);aspect-ratio:1;border-radius:50%;border:2px solid var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;margin:6px auto;background:rgba(16,14,18,.5)}
.alarm svg{width:48px;height:48px}
.alarm b{font-weight:400;font-size:22px}
.alarm.armed{border-color:#7fd6a0;color:#7fd6a0}
.alarm.trig{border-color:#ff7a6b;color:#ff7a6b}
.keys{display:grid;grid-template-columns:repeat(3,64px);gap:12px;justify-content:center}
.keys svg{width:26px;height:26px}
.keys div{height:64px;border-radius:50%;border:1px solid var(--line);background:var(--glass);display:grid;place-items:center;font-size:24px;font-weight:300;cursor:pointer}
.code{display:flex;justify-content:center;gap:10px;height:16px}
.code i{width:12px;height:12px;border-radius:50%;border:1px solid var(--fg)}
.code i.f{background:var(--fg)}
/* cameras */
.cams{display:grid;grid-template-columns:1fr;gap:10px}
.cam{position:relative;border-radius:18px;overflow:hidden;background:#111;aspect-ratio:16/9;cursor:pointer}
.cam img{width:100%;height:100%;object-fit:cover;display:block}
.cam span{position:absolute;z-index:1;left:10px;bottom:8px;font-size:13px;background:rgba(0,0,0,.55);padding:3px 9px;border-radius:10px}
.view{position:absolute;inset:0;z-index:6;background:#000;display:flex;flex-direction:column;touch-action:pan-y}
.view .still{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}.view video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:transparent}
.view video{opacity:0;transition:opacity .3s}.view video.on{opacity:1}
.view.inr video,.view.inr .still{animation:camR .28s ease-out}.view.inl video,.view.inl .still{animation:camL .28s ease-out}
@keyframes camR{from{transform:translateX(30%);opacity:0}}@keyframes camL{from{transform:translateX(-30%);opacity:0}}
.vnav{position:absolute;top:50%;width:44px;height:44px;margin-top:-22px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.35);cursor:pointer}.vnav.l{left:8px}.vnav.r{right:8px}.vnav svg{width:22px;height:22px}
.vdots{position:absolute;left:0;right:0;bottom:16px;display:flex;justify-content:center;gap:7px}.vdots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.35)}.vdots i.on{background:#fff}
.vcount{color:var(--muted);font-size:13px;padding-right:14px}
.cam video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s}.cam.on video{opacity:1}
.clive{position:absolute;right:10px;top:8px;font-style:normal;font-size:10.5px;letter-spacing:.08em;background:rgba(214,48,49,.85);padding:2px 7px;border-radius:8px;opacity:0}.cam.on .clive{opacity:1}
.vmsg{position:absolute;left:0;right:0;bottom:24px;text-align:center;font-size:13px;color:var(--muted);padding:0 20px}
.view .top{position:absolute;top:0;left:0;right:0;z-index:2}.view .vnav,.view .vdots{z-index:2}.view .rtchost{position:absolute;inset:0}.view .rtchost webrtc-camera{display:block;width:100%;height:100%}
/* sheets */
.sheet{position:absolute;left:0;right:0;bottom:0;top:64px;z-index:5;background:rgba(16,15,19,.98);border-radius:26px 26px 0 0;border-top:1px solid var(--line);display:flex;flex-direction:column}
.sheet.in{animation:up .22s ease-out}
@keyframes up{from{transform:translateY(30px);opacity:0}}
.shh{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 6px}
.shh b{font-weight:400;font-size:21px}
.shb{flex:1;overflow-y:auto;padding:0 12px 22px;scrollbar-width:none}
.shb::-webkit-scrollbar{display:none}
.rm{display:flex;align-items:center;gap:12px;padding:14px;border-radius:16px;border:1px solid rgba(255,255,255,.1);margin-top:8px;cursor:pointer}
.rm.on{border-color:var(--acc);background:rgba(var(--accrgb),.1)}
.rm b{flex:1;font-weight:400;font-size:16px}
.rm small{color:var(--muted);font-size:13px}
.it{border:1px solid rgba(255,255,255,.1);border-radius:18px;margin-top:8px;overflow:hidden}
.it.open{border-color:rgba(var(--accrgb),.6)}
.ih{display:flex;align-items:center;gap:12px;padding:8px 12px;cursor:pointer}
.ih .now{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;flex:none}
.ih .now svg{width:20px;height:20px}.ih .now img{width:28px;height:28px;object-fit:contain}
.ih b{font-weight:400;font-size:15px;flex:1}
.ih small{font-size:12px;color:var(--muted)}
.cats{display:flex;gap:6px;overflow-x:auto;padding:2px 12px 6px;scrollbar-width:none}
.cats::-webkit-scrollbar{display:none}
.cats .chip{height:32px;padding:0 12px;font-size:12.5px}
.ig{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:4px 10px 12px}
.gh{grid-column:1/-1;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin-top:4px}
.tile{border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:6px 2px;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;min-width:0}
.tile.on{border-color:var(--acc);background:rgba(var(--accrgb),.1)}
.tile i{width:36px;height:36px;display:grid;place-items:center}
.tile i svg{width:22px;height:22px}.tile i img{width:36px;height:36px;object-fit:contain}
.tile span{font-size:10.5px;color:rgba(241,237,230,.82);text-align:center;line-height:1.1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bgs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:4px 4px 12px}
.bgt{cursor:pointer;text-align:center;min-width:0}
.bgt i{display:block;aspect-ratio:16/10;border-radius:10px;background:#222 center/cover;border:2px solid transparent}
.bgt.on i{border-color:var(--acc)}
.bgt small{display:block;font-size:11px;color:var(--muted);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.setrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 4px}
.seg{display:flex;padding:3px;border-radius:19px;background:rgba(255,255,255,.08);align-self:center;flex:none}
.seg div{height:32px;padding:0 16px;border-radius:16px;display:flex;align-items:center;font-size:13px;cursor:pointer;color:var(--muted)}
.seg div.on{background:var(--fg);color:#17161a}
.np{display:flex;gap:14px;align-items:center}
.np .art{width:84px;height:84px;border-radius:16px;box-shadow:0 8px 24px -8px #000}
.npt{min-width:0;flex:1}
.npt b{display:block;font-weight:400;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.npt small{display:block;font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctrls .ib.big{background:var(--fg);color:#17161a}
.vpc{font-size:13px;min-width:38px;text-align:right;font-variant-numeric:tabular-nums}
.spk{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;flex:none}
.spk::-webkit-scrollbar{display:none}
.sk{position:relative;flex:none;width:122px;padding:10px 10px 9px;border-radius:16px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);cursor:pointer}
.sk svg{width:20px;height:20px;color:var(--muted)}
.sk b{display:block;font-weight:400;font-size:13.5px;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sk small{display:block;font-size:11px;color:var(--muted)}
.sk.on{border-color:var(--acc);background:rgba(var(--accrgb),.12)}
.sk.on svg{color:var(--acc)}
.sk.grp{border-color:rgba(var(--accrgb),.5)}
.jn{position:absolute;top:7px;right:7px;width:26px;height:26px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;font-size:15px;line-height:1;color:var(--fg);background:rgba(0,0,0,.25)}
.sk.grp .jn{background:var(--acc);color:#2a2116;border-color:transparent}
.lib{gap:2px}
.li{display:flex;align-items:center;gap:12px;padding:7px 4px;border-radius:12px;cursor:pointer}
.li:active{background:rgba(255,255,255,.06)}
.li .a{width:46px;height:46px;border-radius:10px;flex:none;background:rgba(255,255,255,.07) center/cover;display:grid;place-items:center;color:var(--muted)}
.li .a svg{width:20px;height:20px}
.li.round .a{border-radius:50%}
.li>div:not(.a){min-width:0;flex:1}
.li b{display:block;font-weight:400;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.li small{font-size:12px;color:var(--muted)}
.li>svg{width:18px;height:18px;color:var(--muted)}
.li.now b{color:var(--acc)}
.chip svg[viewBox]{width:14px;height:14px}
.ask{font-size:22px;font-weight:300;text-align:center;padding:10px 0 4px;text-wrap:balance}
.srcs{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.wrm{flex:none;border-radius:22px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);padding:14px 12px 12px}
.wrh{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 6px 12px;margin-bottom:14px;border-bottom:1px solid rgba(255,255,255,.12)}
.wrh b{min-width:0;font-size:22px;line-height:1.2;font-weight:500;color:#fff;overflow-wrap:anywhere}
.wrh small{flex:0 1 auto;min-width:0;max-width:50%;display:flex;align-items:center;gap:7px;font-size:14px;color:#8fe3bf;white-space:nowrap}.wrh small i{width:8px;height:8px;border-radius:50%;background:#5fd3a0;flex:none}
.srcs:has(> .src:only-child){grid-template-columns:minmax(0,190px);justify-content:center}
.src{position:relative;border-radius:20px;padding:12px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer;min-width:0}
.src .lg{height:72px}.src.bare .lg{height:88px}
.src span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,.6)}
.src:active{transform:scale(.97)}
.src span{font-size:14px;text-align:center}
.src.last .lg{filter:drop-shadow(0 0 14px rgba(var(--accrgb),.45))}
.src.on .lg{filter:drop-shadow(0 0 14px rgba(95,211,160,.5))}
.src.on::after{content:"On now";position:absolute;top:-6px;left:50%;transform:translateX(-50%);font-size:10px;letter-spacing:.1em;text-transform:uppercase;background:#5fd3a0;color:#0d2a1e;padding:2px 8px;border-radius:9px;white-space:nowrap}
.src em.inuse{font-style:normal;font-size:11px;color:#ffc861;background:rgba(58,42,10,.85);padding:2px 8px;border-radius:9px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.src.last::after{content:"Last watched";position:absolute;top:-6px;left:50%;transform:translateX(-50%);font-size:10px;letter-spacing:.1em;text-transform:uppercase;background:var(--acc);color:#2a2116;padding:2px 8px;border-radius:9px;white-space:nowrap}
.lg{width:100%;height:70px;border-radius:14px;display:flex;align-items:center;justify-content:center;color:var(--muted);overflow:hidden}
.lg img{width:100%;height:100%;min-width:0;min-height:0;object-fit:contain;filter:drop-shadow(0 2px 8px rgba(0,0,0,.45))}
.lgs{display:grid;place-items:center}
.lg svg{width:34px;height:34px}
.lg.big{width:150px;height:84px;flex:none}
.start{display:flex;flex-direction:column;align-items:center;gap:16px;padding-top:8px}
.chk{width:100%;display:flex;flex-direction:column;gap:8px}
.chk h3{font-weight:400;font-size:18px;margin:0 0 4px;text-align:center}
.st{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:rgba(16,14,18,.62);border:1px solid rgba(255,255,255,.1);font-size:14.5px}
.st i{width:24px;height:24px;border-radius:50%;border:1.5px solid rgba(255,255,255,.3);display:grid;place-items:center;font-style:normal;font-size:13px;flex:none}
.st small{margin-left:auto;font-size:12px;color:var(--muted)}
.st.wait{opacity:.45}
.st.go i{border-color:var(--acc);border-top-color:transparent;animation:spin .8s linear infinite}
.st.done i,.st.skip i{background:#7fd6a0;border-color:#7fd6a0;color:#10301c}
.st.fail i{background:#ff8a7a;border-color:#ff8a7a;color:#3a0f0a}
@keyframes spin{to{transform:rotate(360deg)}}
.nowc{display:flex;align-items:center;gap:12px}
.nowc .lg{width:64px;height:46px;flex:none}
.nowc>div:not(.lg){flex:1;min-width:0}
.nowc b{display:block;font-weight:400;font-size:17px}
.nowc small{font-size:12.5px;color:var(--muted)}
.two{display:flex;gap:8px}
.two .chip{flex:1;justify-content:center}
.dpad{position:relative;width:212px;height:212px;margin:4px auto 0;border-radius:50%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);touch-action:none}
.dk{position:absolute;width:62px;height:62px;display:grid;place-items:center;cursor:pointer;border-radius:50%;color:rgba(255,255,255,.88)}
.dk.down,.dk:active{background:rgba(255,255,255,.12)}
.dk svg{width:26px;height:26px}
.dk.u{top:4px;left:75px}.dk.d{bottom:4px;left:75px}.dk.l{left:4px;top:75px}.dk.r{right:4px;top:75px}
.okk{position:absolute;left:56px;top:56px;width:100px;height:100px;border-radius:50%;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);display:grid;place-items:center;font-size:17px;letter-spacing:.08em;cursor:pointer}
.pkb{padding:4px 4px 12px 12px;margin:-2px 0 6px;border-left:2px solid rgba(var(--accrgb),.35)}.pkb .chip,.stp .chip.cd{max-width:100%;height:auto;min-height:36px;white-space:normal;text-align:left}
.wpad{position:relative}
.wpt{position:absolute;right:-4px;top:0;width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:rgba(255,255,255,.06);display:grid;place-items:center;font-size:15px;cursor:pointer;z-index:1}.wpt svg{width:24px;height:24px}.wpt:active{background:rgba(var(--accrgb),.35)}
.wpn{position:absolute;left:0;top:11px;font-size:19px;color:var(--acc);letter-spacing:.04em}
.wch{position:absolute;right:-4px;bottom:0;width:46px;height:150px;border-radius:23px;border:1px solid var(--line);background:rgba(255,255,255,.06);display:flex;flex-direction:column;align-items:stretch;text-align:center;font-size:12.5px;color:var(--muted);overflow:hidden;user-select:none;-webkit-user-select:none}
.wch div{flex:1;display:grid;place-items:center;cursor:pointer;color:var(--fg)}.wch svg{width:22px;height:22px}.wch div:active{background:rgba(var(--accrgb),.35)}
.npad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(212px,100% - 104px);margin:4px auto 0;touch-action:manipulation}
.npad div{height:47px;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);display:grid;place-items:center;font-size:23px;font-weight:300;cursor:pointer;user-select:none;-webkit-user-select:none}
.npad div:active{background:rgba(var(--accrgb),.35)}.npad .k{font-size:16px;font-weight:400;letter-spacing:.06em}.npad .no,.wch .no{opacity:.28;pointer-events:none}.npad .z{visibility:hidden}
.okk:active{background:rgba(var(--accrgb),.35)}
.wmore{display:flex;gap:7px}.wmore div{flex:1;min-width:0;height:44px;border-radius:16px;border:1px solid var(--line);background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;gap:5px;font-size:14px;cursor:pointer;user-select:none;-webkit-user-select:none}
.wmore div:active{background:rgba(var(--accrgb),.35)}.wmore svg{width:19px;height:19px}.wmore i{width:9px;height:9px;border-radius:50%;background:#e5484d;flex:none}
.wkeys{display:flex;justify-content:space-between;padding:0 4px}
.wkeys .ib{width:46px;height:46px}
.wkeys .ib.big{background:var(--fg);color:#17161a;border-color:transparent}
.wvol{display:flex;align-items:center;gap:10px}
.wvol .ib{width:52px;height:52px}
.wvol .ib.down{background:rgba(255,255,255,.14)}
.wvol .ib svg{width:22px;height:22px}
.wvol .n{flex:1;text-align:center;font-size:13px;color:var(--muted);min-width:0}
.wvol .n i{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.14);margin:7px 6px 0;overflow:hidden}.wvol .n i u{display:block;height:100%;background:var(--acc);border-radius:2px;transition:width .2s}
.wvol .ib.on{color:#2a2116;background:var(--acc);border-color:transparent}
.wst{display:inline-flex;align-items:center;gap:7px;min-width:0}.wst::before{content:"";width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.35);flex:none}
.wrapc>.wst{font-size:13.5px}.wst.on::before{background:#5fd3a0;box-shadow:0 0 8px rgba(95,211,160,.8)}.wst.off::before{background:#ffb45e}.wst.go::before{background:none;border:1.5px solid var(--acc);border-top-color:transparent;width:11px;height:11px;animation:spin .8s linear infinite}
.wtv{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;font-size:14px;color:rgba(241,237,230,.82);margin:-4px 0 8px}
.wnow .nowc .lg{width:76px;height:52px}.wnow .nowc b{font-size:20px}.wnow .nowc .ib.pw{flex:none}.wnow .nowc small{display:block;font-size:13.5px;color:rgba(241,237,230,.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib.pw{width:48px;height:48px;color:#ff9a8a;border-color:rgba(255,138,122,.45)}.ib.pw:active{background:rgba(255,138,122,.25)}.ib.pw svg{width:22px;height:22px}
.wseg{cursor:pointer;display:flex;flex-direction:column;gap:8px;font-size:13.5px}.wseg>div:first-child{display:flex;gap:4px}
.wseg i{flex:1;height:4px;border-radius:2px;background:rgba(255,255,255,.16)}.wseg i.done,.wseg i.skip{background:#7fd6a0}.wseg i.fail{background:#ff8a7a}.wseg i.go{background:var(--acc);animation:gblink 1s ease-in-out infinite}
.wseg>div:last-child{display:flex;justify-content:space-between;gap:10px;color:rgba(241,237,230,.85)}.wseg em{font-style:normal;color:var(--muted);flex:none}
.wsteps{display:flex;flex-direction:column;gap:6px}.wsteps .st{padding:7px 10px;font-size:14px;background:rgba(255,255,255,.04)}
.wsrc{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px;flex:none}.wsrc::-webkit-scrollbar{display:none}
.wsrc div[data-act]{flex:1 0 76px;max-width:150px;height:62px;border-radius:16px;border:1px solid rgba(255,255,255,.12);background:rgba(16,14,18,.62);padding:7px 5px;cursor:pointer;display:grid;place-items:center;font-size:12.5px;text-align:center;overflow:hidden}
.wsrc div.on{border-color:var(--acc);background:rgba(var(--accrgb),.14)}.wsrc .lg{height:26px;border-radius:0}.wsrc .lg svg{width:22px;height:22px}.wsrc .bare .lg{height:44px}.wsrc span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wwarn{border-color:rgba(255,180,94,.5);background:rgba(52,36,14,.82)}.wwarn b{font-weight:500;font-size:16px}.wwarn small{display:block;font-size:13.5px;color:rgba(241,237,230,.82);margin-top:2px;line-height:1.4}
.whelp{text-align:center;font-size:14px;color:rgba(241,237,230,.75);padding:8px;cursor:pointer;flex:none}
.wfix{display:flex;align-items:center;gap:12px;padding:11px 2px;border-top:1px solid rgba(255,255,255,.1);cursor:pointer}.wfix:first-of-type{border-top:0}.wfix>div{flex:1;min-width:0}.wfix b{display:block;font-weight:400;font-size:15.5px}.wfix small{font-size:13px;color:var(--muted)}.wfix svg{width:18px;height:18px;color:var(--muted)}
.wbar{display:flex;align-items:center;gap:8px;margin:12px 16px 0;padding:8px 8px 8px 12px;border-radius:22px;border:1px solid rgba(255,255,255,.16);background:rgba(16,14,18,.74);flex:none}
.wbar .t{flex:1;min-width:0;display:flex;align-items:center;gap:12px;cursor:pointer}.wbar .lg{width:50px;height:36px;flex:none;border-radius:0}.wbar .t>div:last-child{min-width:0}.wbar b{display:block;font-weight:400;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wbar small{font-size:12.5px;color:rgba(241,237,230,.75);max-width:100%}.wbar small>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wbar .ib{width:42px;height:42px}.wbar .ib.down{background:rgba(255,255,255,.2)}
.wrh .ib{width:40px;height:40px}.wrh .r{display:flex;align-items:center;gap:12px;min-width:0}.wrh .r .wst{font-size:14px;color:rgba(241,237,230,.8)}
.flow{border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:4px;background:rgba(255,255,255,.03)}.flow .seg{align-self:stretch;margin-bottom:6px}.flow .seg div{flex:1;justify-content:center;padding:0 6px}
.flr{display:flex;align-items:baseline;gap:10px;padding:6px 2px;font-size:14px}.flr i{width:20px;height:20px;border-radius:50%;flex:none;display:grid;place-items:center;font-style:normal;font-size:11.5px;background:#7fd6a0;color:#10301c;align-self:flex-start}.flr.no i{background:none;border:1.5px solid rgba(255,255,255,.28);color:var(--muted)}.flr>span{flex:1;min-width:0}.flr.no>span{color:var(--muted)}.flr small{color:var(--muted);font-size:12.5px;text-align:right;max-width:48%}
.warnt{font-size:13px;line-height:1.45;color:#ffc27a;text-align:left}
.tvc{border:1px solid rgba(var(--accrgb),.45);border-radius:18px;background:rgba(var(--accrgb),.05);padding:12px;display:flex;flex-direction:column;gap:10px;margin:8px 0}.tvc .r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:14px}.tvc .r>span:first-child:not(.wst){flex:0 0 100px;color:var(--muted);font-size:13px}.tvc .r.w>span:first-child{flex:1 0 100%}.tvc .r b{font-weight:500}.tvc select,.tvc input{flex:1;min-width:150px}.tvc .seg{flex:1;min-width:0}.tvc .seg div{flex:1;justify-content:center;height:30px;padding:0 6px;font-size:12.5px;white-space:nowrap}.tvc .wst{font-size:13.5px}
.pwb{display:flex;flex-direction:column;gap:8px;padding:2px 0 12px 10px;margin:0 0 4px 4px;border-left:2px solid rgba(var(--accrgb),.35);font-size:13px}.pwb .r{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pwb .r>span:first-child{color:var(--muted);flex:0 0 108px}.pwb .seg div{height:28px;padding:0 12px;font-size:12.5px}.pwb select{flex:1;min-width:140px}
.wvol .n b{display:block;font-weight:400;font-size:15px;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.inp{width:100%;height:42px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:var(--fg);font:inherit;font-size:16px;padding:0 12px;outline:none}
.inp:focus{border-color:var(--acc)}
.sbody{padding:4px 12px 14px;display:flex;flex-direction:column;gap:8px}
.stp{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px;border:1px solid rgba(255,255,255,.1);border-radius:14px}
.stp .inp{height:38px;font-size:14px;flex:1;min-width:120px}
.stp .sel,.sel{flex:0 0 auto;width:auto;min-width:0;padding:0 8px;height:38px;font-size:14px}
.stp .sel.opts{flex:1;min-width:140px;max-width:100%}
.ib.sm{width:32px;height:32px}
.ib.sm svg{width:15px;height:15px}
.lgs img{width:28px;height:28px;object-fit:contain}
.rtr{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid rgba(255,255,255,.1);border-radius:14px}
.rtr .chip{align-self:flex-end}
.chip svg{width:14px;height:14px}
.lup{border-radius:18px;height:200px;display:grid;place-items:center;padding:18px;background:linear-gradient(160deg,rgba(40,36,44,.9),rgba(12,11,14,.95)),repeating-conic-gradient(rgba(255,255,255,.04) 0 25%,transparent 0 50%) 0 0/16px 16px}
.lup img{width:100%;height:100%;object-fit:contain;min-height:0}
.tile{position:relative}.tile.up{border-style:dashed}.tile .tdel{position:absolute;top:-5px;right:-5px;width:20px;height:20px;border-radius:50%;background:#3a3438;display:grid;place-items:center}.tile .tdel svg{width:11px;height:11px}
.rng{width:100%;accent-color:var(--acc)}
.bgt{position:relative}.bgt.up i{display:grid;place-items:center;border:1.5px dashed rgba(255,255,255,.3);background:rgba(255,255,255,.04)}.bgt.up i svg{width:22px;height:22px}.bgt .tdel{position:absolute;top:-5px;right:-5px;width:20px;height:20px;border-radius:50%;background:#3a3438;display:grid;place-items:center}.bgt .tdel svg{width:11px;height:11px}
.hsc{padding:0 16px 4px;margin-top:auto}.hsc+.bot{margin-top:0}
.ib.hid{background:none;border-color:transparent;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;-webkit-tap-highlight-color:transparent}
.shx{display:flex;align-items:center;gap:6px}
.ppl{display:flex;gap:14px;padding:14px 20px 2px;overflow-x:auto;scrollbar-width:none;flex:none}
.pp{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:48px;opacity:.5;filter:grayscale(1);transition:opacity .4s,filter .4s}
.pp.home{opacity:1;filter:none}
.pp .av{position:relative;width:40px;height:40px;border-radius:50%;border:1.5px solid rgba(255,255,255,.28);background:rgba(16,14,18,.55);display:grid;place-items:center}
.pp.home .av{border-color:rgba(127,214,160,.9);box-shadow:0 0 14px rgba(127,214,160,.25)}
.pp .av img{width:100%;height:100%;border-radius:50%;object-fit:cover}.pp .av span{font-size:16px}
.pp .av i{position:absolute;right:-1px;bottom:-1px;width:11px;height:11px;border-radius:50%;background:#77736d;border:2px solid #15131a}
.pp.home .av i{background:#7fd6a0}
.pp b{font-size:12px;font-weight:500;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pp small{font-size:10.5px;color:var(--muted);margin-top:-3px;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.solar .sh{display:flex;align-items:baseline;justify-content:space-between;padding:2px 4px 0}.solar .sh b{font-weight:500;font-size:17px}.solar .sh small{color:var(--muted);font-size:12.5px}
.sbox{position:relative;width:100%;aspect-ratio:6/5;margin-top:-4px}
.sflow{position:absolute;inset:0;width:100%;height:100%}
.sflow .fl{stroke:rgba(255,255,255,.12);stroke-width:2;fill:none}
.sflow .fd{stroke-width:3;stroke-linecap:round;stroke-dasharray:0.1 16;animation:fdot linear infinite;filter:drop-shadow(0 0 4px currentColor)}
.sflow .fd.rev{animation-direction:reverse}
@keyframes fdot{to{stroke-dashoffset:-16.1}}
.sflow .hub{fill:rgba(16,14,18,.9);stroke:rgba(var(--accrgb),.8);stroke-width:2}
.sn{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}
.sn .si{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:rgba(16,14,18,.78);border:1.5px solid var(--c);box-shadow:0 0 18px -4px var(--c);margin-bottom:3px}
.sn svg{width:26px;height:26px;fill:none;stroke:var(--c);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.sn svg .bf{fill:var(--c);stroke:none}
.sn b{font-size:15px;font-weight:500}.sn small{font-size:11px;color:var(--muted);white-space:nowrap}
.sn.pv{--c:#f2b84b}.sn.gr{--c:#5fd3a0}.sn.hm{--c:#c9b6ff}.sn.bt{--c:#6cc7f0}
.stot{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.stot div{border-radius:14px;background:rgba(255,255,255,.05);padding:8px 4px;text-align:center;border-top:2px solid var(--c)}
.stot div.pv{--c:#f2b84b}.stot div.gr{--c:#5fd3a0}.stot div.hm{--c:#c9b6ff}
.stot b{display:block;font-size:15px;font-weight:500}.stot b i{font-style:normal;font-size:10px;color:var(--muted);margin-left:2px}.stot small{font-size:11px;color:var(--muted)}
.efc-host{margin:0 -6px}
.srow{display:flex;align-items:center;justify-content:space-between;gap:8px}.srow small{color:var(--muted);font-size:12.5px}
.lblr{display:flex;align-items:center;justify-content:space-between;padding-right:4px}.lnk{display:inline-flex;align-items:center;gap:5px;font-size:13px;color:var(--acc);cursor:pointer}.lnk svg{width:14px;height:14px}
.spr{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;background:rgba(16,14,18,.55);border:1px solid rgba(255,255,255,.1);margin-bottom:6px}.spr.on{border-color:rgba(var(--accrgb),.7)}.spr>svg{width:20px;height:20px;flex:none;opacity:.8}
.spr .nm{flex:1;min-width:0}.spr input{width:100%;box-sizing:border-box;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:10px;color:inherit;font:inherit;font-size:16px;padding:7px 9px}.spr small{display:block;color:var(--muted);font-size:11.5px;margin-top:2px}.spr .chip{flex:none}
.pick{position:absolute;inset:0;z-index:7;background:rgb(16,15,19);border-radius:26px 26px 0 0;display:flex;flex-direction:column}
.msg{position:absolute;left:50%;bottom:calc(76px + var(--dash-bot,0px));transform:translateX(-50%);background:rgba(20,20,24,.95);border:1px solid var(--line);padding:9px 16px;border-radius:18px;font-size:14px;z-index:9;white-space:nowrap;pointer-events:none}

/* homes, timers, own scenes */
.hm{display:block;font-size:10.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--acc);line-height:1;margin-bottom:3px}
.room.two{flex-direction:column;align-items:flex-start;gap:0}.room.two .rn{display:flex;align-items:center;gap:6px}.room .rn svg{width:14px;height:14px}
.ghd{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);padding:18px 6px 0}
.hcard{display:flex;align-items:center;gap:14px;padding:14px;border-radius:18px;border:1px solid rgba(255,255,255,.1);margin-top:10px;cursor:pointer;background:#222 center/cover;position:relative;overflow:hidden;min-height:82px}
.hcard::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,9,12,.92),rgba(10,9,12,.5))}
.hcard>*{position:relative}.hcard.on{border-color:var(--acc)}
.hcard .av{width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.3);display:grid;place-items:center;flex:none}
.hcard.on .av{border-color:var(--acc);color:var(--acc);background:rgba(var(--accrgb),.12)}
.hcard .av svg{width:22px;height:22px}.hcard b{display:block;font-weight:400;font-size:18px}.hcard small{color:var(--muted);font-size:12.5px}
.hcard .ck{margin-left:auto;color:var(--acc)}.hcard .ck svg{width:20px;height:20px}
.rt{display:flex;align-items:center;gap:12px;flex:none}
.rt .av{width:44px;height:44px;border-radius:50%;border:1px solid rgba(var(--accrgb),.5);background:rgba(var(--accrgb),.1);display:grid;place-items:center;color:var(--acc);flex:none;cursor:pointer}
.rt .av svg{width:22px;height:22px}
.rt .tx{flex:1;min-width:0;cursor:pointer}.rt .tx b{display:block;font-weight:400;font-size:16px}
.rt .tx small{display:block;color:var(--muted);font-size:12.5px;line-height:1.45;margin-top:2px}.rt .tx em{font-style:normal;color:var(--acc)}
.rt.off .av{border-color:var(--line);background:transparent;color:var(--muted)}.rt.off .tx em{color:var(--muted)}
.devs{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.devs span{display:flex;align-items:center;gap:5px;font-size:11.5px;color:rgba(241,237,230,.8);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:2px 8px 2px 6px}
.devs svg{width:13px;height:13px;color:var(--acc)}
.gold{background:rgba(var(--accrgb),.92)!important;color:#2a2116!important;border-color:transparent!important}
.addb{display:flex;align-items:center;justify-content:center;gap:8px;height:50px;border-radius:18px;border:1px dashed rgba(255,255,255,.25);color:var(--acc);font-size:14px;cursor:pointer;flex:none;margin-top:8px}
.addb svg{width:18px;height:18px}
.tsv{display:flex;color:var(--acc)}.tsv svg{width:20px;height:20px}.tsx{display:flex;color:var(--muted);cursor:pointer;padding:6px}.tsx svg{width:18px;height:18px}
.ev{border-left:3px solid var(--acc)}.ev.of{border-left-color:rgba(255,255,255,.3)}
.evh{display:flex;align-items:center;gap:10px}.evh>svg{width:20px;height:20px;color:var(--acc)}.evh b{flex:1;font-weight:400;font-size:16px;min-width:0}
.segf{display:flex;padding:3px;border-radius:19px;background:rgba(255,255,255,.08)}
.segf div{flex:1;height:34px;border-radius:17px;display:flex;align-items:center;justify-content:center;font-size:13px;cursor:pointer;color:var(--muted);text-align:center}
.segf div.on{background:var(--fg);color:#17161a}
.dch{display:flex;gap:5px}.dch div{flex:1;height:36px;border-radius:18px;border:1px solid var(--line);display:grid;place-items:center;font-size:12.5px;cursor:pointer}
.dch div.on{background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent}
.tbig{font-size:18px;font-weight:300;text-align:center;flex:1}
.inp.tin{height:52px;font-size:26px;font-weight:300;text-align:center;color-scheme:dark}
.pkr{display:flex;align-items:center;gap:12px;min-height:50px;border-top:1px solid rgba(255,255,255,.07);cursor:pointer}
.pkr>svg{width:20px;height:20px;color:var(--muted)}.pkr span{flex:1}.pkr.on>svg{color:var(--acc)}
.pkr .tick{width:24px;height:24px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;font-style:normal}
.pkr.on .tick{background:var(--acc);border-color:transparent;color:#2a2116}.pkr .tick svg{width:15px;height:15px}


.sic{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.sic div{aspect-ratio:1;border-radius:16px;border:1px solid var(--line);display:grid;place-items:center;cursor:pointer}.sic svg{width:24px;height:24px}
.sic div.on{border-color:var(--acc);color:var(--acc);background:rgba(var(--accrgb),.1)}
.rrow{display:grid;grid-template-columns:auto 1fr 46px;align-items:center;gap:12px;font-size:13px;color:var(--muted)}.rrow b{font-weight:400;color:var(--fg);text-align:right}
.rrow .rng{width:100%;accent-color:var(--acc)}

/* the installer's logo */
.brand{display:block;width:auto;max-width:46%;object-fit:contain;object-position:right bottom;opacity:.92;filter:drop-shadow(0 2px 6px rgba(0,0,0,.45));pointer-events:none}
.brand.s{height:34px}.brand.m{height:46px}.brand.l{height:60px}
.brand.wh{filter:brightness(0) invert(1) drop-shadow(0 2px 6px rgba(0,0,0,.45));opacity:.88}
.bprev{display:flex;justify-content:flex-end;align-items:flex-end;min-height:66px;padding:10px 14px;border-radius:16px;background:linear-gradient(180deg,rgba(8,8,12,.2),rgba(8,8,12,.85)),#2a2622}
.bprev .brand{max-width:70%}
`;

// ---- logo cut-out (as in AR Lighting Scenes): takes a plain background off an
// uploaded logo. The background colour is read from the picture's edge; only
// background joined to the edge goes (a white mark inside the logo stays), edges
// get soft alpha with the background un-mixed (no halo on the dark dash), then
// the logo is trimmed to its own shape.
function logoCutout(src, opt) {
  const W = src.width, H = src.height;
  const g0 = src.getContext("2d", { willReadFrequently: true });
  const im = g0.getImageData(0, 0, W, H);
  const d = im.data, n = W * H;
  // edge pixels: already transparent? plain background?
  const edge = [];
  for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x);
  for (let y = 1; y < H - 1; y++) edge.push(y * W, y * W + W - 1);
  let clear = 0;
  for (const i of edge) if (d[i * 4 + 3] < 200) clear++;
  const hasAlpha = opt.info ? opt.info.hasAlpha : clear > edge.length * 0.3;
  const ch = [[], [], []];
  for (const i of edge) if (d[i * 4 + 3] >= 200) for (let c = 0; c < 3; c++) ch[c].push(d[i * 4 + c]);
  const med = (a) => { if (!a.length) return 255; a.sort((x, y) => x - y); return a[a.length >> 1]; };
  const bg = opt.info ? opt.info.bg : [med(ch[0]), med(ch[1]), med(ch[2])];
  const dist = (i) => { const r = d[i * 4] - bg[0], gg = d[i * 4 + 1] - bg[1], b = d[i * 4 + 2] - bg[2]; return Math.sqrt(r * r + gg * gg + b * b); };
  let near = 0, opq = 0;
  for (const i of edge) if (d[i * 4 + 3] >= 200) { opq++; if (dist(i) < 40) near++; }
  const plain = opq > 0 && near / opq > 0.6;
  const info = opt.info ? Object.assign({}, opt.info) : { hasAlpha, plain, bg };
  const A = new Float32Array(n); // 0..1 alpha from the colour
  for (let i = 0; i < n; i++) A[i] = d[i * 4 + 3] / 255;
  if (opt.remove && !hasAlpha) {
    const hi = opt.tol, lo = opt.tol * 0.45;
    const D = new Float32Array(n);
    for (let i = 0; i < n; i++) D[i] = d[i * 4 + 3] < 128 ? 0 : dist(i); // empty room around a zoomed-out picture is background
    const inBg = new Uint8Array(n);
    if (opt.holes) {
      for (let i = 0; i < n; i++) if (D[i] < hi) inBg[i] = 1;
    } else {
      const q = new Int32Array(n);
      let qh = 0, qt = 0;
      for (const i of edge) if (!inBg[i] && D[i] < hi) { inBg[i] = 1; q[qt++] = i; }
      while (qh < qt) {
        const i = q[qh++], x = i % W, y = (i / W) | 0;
        // spread only through clear background: soft edge pixels are taken but
        // don't carry on, so a thin outline can't leak into the icon
        if (D[i] >= lo) continue;
        const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
        for (const j of nb) if (j >= 0 && !inBg[j] && D[j] < hi) { inBg[j] = 1; q[qt++] = j; }
      }
    }
    // the cut edge: background pixels that aren't clear, and icon pixels up to
    // 2 px from the background (the blend between icon and background)
    const near = inBg.slice();
    for (let k = 0; k < 2; k++) {
      const nx = near.slice();
      for (let i = 0; i < n; i++) {
        if (near[i]) continue;
        const x = i % W, y = (i / W) | 0;
        if ((x > 0 && near[i - 1]) || (x < W - 1 && near[i + 1]) || (y > 0 && near[i - W]) || (y < H - 1 && near[i + W])) nx[i] = 1;
      }
      near.set(nx);
    }
    const floor = lo * 0.5; // JPEG noise in the background
    for (let i = 0; i < n; i++) {
      if (inBg[i] && D[i] < lo) { A[i] = 0; continue; }
      if (!near[i]) continue;
      // how far this pixel is from the background, against the icon colour next to it
      const x = i % W, y = (i / W) | 0;
      let fg = 0;
      for (let dy = -3; dy <= 3; dy++) {
        const yy = y + dy; if (yy < 0 || yy >= H) continue;
        for (let dx = -3; dx <= 3; dx++) {
          const xx = x + dx; if (xx < 0 || xx >= W) continue;
          const j = yy * W + xx;
          if (!inBg[j] && D[j] > fg) fg = D[j];
        }
      }
      if (fg <= hi) fg = Math.max(fg, D[i]); // no solid icon colour close by
      if (fg <= floor) continue;
      const a = Math.max(0, Math.min(1, (D[i] - floor) / (fg - floor)));
      A[i] = Math.min(A[i], a);
      if (a > 0 && a < 1) {
        // un-mix the background from the edge colour (no white fringe)
        for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.max(0, Math.min(255, Math.round((d[i * 4 + c] - (1 - a) * bg[c]) / a)));
      }
    }
    // smooth the cut edge a touch (1-2-1), never adding alpha the colour didn't have
    const B = new Float32Array(n);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let s = 0, w = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy; if (yy < 0 || yy >= H) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx; if (xx < 0 || xx >= W) continue;
            const k = (dx ? 1 : 2) * (dy ? 1 : 2); s += A[yy * W + xx] * k; w += k;
          }
        }
        B[y * W + x] = Math.min(A[y * W + x], (A[y * W + x] + s / w) / 2);
      }
    for (let i = 0; i < n; i++) A[i] = B[i];
  }
  let lum = 0, cnt = 0;
  for (let i = 0; i < n; i++) {
    d[i * 4 + 3] = Math.round(A[i] * 255);
    if (A[i] > 0.9) { lum += 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]; cnt++; }
    if (opt.white && A[i] > 0) { d[i * 4] = 255; d[i * 4 + 1] = 255; d[i * 4 + 2] = 255; }
  }
  info.dark = cnt > 0 && lum / cnt < 80; // hard to see on the dark panel
  const tmp = document.createElement("canvas");
  tmp.width = W; tmp.height = H;
  tmp.getContext("2d").putImageData(im, 0, 0);
  // trim to the icon and centre it with a little room around
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const out = document.createElement("canvas");
  if (x1 < 0) { out.width = out.height = 8; info.empty = true; return { canvas: out, info }; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, sc = Math.min(1, opt.size / Math.max(bw, bh)), pad = Math.round(Math.max(bw, bh) * sc * 0.03);
  out.width = Math.round(bw * sc) + pad * 2; out.height = Math.round(bh * sc) + pad * 2;
  const g = out.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(tmp, x0, y0, bw, bh, pad, pad, bw * sc, bh * sc);
  return { canvas: out, info };
}

const LOCKS = new Set(); // the full-screen dashes on the page now
class Ar4cDash extends HTMLElement {
  static getStubConfig() { return {}; }
  setConfig(c) { this._cfg = Object.assign({}, c || {}); if (this._ready) this._load(); if (this.isConnected) this._fullScreen(); }
  // full_screen: on its own dashboard the dash fills the phone and Home Assistant's
  // title bar is hidden (shown again while the dashboard is being edited)
  // full screen on a phone: the top bar goes below the status bar (where taps don't
  // reach) and Room Off above the gesture bar
  _safe() {
    this.style.setProperty("--dash-top", "max(var(--safe-area-inset-top, 0px), env(safe-area-inset-top, 0px), 26px)");
    this.style.setProperty("--dash-bot", "max(var(--safe-area-inset-bottom, 0px), env(safe-area-inset-bottom, 0px))");
  }
  _fullScreen(off) {
    const fs = !off && this._cfg && this._cfg.full_screen;
    if (fs) { this.style.setProperty("--dash-h", "100dvh"); this.style.setProperty("--dash-r", "0"); this._safe(); }
    let n = this, root = null;
    for (let i = 0; i < 40 && n; i++) { if (n.tagName === "HUI-ROOT") { root = n; break; } n = n.parentNode || n.host; }
    if (!root || !root.shadowRoot) return;
    const edit = !!(root.lovelace && root.lovelace.editMode);
    let st = root.shadowRoot.getElementById("ar4c-fs");
    if (fs && !edit) {
      if (!st) {
        st = document.createElement("style"); st.id = "ar4c-fs";
        st.textContent = ":host{--header-height:0px !important}.header,.toolbar{display:none !important}#view,hui-view-container{padding-top:0 !important;padding-bottom:0 !important;min-height:100dvh !important}";
        root.shadowRoot.appendChild(st);
      }
    } else if (st) st.remove();
    this._lock(!!fs && !edit);
  }
  // full screen: the page itself never moves, only the lists inside it. Home Assistant
  // adds the phone's bottom safe area under the dash, which left a page a little taller
  // than the screen (the white bar), and an iPhone bounces the page even when it fits.
  // The setup is also what the sidebar guard looks at: on another dashboard, or while
  // this one is being edited, Home Assistant works as it always does.
  _lock(on) {
    if (on === this._locked) return;
    this._locked = on;
    if (on) LOCKS.add(this); else LOCKS.delete(this);
    let st = document.getElementById("ar4c-lock");
    if (LOCKS.size && !st) {
      st = document.createElement("style"); st.id = "ar4c-lock";
      st.textContent = "html,body{overflow:hidden !important;overscroll-behavior:none !important}";
      document.head.appendChild(st);
      window.scrollTo(0, 0);
    } else if (!LOCKS.size && st) st.remove();
    if (!this._guard) this._guard = (ev) => this._sidebarGuard(ev);
    window[on ? "addEventListener" : "removeEventListener"]("hass-toggle-menu", this._guard, true);
  }
  // Home Assistant menu hidden: the phone app's own "swipe right: show sidebar" asks
  // Home Assistant for the sidebar too, so it is stopped here, before it gets there.
  // Holding the strip top left still opens it, and an open sidebar can always close.
  _sidebarGuard(ev) {
    if (ev.ar4c || !(this.conf && this.conf.haMenu === false)) return;
    if (ev.detail && ev.detail.open === false) return;
    const path = ev.composedPath();
    if (path.some((n) => n.tagName === "HA-SIDEBAR")) return;
    const main = path.filter((n) => n.tagName === "HOME-ASSISTANT-MAIN")[0];
    const dr = main && main.shadowRoot && main.shadowRoot.querySelector("ha-drawer");
    if (dr && dr.open) return;
    ev.stopImmediatePropagation();
  }
  _haMenu() {
    const ev = new Event("hass-toggle-menu", { bubbles: true, composed: true });
    ev.ar4c = true;
    this.dispatchEvent(ev);
  }
  // a finger that isn't scrolling a list moves nothing. On the home screen a long pull
  // down still refreshes: a small ring shows, the page stays where it is.
  _still() {
    // on the element itself: a listener on the shadow root gets touches the browser no longer lets it stop
    const R = this.app, FULL = 190;
    const ring = document.createElement("div");
    ring.className = "ptr";
    ring.innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="15" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="3"/><circle class="p" cx="22" cy="22" r="15" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linecap="round" stroke-dasharray="94.3" stroke-dashoffset="94.3"/></svg>';
    this.app.appendChild(ring);
    let f = null;
    const show = (d) => {
      const k = clamp((d - 60) / (FULL - 60), 0, 1);
      ring.style.opacity = k ? 1 : 0;
      ring.style.transform = "translate(-50%," + (-30 + 30 * k) + "px)";
      ring.querySelector(".p").style.strokeDashoffset = 94.3 * (1 - k);
      ring.classList.toggle("full", k >= 1);
    };
    R.addEventListener("touchstart", (ev) => {
      if (!this._locked || ev.touches.length !== 1) { if (f) show(0); f = null; return; }
      const t = ev.touches[0], boxes = [];
      for (const n of ev.composedPath()) {
        if (n === this.app) break;
        if (n.nodeType !== 1 || (n.scrollHeight <= n.clientHeight + 1 && n.scrollWidth <= n.clientWidth + 1)) continue;
        const cs = getComputedStyle(n);
        const y = /auto|scroll/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1, x = /auto|scroll/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1;
        if (x || y) boxes.push({ n, x, y });
      }
      f = { x: t.clientX, y: t.clientY, dy: 0, boxes, range: ev.composedPath()[0].tagName === "INPUT", pull: this.page === "home" && !this.sheet && !this.viewCam && !ev.target.closest("[data-hamenu]") };
    }, { passive: true });
    R.addEventListener("touchmove", (ev) => {
      if (!f || !this._locked || ev.touches.length !== 1) return;
      const t = ev.touches[0], dx = t.clientX - f.x, dy = t.clientY - f.y;
      const side = Math.abs(dx) > Math.abs(dy);
      // a list that can still go this way scrolls; everything else holds still
      const go = side ? f.range || f.boxes.length : f.boxes.some((b) => b.y && (dy > 0 ? b.n.scrollTop > 0 : b.n.scrollTop + b.n.clientHeight < b.n.scrollHeight - 1));
      if (!go && ev.cancelable) ev.preventDefault();
      if (f.pull) { f.dy = go || Math.abs(dx) > 70 ? 0 : dy; show(f.dy); }
    }, { passive: false });
    R.addEventListener("touchend", () => {
      const c = f; f = null;
      if (!c || !c.pull) return;
      if (c.dy >= FULL) { ring.classList.add("spin"); setTimeout(() => location.reload(), 250); } else show(0);
    });
    R.addEventListener("touchcancel", () => { if (f) show(0); f = null; });
    // typing can push the page up to clear the keyboard: back to where it was afterwards
    R.addEventListener("focusout", () => setTimeout(() => { if (this._locked && !this.typing()) window.scrollTo(0, 0); }, 80));
  }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  connectedCallback() {
    this._fullScreen();
    this._clockT = setInterval(() => this._tick(), 15000);
    if (this._ready && !this._unsub && this.conf) { this._subscribe(); this._watchSub(); }
    if (this._ready && this.page === "cameras") this._camLoop();
  }
  disconnectedCallback() {
    this._fullScreen(true);
    this._lock(false);
    clearInterval(this._clockT);
    clearInterval(this._camT);
    clearInterval(this._allT);
    if (this._mvStop) this._mvStop();
    this._stopLive();
    if (this._unsub) { this._unsub(); this._unsub = null; }
    if (this._wunsub) { this._wunsub(); this._wunsub = null; }
    if (this.sp) this.sp.stop();
  }
  // which Watch source is on in each room, and each step of the last start (from Home Assistant)
  _watchSub() {
    this._hass.connection
      .subscribeMessage((m) => {
        this.wst = m || {};
        if (this.page === "watch" || this.page === "home") this._render(true); // home: the Watch button and the bar with what is on
      }, { type: "ar_4c_dash/watch_subscribe" })
      .then((u) => (this._wunsub = u))
      .catch(() => {});
  }
  set hass(h) {
    if (this._cfg && this._cfg.full_screen) this._fullScreen();
    const first = !this._hass;
    this._hass = h;
    if (first) this._start();
    else this._changed();
  }
  get hass() { return this._hass; }

  // ---- start-up ------------------------------------------------------------
  _start() {
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = "<style>" + CSS + '</style><div class="app"><div class="bg"></div><div class="pg"><div class="empty">Loading\u2026</div></div></div>';
    this.app = this.shadowRoot.querySelector(".app");
    this.page = "home";
    this.sheet = null;
    this.opt = {}; // optimistic values while Home Assistant catches up
    this.P = { room: null, look: null, icons: {}, bg: null, home: null };
    this.media = { icons: [], backgrounds: [] };
    this.up = { icon: [], bg: [] };
    this._ready = true;
    this.shadowRoot.addEventListener("click", (e) => this._click(e));
    // typing: the page isn't redrawn under the keyboard; it catches up when typing stops
    this.shadowRoot.addEventListener("focusout", () => setTimeout(() => {
      if (this._later && !this.typing() && !this.fingerDown()) { this._later = false; this._render(true); }
    }, 60));
    // Done on the keyboard saves the scene being named
    this.shadowRoot.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" || ev.isComposing || !ev.target.matches || !ev.target.matches('[data-in="r-snm"]')) return;
      ev.preventDefault();
      const b = this.shadowRoot.querySelector('.seask [data-act="r-ssave"]'); if (b) b.click();
    });
    // hold to repeat (remote arrows, volume)
    this.shadowRoot.addEventListener("pointerdown", (ev) => {
      const b = ev.target.closest && ev.target.closest("[data-hold]");
      if (!b) return;
      ev.preventDefault();
      const fire = () => this.watchCmd(b.getAttribute("data-hold"), b.getAttribute("data-v"));
      fire();
      b.classList.add("down");
      let t2 = null;
      const t1 = setTimeout(() => (t2 = setInterval(fire, 280)), 450);
      const up = () => { clearTimeout(t1); clearInterval(t2); b.classList.remove("down"); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    });
    this.shadowRoot.addEventListener("input", (ev) => {
      const t = ev.target, k = t.getAttribute && t.getAttribute("data-in");
      if (k && k.indexOf("r-") === 0) { this.rtInput(k, t); return; }
      if (k === "accu") { this.accU = t.value; this._render(true); return; }
      if (k === "so-preset" && this.draft && this.draft.solar) { this.draft.solar.preset = t.value; this.dirty = true; this._render(true); return; }
      if (k === "brandfile") { this._upFor = { kind: "brand" }; this.logoFile(t.files && t.files[0]); t.value = ""; return; }
      if (k === "logofile") { this._upFor = { kind: "logo" }; this.logoFile(t.files && t.files[0]); t.value = ""; return; }
      if (k === "iconfile") { this._upFor = { kind: "icon", k: t.getAttribute("data-k") }; this.logoFile(t.files && t.files[0]); t.value = ""; return; }
      if (k === "bgfile") { this.bgFile(t.files && t.files[0]); t.value = ""; return; }
      if (k === "lutol" && this.logoUp) { this.logoUp.tol = Number(t.value); clearTimeout(this._luT); this._luT = setTimeout(() => this.logoCut(), 60); return; }
      if (k === "spname") { (this.spDraft = this.spDraft || {})[t.getAttribute("data-k")] = t.value; return; }
      if (k === "ssize") {
        // bigger temperature / sunrise / motion: shows straight away, saved for every phone
        const z = Number(t.value) / 100; this.conf.statusScale = z;
        const lab = this.shadowRoot.querySelector("[data-zv]"); if (lab) lab.textContent = t.value + "%";
        const el = this.shadowRoot.querySelector(".stz"); if (el) el.style.zoom = z;
        clearTimeout(this._szT); this._szT = setTimeout(() => this._hass.callWS({ type: "ar_4c_dash/set_look", scale: z }).catch(() => {}), 400);
        return;
      }
      if (k === "nm") {
        (this.nameDraft = this.nameDraft || {})[t.getAttribute("data-e")] = t.value; this.dirty = true;
        const sv = this.shadowRoot.querySelector('[data-act="s-save"]'); if (sv) { sv.textContent = "Save for everyone"; sv.style.cssText = "justify-content:center;background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent"; }
        return;
      }
      if (k === "lname") { (this.renDraft = this.renDraft || {})[t.getAttribute("data-e")] = t.value; return; }
      if (k === "name" && this.draft) {
        const rm = this.draft.rooms[Number(t.getAttribute("data-v"))];
        if (rm) { rm.name = t.value; this.dirty = true; const b = t.closest(".it").querySelector(".ih b"); if (b) b.textContent = t.value || "Room"; const sv = this.shadowRoot.querySelector('[data-act="s-save"]'); if (sv) { sv.textContent = "Save for everyone"; sv.style.cssText = "justify-content:center;background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent"; } }
      } else if ((k === "rname" || k === "rurl") && this.draft && this.draft.rtsp) {
        const c = this.draft.rtsp[Number(t.getAttribute("data-v"))];
        if (c) { c[k === "rname" ? "name" : "url"] = t.value; this.dirty = true; const sv = this.shadowRoot.querySelector('[data-act="s-save"]'); if (sv) { sv.textContent = "Save for everyone"; sv.style.cssText = "justify-content:center;background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent"; } }
      } else if (this.draft && (k === "tvwarm" || k === "tvwatts" || k === "sname" || k === "stoff" || k === "stv" || k === "sts" || k === "stt" || k === "rkind" || k === "irdev" || k === "irkey" || k === "stm" || k === "stn")) {
        const key = t.getAttribute("data-v").split(":");
        const sc = this.srcAt(key[0] + ":" + key[1]);
        const forVol = key[2] === "v", remote = () => (forVol ? (sc.volir = this.volRem(sc)) : sc.remote);
        if (k === "sname") sc.name = t.value;
        else if (k === "rkind") { if (sc.remote) sc.remote.kind = t.value; this.dirty = true; this._render(true); return; }
        else if (k === "irdev") {
          // the learned device: its codes are matched to the keys by name
          const rem = remote(); if (!rem) return;
          rem.kind = "ir";
          if (t.tagName === "INPUT") { if (t.value.trim()) rem.dev = t.value.trim(); else delete rem.dev; this.setupDirty(); return; }
          delete rem.dev; delete rem.keys;
          if (!t.value && rem.name) { rem.e = "manual." + String(sc.id).toLowerCase().replace(/[^a-z0-9_]/g, "_"); rem.name = "Picked by hand"; }
          if (t.value) {
            const os = this.stepOpts(rem.e, "ir").opts.filter((o) => o.d === t.value);
            rem.dev = t.value;
            if (os[0] && os[0].rd) { rem.e = os[0].r; rem.dev = os[0].rd; if (rem.name) rem.name = os[0].dl; this.dirty = true; this._render(true); return; }
            // the remote was picked as a device: it is now this one
            if (rem.name && os[0]) { const was = rem.e; rem.name = os[0].dl || os[0].d; rem.e = os[0].e || rem.e; if (this._sopt && this._sopt["ir|" + was]) this._sopt["ir|" + rem.e] = this._sopt["ir|" + rem.e] || this._sopt["ir|" + was]; }
          }
          this.dirty = true; this._render(true); return;
        } else if (k === "irkey") {
          const rem = remote(), rk = t.getAttribute("data-k"); if (!rem) return;
          rem.kind = "ir";
          if (t.value === "__pick") { t.blur(); this.pick = "w:" + key.slice(0, 2).join(":") + ":k" + rk; this.pickQ = ""; this.pickDev = null; this._render(true); return; }
          rem.keys = rem.keys || {};
          if (t.value.trim()) rem.keys[rk] = t.value.trim(); else delete rem.keys[rk];
        }
        else if (k === "tvwarm" || k === "tvwatts") { this.draft.rooms[Number(key[0])][k === "tvwarm" ? "tvWarm" : "tvWatts"] = Number(t.value); this.dirty = true; this._render(true); return; }
        else if (k === "stoff") {
          // a power button: what switches the device off again
          const st = this.stepAt(key.join(":"));
          if (t.value === "__pick") { t.blur(); this.pick = "w:" + key.slice(0, 2).join(":") + ":o" + key[2]; this.pickQ = ""; this.pickDev = null; this._render(true); return; }
          if (t.value === "__other") return;
          this.setOff(st, t.value === "__same" ? [st.e, isBtn(st.e) ? "" : st.v] : t.value ? [st.e, t.value] : null);
          this.dirty = true; this._render(true); return;
        }
        else {
          const st = this.stepAt(key.join(":"));
          if (k === "stv" && t.tagName === "SELECT") {
            if (t.value === "__type") { st._typed = true; this.dirty = true; this._render(true); return; }
            const kind = st.t === "cmd" || st.t === "on" ? "cmd" : st.t === "app" ? "app" : "input";
            const o = ((this._sopt || {})[kind + "|" + st.e] || { opts: [] }).opts.filter((x) => x.v === t.value)[0];
            if (key[1] === "tv" && !st.offE && (!st.offV || st.offV === st.v)) st.offV = t.value; // most remotes have one power button
            st.v = t.value;
            if (o && o.via) st.via = o.via; else delete st.via;
            if (o && o.l && o.l !== o.v) st.label = o.l; else delete st.label;
          } else if (k === "stv") { if (key[1] === "tv" && !st.offE && (!st.offV || st.offV === st.v)) st.offV = t.value; st.v = t.value; delete st.via; delete st.label; }
          else if (k === "sts") st.s = Math.max(0, Math.min(30, Number(t.value) || 0));
          else if (k === "stn") st.n = Math.max(0, Math.min(100, Number(t.value) || 0));
          else if (k === "stm") {
            const was = st.m || "set"; st.m = t.value;
            if (t.value === "set" && was !== "set") st.n = 30;
            else if ((t.value === "up" || t.value === "down") && (was === "set" || was === "mute" || was === "unmute")) st.n = 2;
            else if (t.value === "mute" || t.value === "unmute") delete st.n;
            this.dirty = true; this._render(true); return;
          }
          else {
            st.t = t.value;
            ["v", "via", "label", "_typed", "offE", "offV", "tv"].forEach((x) => delete st[x]);
            if (st.t === "vol") { st.m = "set"; st.n = 30; if (st.e && st.e.indexOf("media_player.") !== 0) delete st.e; }
            else { delete st.m; delete st.n; }
            if (st.t === "wait") { st.s = st.s || 2; delete st.e; }
            this.dirty = true; this._render(true); return;
          }
        }
        this.dirty = true;
        const sv = this.shadowRoot.querySelector('[data-act="s-save"]');
        if (sv) { sv.textContent = "Save for everyone"; sv.style.cssText = "justify-content:center;background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent"; }
      } else if (k === "lq" || k === "sq") {
        // search as you type (a moment after the last key)
        this[k] = t.value;
        if (k === "lq") this.lres = null; else this.sres = null;
        clearTimeout(this._qT);
        const box = this.shadowRoot.querySelector(".lres");
        this._qT = setTimeout(() => {
          const q = t.value.trim();
          const show = () => { const b = this.shadowRoot.querySelector(".lres"); if (b) b.innerHTML = k === "lq" ? this.maSearchHtml() : this.spSearchHtml(); };
          if (!q) return show();
          if (k === "lq") this._hass.callWS({ type: "ar_4c_dash/listen", op: "search", q }).then((res) => { if (this.lq === t.value) { this.lres = res || {}; show(); } }).catch(() => { this.lres = {}; show(); });
          else this.spot().api("GET", "/search?type=track,playlist,artist&limit=8&q=" + encodeURIComponent(q)).then((res) => { if (this.sq === t.value) { this.sres = res || {}; show(); } }).catch((er) => { this.sres = { err: er.message }; show(); });
        }, 450);
        if (box) box.innerHTML = '<div class="empty" style="padding:16px">Searching\u2026</div>';
      } else if (k === "q" && this.pick) {
        this.pickQ = t.value;
        const res = this.shadowRoot.querySelector(".pres");
        if (res) res.innerHTML = this.pickList();
      }
    });
    this._drag();
    this._still();
    this._load();
  }
  _uid() { return (this._hass && this._hass.user && this._hass.user.id) || "u"; }
  // what this phone saw last time: drawn at once while Home Assistant answers
  _fromCache() {
    const c = cacheGet(this._uid());
    if (!c || !c.all) return;
    this.all = c.all; this.admin = !!c.admin; this.li = c.li || {};
    if (c.P) this.P = Object.assign(this.P, c.P);
    this._devRoom();
    if (c.media) this.media = c.media;
    this.pickHome(); this._setup(); this.rt = {};
    this._cached = true;
    if (LIB) this._render(); else loadLib().then(() => this._render(true));
  }
  // the room and home this device was last on (a panel in the master bedroom stays there,
  // whatever room a phone on the same login picked)
  _devRoom() {
    const d = devRoomGet(this._uid());
    if (!d) return;
    if (typeof d.home === "string") this.P.home = d.home;
    if (typeof d.room === "number") this.P.room = d.room;
  }
  _toCache() { if (this.all) cachePut(this._uid(), { all: this.all, admin: this.admin, li: this.li, P: this.P, media: this.media }); }
  async _load() {
    const h = this._hass;
    if (!this._cached) this._fromCache();
    loadLib(); // icons start downloading straight away
    // everything asked for at once, not one after the other
    const li = h.callWS({ type: "ar_4c_dash/listen", op: "info" }).catch(() => ({}));
    const ud = h.callWS({ type: "frontend/get_user_data", key: PREF_KEY }).catch(() => null);
    const md = h.callWS({ type: "ar_lighting_scenes/media" }).catch(() => null);
    await this._subscribe();
    this._watchSub();
    const [l, u, m] = await Promise.all([li, ud, md]);
    this.li = l || {};
    if (u && u.value && typeof u.value === "object") this.P = Object.assign(this.P, u.value);
    this._devRoom(); // the login's last room is only a first guess: this device keeps its own
    if (m) this.media = { icons: m.icons || [], backgrounds: m.backgrounds || [] };
    this.pickHome();
    this._setup();
    this.rt = this.rt || {};
    if (!this.noHome) this.rtLoad();
    this._seen = {};
    this._toCache();
    loadLib().then(() => this._render(true));
    this._render(!!this._cached);
  }
  // the setup, and again whenever anyone changes it (Setup, an icon): every open phone updates
  _subscribe() {
    const h = this._hass;
    return new Promise((ok) => {
      let first = true;
      h.connection
        .subscribeMessage((m) => {
          this.all = (m && m.config) || { homes: [] };
          this.pickHome();
          this.admin = !!(m && m.admin);
          this.srv = (m && m.version) || "";
          this.err = null;
          if (first) { first = false; this._hid = this._hidden(); ok(); return; }
          this._setup();
          this._gone();
          this._toCache();
          this._render(true);
        }, { type: "ar_4c_dash/subscribe" })
        .then((u) => (this._unsub = u))
        .catch(() => { this.err = "AR 4C Dash isn't set up in Home Assistant yet: add it under Settings > Devices & services."; ok(); });
    });
  }
  // pages can be kept from some people (Setup > Who sees what); Home Assistant leaves out what they don't see
  kept(k) { return list(this.all && this.all.hide).indexOf(k) >= 0; }
  // what's kept from this person: pages, and rooms (which keep their place in the list, empty)
  _hidden() { return list(this.all && this.all.hide).join() + "|" + ((this.conf && this.conf.rooms) || []).map((r) => (r.hid ? 0 : 1)).join(""); }
  // the setup changed while this phone is open: leave a page that isn't this person's (or this room's) any more
  _gone() {
    const now = this._hidden();
    if (this._hid !== undefined && this._hid !== now && !this.noHome) {
      this.rt = {}; this.rtLoad();
      this.cl = null; this.csh = null;
    }
    this._hid = now;
    if (this.page !== "home" && this.cats().indexOf(this.page) < 0) { this.page = "home"; this.usec = null; }
    if ((this.sheet === "r-timer" && this.kept("timers")) || (this.sheet === "r-scene" && this.kept("scenes"))) { this.sheet = null; this.tdraft = null; this.sdraft = null; }
  }
  _setup() {
    this._watch = null;
    Object.keys(this._nums || {}).forEach((k) => (this._nums[k].t = 0)); // the remotes may have other buttons now: ask again
    const c = this.conf || { rooms: [] };
    this.rc = { lightTypes: c.lightTypes || {}, lightTone: c.lightTone, houseImage: c.houseImage };
    const cr = Array.isArray(c.rooms) ? c.rooms : [];
    // whole-house scenes: on the Whole House room and in every room
    const hs = list((cr.filter((x) => x.whole)[0] || {}).scenes);
    this.houseScenes = hs;
    this.rooms = cr.map((r, i) => {
      if (r.hid) { const o = { name: "", hid: true, whole: !!r.whole, sources: [], listen: false }; ROOM_KEYS.forEach((k) => (o[k] = [])); return o; }
      if (r.whole) {
        // Whole House: everything from every room (no Watch sources of its own)
        const o = { name: r.name || "Whole House", whole: true, sources: [], listen: r.listen !== false };
        // every room's Watch sources, each still run in its own room
        cr.forEach((x, xi) => { if (!x.whole && Array.isArray(x.sources)) x.sources.forEach((sc) => o.sources.push(Object.assign({}, sc, { id: xi + "/" + sc.id, _id: sc.id, _r: xi, _rn: x.name || "Room " + (xi + 1) }))); });
        ROOM_KEYS.forEach((k) => (o[k] = []));
        cr.forEach((x) => { if (!x.whole) ROOM_KEYS.forEach((k) => list(x[k]).forEach((e) => { if (o[k].indexOf(e) < 0) o[k].push(e); })); });
        // lights stay in their rooms on the Lights page
        o.scenes = hs.slice();
        o.groups = cr.map((x, xi) => ({ name: x.name || "Room", lights: x.whole ? [] : list(x.lights), r: xi })).filter((g) => g.lights.length);
        // curtains and blinds under their rooms too
        o.shadeGroups = cr.filter((x) => !x.whole && list(x.shades).length).map((x) => ({ name: x.name || "Room", shades: list(x.shades) }));
        return o;
      }
      const o = { name: r.name || "Room " + (i + 1), image: r.image, sources: Array.isArray(r.sources) ? r.sources : [] };
      ["tvPower", "tvSense", "tvDiscrete"].forEach((k) => { if (r[k] != null) o[k] = r[k]; });
      // Listen in this room: as set in Setup; until then, rooms with speakers
      o.listen = typeof r.listen === "boolean" ? r.listen : list(r.music).length > 0;
      o.spotify = r.spotify; // this room's Spotify speaker: chosen in Setup, "none", or found by name
      ROOM_KEYS.forEach((k) => (o[k] = list(r[k])));
      hs.forEach((e) => { if (o.scenes.indexOf(e) < 0) o.scenes.push(e); });
      return o;
    });
    this.someRooms = this.rooms.some((r) => r.hid); // this person sees only some rooms
    this.noRooms = this.someRooms && this.rooms.every((r) => r.hid);
    this.empty = !this.rooms.length || this.noRooms;
    if (this.empty) this.rooms = [{ name: "Home", image: "", lights: [], climate: [], music: [], watch: [], shades: [], scenes: [], sources: [] }];
    this.house = { cameras: list(c.cameras).concat((Array.isArray(c.rtsp) ? c.rtsp : []).map((x, i) => "rtsp:" + i)), security: list(c.security), utilities: list(c.utilities), garage: list(c.garage) };
    this.ri = clamp(typeof this.P.room === "number" ? this.P.room : 0, 0, this.rooms.length - 1);
    // a room this person doesn't see (any more): their first one
    if (this.rooms[this.ri].hid) { const n = this.rooms.findIndex((r) => !r.hid && !r.whole); this.ri = n >= 0 ? n : this.rooms.findIndex((r) => !r.hid); }
  }
  _save() {
    clearTimeout(this._saveT);
    this._saveT = setTimeout(() => {
      this._hass.callWS({ type: "frontend/set_user_data", key: PREF_KEY, value: this.P }).catch(() => {});
      this._toCache();
    }, 400);
  }

  // ---- state helpers -----------------------------------------------------
  st(e) { return (this._hass && this._hass.states[e]) || null; }
  name(e) { const nm = this.conf && this.conf.names && this.conf.names[e]; if (nm) return nm; return this.haName(e); }
  haName(e) { const s = this.st(e); return (s && s.attributes.friendly_name) || e.split(".")[1].replace(/_/g, " "); }
  room() { return this.rooms[this.ri]; }
  call(dom, svc, data) { return this._hass.callService(dom, svc, data).catch((e) => this._toast(e && e.message ? e.message : "That didn't work")); }
  isOn(e) {
    const o = this.opt[e];
    if (o && o.until > Date.now() && o.on != null) return o.on;
    const s = this.st(e);
    if (s && domain(e) === "water_heater") return ["off", "unavailable", "unknown"].indexOf(s.state) < 0;
    return !!s && (s.state === "on" || s.state === "playing" || s.state === "open" || s.state === "opening");
  }
  lightPct(e) {
    const o = this.opt[e];
    if (o && o.until > Date.now() && o.v != null) return o.v;
    const s = this.st(e);
    const b = s && s.attributes.brightness;
    return b != null ? Math.max(1, Math.round((b / 255) * 100)) : this.isOn(e) ? 100 : 0;
  }
  dimmable(e) {
    if (domain(e) !== "light") return false;
    const s = this.st(e);
    const m = (s && s.attributes.supported_color_modes) || [];
    return m.length ? !(m.length === 1 && m[0] === "onoff") : s && s.attributes.brightness != null;
  }
  setOpt(e, o) { this.opt[e] = Object.assign({}, this.opt[e] || {}, o, { until: Date.now() + 4000 }); }
  // the buttons for this room. any: also the ones that only show on Whole House (Settings > Icons)
  cats(any) {
    const r = this.room(), li = this.li || {}, whole = any || r.whole || !(this.rooms || []).some((x) => x.whole);
    return ORDER.filter((k) => {
      if ((k === "scenes" || k === "timers") && this.kept(k)) return false;
      if (k === "music") return r.listen && (r.music.length || li.ma || li.spotify);
      if (k === "watch") return r.watch.length || r.sources.length;
      if (k === "utilities") return (whole || (this.conf && this.conf.utilRooms)) && (this.house.utilities.length || !!this.solarCfg()); // on Whole House, unless Setup says every room
      if (k === "garage") return this.house.garage.length && whole; // on the Whole House home
      if (k === "scenes") return r.scenes.length || this.rtDevs().length; // the room's scenes, and the household's own
      if (k === "timers") return this.rtDevs().length;
      return (HOUSE_KEYS.indexOf(k) >= 0 ? this.house[k] : r[k]).length;
    });
  }
  ents(k) { return HOUSE_KEYS.indexOf(k) >= 0 ? this.house[k] : this.room()[k]; }

  // ---- icons + background ------------------------------------------------
  instIcon(k) {
    const ic = this.rc.icons && this.rc.icons[k];
    const src = ic && typeof ic.src === "string" ? ic.src : "";
    if (src.indexOf("lib:") === 0 && libSrc(src.slice(4))) return '<img alt="" src="' + esc(libSrc(src.slice(4))) + '">';
    if (src && src.indexOf("lib:") !== 0) return '<img alt="" src="' + esc(this.url(src)) + '">';
    return line(k);
  }
  icon(k) {
    const v = this.conf && this.conf.icons && this.conf.icons[k];
    if (v === "line") return line(k);
    if (typeof v === "string" && v.indexOf("lib:") === 0 && libSrc(v.slice(4))) return '<img alt="" src="' + esc(libSrc(v.slice(4))) + '">';
    if (typeof v === "string" && v.indexOf("/ar_4c_dash_icons/") === 0) return '<img alt="" src="' + esc(v) + '">';
    if (typeof v === "string" && v.indexOf("media:") === 0) {
      const m = this.media.icons.filter((x) => x.id === v.slice(6))[0];
      if (m) return '<img alt="" src="' + esc(m.url) + '">';
    }
    return this.instIcon(k);
  }
  url(src) {
    if (typeof src !== "string" || !src) return "";
    if (src.indexOf("preset:") === 0) return PRESETS[src.slice(7)] ? BASE + "/backgrounds/" + PRESETS[src.slice(7)] + "?v=" + VERSION : "";
    if (src.indexOf("media:") === 0) { const m = this.media.backgrounds.filter((x) => x.id === src.slice(6))[0]; return m ? m.url : ""; }
    return src;
  }
  bgUrl() {
    return this.url(this.P.bg) || this.url(this.room() && this.room().image) || this.url(this.rc.houseImage) || BASE + "/backgrounds/" + PRESETS.villa + "?v=" + VERSION;
  }

  // ---- render ----------------------------------------------------------------
  // the entities on screen anywhere in the dash (rooms, whole home, weather)
  watched() {
    if (this._watch) return this._watch;
    const w = [];
    (this.rooms || []).forEach((r) => ROOM_KEYS.forEach((k) => (r[k] || []).forEach((e) => w.push(e))));
    (this.rooms || []).forEach((r) => (r.sources || []).forEach((x) => { if (x.volume || x.player) w.push(x.volume || x.player); })); // the volume on the Watch page
    const hs = this.house || {};
    HOUSE_KEYS.forEach((k) => (hs[k] || []).forEach((e) => w.push(e)));
    Object.keys((this.conf && this.conf.garageSensors) || {}).forEach((k) => w.push(this.conf.garageSensors[k]));
    Object.keys((this.conf && this.conf.geysers) || {}).forEach((k) => ["set", "temp"].forEach((x) => { if (this.conf.geysers[k][x]) w.push(this.conf.geysers[k][x]); }));
    ((this.li && this.li.maPlayers) || []).forEach((e) => w.push(e));
    const so = this.solarCfg(); if (so) { Object.keys(so.e).forEach((k) => w.push(so.e[k])); if (this.wxEnt()) w.push(this.wxEnt()); }
    if (this.peopleOn()) this.conf.people.list.forEach((e) => w.push(e));
    const sc = (this.conf && this.conf.status) || {};
    if (sc.temp) w.push(sc.temp);
    if (sc.sun) w.push("sun.sun");
    if (this.rt) this.rtEnts().forEach((e) => w.push(e));
    if (this.conf && this.conf.weather) w.push(this.conf.weather);
    else { const wx = Object.keys(this._hass.states).filter((e) => e.indexOf("weather.") === 0)[0]; if (wx) w.push(wx); }
    return (this._watch = w);
  }
  fingerDown() { return !!this._down && Date.now() - (this._downAt || 0) < 1500; }
  typing() { const a = this.shadowRoot && this.shadowRoot.activeElement; return !!a && (a.tagName === "INPUT" || a.tagName === "SELECT"); }
  _changed() {
    if (!this._ready) return;
    if (this.dragging && Date.now() - (this._dragAt || 0) < 2000) { this._later = true; return; }
    this.dragging = false;
    // Home Assistant hands over new states for every change in the house, many a
    // second; Home Assistant keeps unchanged states as the same objects, so only
    // a change to one of this dash's own entities redraws it
    const seen = this._seen || (this._seen = {});
    let diff = false;
    this.watched().forEach((e) => {
      const o = this._hass.states[e];
      if (seen[e] !== o) { seen[e] = o; diff = true; }
    });
    if (!diff) return;
    if (this.fingerDown() || this.typing()) { this._later = true; return; } // a finger is on the screen: redraw when it lifts
    if (this.sheet === "settings" && this.setTab === "setup") return; // typing: leave the setup page alone
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = 0; this._render(true); });
  }
  _render(soft) {
    if (!this.app) return;
    if (this._mv) { this._later = true; return; } // a light is being moved: draw when it's let go
    const pg = this.app.querySelector(".pg");
    if (this.err) { pg.__h = null; pg.innerHTML = '<div class="empty">' + esc(this.err) + "</div>"; return; }
    if (!this.rooms) return;
    const bg = this.bgUrl();
    const bgEl = this.app.querySelector(".bg");
    if (bgEl.__u !== bg) { bgEl.__u = bg; bgEl.style.backgroundImage = 'url("' + bg.replace(/"/g, "%22") + '")'; }
    this.app.classList.toggle("inner", this.page !== "home");
    this.app.classList.toggle("bare", this.look() === "bare");
    const sc = pg.querySelector(".scroll,.dialw,.shb");
    const y = soft && sc ? sc.scrollTop : 0;
    const shy = soft && this.app.querySelector(".sheet .shb") ? this.app.querySelector(".sheet .shb").scrollTop : 0;
    let h = this.page === "home" ? this.home() : this.inner();
    if (this.sheet) h += this.sheetHtml();
    if (this.viewCam) h += this.camView();
    if (this.page !== "watch") this.npad = null; // the remote opens with its arrows
    if (this.csh && (this.page !== "lights" || this.sheet || this.lightNa(this.csh))) this.csh = null;
    if (this.csh) h += this.cshHtml();
    if (this.efcEl && this.efcEl.isConnected) this.efcEl.hass = this._hass;
    if (pg.__h === h) { if (this.page === "utilities") { this.efcMount(); this.uMount(); } return; } // nothing on screen changed
    // a new page is drawn fresh; anything else (a light switched at the wall, the clock)
    // only patches what changed, so the page never flashes or reloads its pictures
    const fresh = !soft || !pg.__h;
    pg.__h = h;
    if (fresh) pg.innerHTML = h;
    else morph(pg, h, this.shadowRoot.activeElement);
    if (this._sheetIn) { const sh = pg.querySelector(".sheet"); if (sh) sh.classList.add("in"); this._sheetIn = false; }
    if (soft) { const s2 = pg.querySelector(".scroll,.dialw"); if (s2) s2.scrollTop = y; const s3 = this.app.querySelector(".sheet .shb"); if (s3) s3.scrollTop = shy; }
    pg.querySelectorAll("canvas[data-lamp]").forEach((c) => this.lamp(c, c.getAttribute("data-lamp")));
    if (this.page === "climate") this.paintDial();
    if (this.csh) { this._cshIn = false; this.cshPaint(); }
    if (this.page === "cameras") this._camFill();
    if (this.page === "utilities") { this.efcMount(); this.uMount(); }
    if (this.page === "garage") {
      // the door slides from where it was to where it is now
      const gp = this._gp || (this._gp = {});
      const els = [...pg.querySelectorAll(".gpan[data-to]")];
      requestAnimationFrame(() => requestAnimationFrame(() => els.forEach((el) => { const to = el.getAttribute("data-to"); el.style.transform = "translateY(-" + to + "%)"; gp[el.getAttribute("data-e")] = to; })));
    }
  }
  roomName() { return esc(this.room().name); }
  // the weather entity: chosen in Setup, else the first one
  wxEnt() { return (this.conf && this.conf.weather) || Object.keys(this._hass.states).filter((e) => e.indexOf("weather.") === 0)[0]; }
  // the Home Assistant menu button, or (hidden in Settings) a strip above the room name to hold for 3 s
  menuHtml() { return this.conf && this.conf.haMenu === false ? "" : '<div class="ib" data-act="menu" title="Home Assistant menu">' + MENU + "</div>"; }
  menuStrip() {
    if (!(this.conf && this.conf.haMenu === false)) return "";
    return '<div class="hastrip" data-hamenu title="Hold for 3 seconds: Home Assistant menu"></div><div class="hahold"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="rgba(16,14,18,.6)" stroke="rgba(255,255,255,.15)" stroke-width="3"/><circle class="p" cx="22" cy="22" r="19" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linecap="round" stroke-dasharray="119.4" stroke-dashoffset="119.4"/></svg></div>';
  }
  home() {
    const now = new Date();
    const w = this.wxEnt();
    const ws = w && this.st(w);
    const wtxt = ws && ws.attributes.temperature != null ? " \u00b7 " + Math.round(ws.attributes.temperature) + "\u00b0 " + wxName(ws.state).toLowerCase() : "";
    let g = "";
    this.cats().forEach((k) => {
      let lit = false, badge = "";
      const es = this.ents(k);
      if (k === "lights") { const n = es.filter((e) => this.isOn(e)).length; lit = n > 0; if (n) badge = '<i class="badge">' + n + "</i>"; }
      else if (k === "climate") lit = es.some((e) => { const s = this.st(e); if (domain(e) !== "climate") return this.isOn(e); return s && s.state !== "off" && s.state !== "unavailable"; });
      else if (k === "watch" && this.room().sources.length) { const on = (i) => !!this.wOn(i) && this.wTv(i) !== false; lit = this.room().whole ? this.rooms.some((x, i) => !x.whole && on(i)) : on(this.ri); }
      else if (k === "music" || k === "watch") lit = es.some((e) => { const s = this.st(e); return s && s.state === "playing"; });
      else if (k === "security") lit = es.some((e) => { const s = this.st(e); return s && s.state.indexOf("armed") === 0; });
      else if (k === "garage") lit = es.some((e) => { const s = this.st(e); return s && (s.state === "open" || s.state === "opening" || s.state === "unlocked"); });
      else if (k === "shades") lit = es.some((e) => { const s = this.st(e); return s && s.state === "open"; });
      g += '<div class="btn' + (lit ? " lit" : "") + '" data-act="go" data-k="' + k + '"><div class="ring">' + this.icon(k) + badge + "</div><span>" + TITLES[k] + "</span></div>";
    });
    const hasLights = this.room().lights.length;
    const nm = this.conf && this.conf.haMenu === false;
    if (this.noHome) return this.menuStrip() + '<div class="top' + (nm ? " nomenu" : "") + '">' + this.menuHtml() + '</div><div class="empty" style="margin:auto 0">You haven\u2019t been given a home on this dash yet. Ask the person who looks after Home Assistant.</div>';
    const roomEl = this.multiHome()
      ? '<div class="room two" data-act="rooms"><span class="hm">' + esc(this.hm.name) + '</span><span class="rn">' + this.roomName() + line("down") + "</span></div>"
      : '<div class="room" data-act="rooms">' + this.roomName() + line("down") + "</div>";
    return (
      this.menuStrip() + '<div class="top' + (nm ? " nomenu" : "") + '">' + this.menuHtml() + roomEl + '<div class="sp"></div>' + '<div class="ib" data-act="settings" title="Settings">' + line("gear") + "</div>" + "</div>" +
      '<div class="hero"><div class="clock"><div class="t">' + now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }) + '</div><div class="d' + (ws ? ' wxl" data-act="wx' : "") + '">' + now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }) + (wtxt ? "<i> \u00b7 " + wxPic(ws.state, 18) + esc(wtxt.slice(3)) + "</i>" : "") + "</div></div>" + this.statusHtml() + "</div>" + this.peopleHtml() +
      (this.empty ? '<div class="empty" style="margin-top:auto">' + (this.admin ? 'Nothing set up yet.<br><br><span class="pill" style="display:inline-flex" data-act="setup">' + line("rooms") + "Set up rooms</span>" : this.noRooms ? '<span style="color:var(--fg)">No rooms have been chosen for you yet. Ask the person who looks after Home Assistant.</span>' : "Nothing set up yet. Ask the person who looks after Home Assistant to set up the 4C Dash.") + "</div>" : '<div class="grid">' + (g || '<div class="empty" style="grid-column:1/-1">Nothing set up for this room yet.</div>') + "</div>") +
      (this.houseScenes && this.houseScenes.length && !this.empty ? '<div class="chips hsc">' + this.houseScenes.map((e) => '<div class="chip dot sc" data-act="scene" data-e="' + esc(e) + '"><i></i>' + esc(this.name(e)) + "</div>").join("") + "</div>" : "") +
      this.watchBar() +
      '<div class="bot">' + (hasLights && !this.room().whole ? '<div class="pill" data-act="roomoff">' + line("power") + "Room Off</div>" : "<span></span>") + this.brandHtml() + "</div>"
    );
  }
  // true while the New / Edit timer or scene sheet is open
  editing() { return (this.sheet === "r-timer" && !!this.tdraft) || (this.sheet === "r-scene" && !!this.sdraft); }
  head(title) {
    const house = HOUSE_KEYS.indexOf(this.page) >= 0;
    const sub = this.page === "timers" ? (this.multiHome() ? "<small>" + esc(this.hm.name) + "</small>" : "") : house ? (this.multiHome() ? "<small>" + esc(this.hm.name) + "</small>" : "") : "<small>" + this.roomName() + line("down") + "</small>";
    // a new / edited timer or scene is open: the sheet's own X is the only way out, so the
    // page's Back and Home buttons (and the room switcher) are hidden behind it
    const editing = this.editing();
    const gone = ' style="visibility:hidden;pointer-events:none" aria-hidden="true"';
    return '<div class="top"><div class="ib" ' + (editing ? gone : 'data-act="back"') + ">" + line("chevl") + '</div><div class="room"' + (house || this.page === "timers" || editing ? "" : ' data-act="rooms"') + ">" + title + sub + '</div><div class="sp"></div><div class="ib" ' + (editing ? gone : 'data-act="back" data-v="home"') + ">" + line("home") + "</div></div>";
  }
  inner() {
    const k = this.page;
    const f = { garage: this.pGarage, lights: this.pLights, climate: this.pClimate, music: this.pListen, watch: this.pWatch, shades: this.pShades, scenes: this.pScenes, security: this.pSecurity, cameras: this.pCameras, utilities: this.pUtil, timers: this.pTimers }[k];
    return this.head(TITLES[k]) + (f ? f.call(this) : "");
  }

  // ---- lights ------------------------------------------------------------------
  pLights() {
    const es = this.room().lights, ren = !!this.ren;
    let chips = ren ? '<div class="chips">' : this.lHead(es);
    if (ren) chips += '<div class="chip dot" data-act="ren-done" style="background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent">Done</div><div class="chip" data-act="ren-cancel">Cancel</div>';
    if (ren) chips += "</div>";
    const row = (e, rr) => {
      if (ren) {
        const v = this.renDraft && e in this.renDraft ? this.renDraft[e] : (this.conf && this.conf.names && this.conf.names[e]) || "";
        return '<div class="lt rn" data-rl="' + esc(e) + '" data-rr="' + rr + '"><div class="grip" title="Move">' + MENU + '</div><div class="nm"><input data-in="lname" data-e="' + esc(e) + '" value="' + esc(v) + '" placeholder="' + esc(this.haName(e)) + '" maxlength="40"><small>' + esc(this.haName(e)) + " \u00b7 " + esc(e) + "</small></div></div>";
      }
      if (this.lightNa(e)) {
        // unavailable in Home Assistant: greyed out, can't be switched or dimmed
        return '<div class="lt na" data-lt="' + esc(e) + '" aria-disabled="true"><div class="fill" style="width:0"></div><canvas data-lamp="' + esc(e) + '"></canvas><div class="nm"><b>' + esc(this.name(e)) + "</b><small>Unavailable</small></div><div class=\"pc\">Offline</div><div class=\"sw\"></div></div>";
      }
      const on = this.isOn(e), dim = this.dimmable(e), v = this.lightPct(e);
      const lc = this.lampRgb(e).join(",");
      const t = (this.rc.lightTypes && LAMP_NAME[this.rc.lightTypes[e]]) || (dim ? "Dimmer" : "Switch");
      const cc = this.colCaps(e), cdot = cc.rgb ? '<span class="cdot"></span>' : cc.ct ? '<span class="cdot ct"></span>' : "";
      return '<div class="lt ' + (on ? "on" : "off") + '" data-lt="' + esc(e) + '" style="--lc:' + lc + '"><div class="fill" style="width:' + (dim ? v : 100) + '%"></div><canvas data-lamp="' + esc(e) + '"></canvas><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + cdot + esc(t) + '</small></div><div class="pc">' + (on ? (dim ? v + "%" : "On") : "Off") + '</div><div class="sw' + (on ? " on" : "") + '" data-act="toggle" data-e="' + esc(e) + '"></div></div>';
    };
    let rows = "";
    const groups = this.room().groups;
    if (groups) groups.forEach((g, gi) => {
      const n = g.lights.filter((e) => this.isOn(e)).length;
      rows += '<div class="lgh"><div><b>' + esc(g.name) + "</b><small>" + n + " of " + g.lights.length + " on</small></div>" + (ren ? "" : '<div class="sw' + (n ? " on" : "") + '" data-act="grp" data-v="' + gi + '"></div>') + "</div>";
      this.lOrd(g.r, g.lights).forEach((e) => (rows += row(e, g.r)));
    });
    else this.lOrd(this.ri, es).forEach((e) => (rows += row(e, this.ri)));
    const n = es.filter((e) => this.isOn(e)).length;
    const hint = ren ? "Tap a light to rename it \u00b7 hold it and drag to move it \u00b7 Done saves it for every phone" : "";
    return chips + '<div class="scroll">' + (rows || '<div class="empty">No lights in this room.</div>') + '</div>' + (hint ? '<div class="hint">' + hint + "</div>" : "") + '<div class="bot">' + (this.room().whole ? "<span></span>" : '<div class="pill" data-act="roomoff">' + line("power") + "Room Off</div>") + '<span class="lbl">' + n + " of " + es.length + " on</span></div>";
  }
  // top of Lights: all on / all off side by side, the scenes, rename
  lHead(es) {
    const ok = es.filter((e) => !this.lightNa(e)), n = ok.filter((e) => this.isOn(e)).length;
    const w = this.allWait(), dot = w ? "<em>" + w + "</em>" : "<i></i>";
    return '<div class="lhd">' + (ok.length ? '<div class="lall' + (w ? " hold" : "") + '"><div class="' + (n && n === ok.length ? "on" : "") + '" data-act="allon">' + dot + 'All on</div><div class="' + (n ? "" : "on") + ' off" data-act="alloff">' + dot + "All off</div></div>" : "") +
      (this.hasScenes() ? '<div class="lsb" data-act="lscenes">' + line("sparkle") + "Scenes</div>" : "") +
      (es.length ? '<div class="ib" data-act="ren" title="Rename and move">' + line("pencil") + "</div>" : "") + "</div>";
  }
  // All on switches a whole room: both buttons then rest while the lights come on, 5 seconds,
  // or 30 when All on was already tapped in the last 30 (each room has its own)
  allWait() {
    const h = (this._allH || {})[this.homeId() + ":" + this.ri];
    return h ? Math.max(0, Math.ceil((h.until - Date.now()) / 1000)) : 0;
  }
  allHold() {
    const H = this._allH || (this._allH = {}), k = this.homeId() + ":" + this.ri, now = Date.now(), again = H[k] && now - H[k].at < 30000;
    H[k] = { at: now, until: now + (again ? 30000 : 5000) };
    clearInterval(this._allT);
    this._allT = setInterval(() => {
      if (!Object.keys(H).some((x) => H[x].until > Date.now())) clearInterval(this._allT);
      if (this.page === "lights" && !this.ren) this._render(true);
    }, 250);
  }
  hasScenes() { return this.room().scenes.length > 0 || ((this.rt || {}).scene || []).length > 0; }
  // the scenes over the lights: tap one and it closes, so the lights are seen changing
  lScenes() {
    const h = this.roomScenes(), o = this.ownScenes(false);
    return '<div class="cshade" data-act="close"></div><div class="sheet lscs"><div class="shh"><b>Scenes</b><div class="ib" data-act="close">' + line("x") + '</div></div><div class="shb">' +
      (h ? '<div class="sgrid">' + h + "</div>" : "") + (o ? (h ? '<div class="ghd">Your scenes</div>' : "") + '<div class="sgrid">' + o + "</div>" : "") + "</div></div>";
  }
  sceneDone() {
    if (this.sheet !== "lscenes") return;
    clearTimeout(this._lsT);
    this._lsT = setTimeout(() => { if (this.sheet === "lscenes") { this.sheet = null; this._render(true); } }, 900);
  }
  // a room's lights in the order they were dragged to (while renaming), else as set up
  lOrd(rr, base) {
    const d = this.ren && this.ordDraft && this.ordDraft[rr];
    return d ? d.filter((e) => base.indexOf(e) >= 0).concat(base.filter((e) => d.indexOf(e) < 0)) : base;
  }
  // Rename: hold a light (or its grip) and drag it up or down, within its room
  _moveLights() {
    const R = this.shadowRoot;
    let p = null; // the finger: waiting for the hold, then moving
    const drop = () => { if (!p) return; clearTimeout(p.t); p.row.classList.remove("arm"); cancelAnimationFrame(p.raf); p = null; };
    const start = () => {
      const c = p, sc = c.row.closest(".scroll"), rr = c.row.getAttribute("data-rr");
      if (!sc || !this.ren) return drop();
      const act = R.activeElement; if (act && act.blur) act.blur();
      c.row.classList.remove("arm");
      c.sc = sc; c.rr = rr; c.on = true;
      c.rows = [...sc.querySelectorAll('.lt.rn[data-rr="' + rr + '"]')];
      c.from = c.to = c.rows.indexOf(c.row);
      c.tops = c.rows.map((x) => x.offsetTop); c.h = c.row.offsetHeight;
      c.gap = c.rows.length > 1 ? c.tops[1] - c.tops[0] : c.h;
      c.y = c.y1 - sc.getBoundingClientRect().top + sc.scrollTop;
      c.rows.forEach((x) => x.classList.add(x === c.row ? "mv" : "shift"));
      this._mv = true; this.dragging = true; this._dragAt = Date.now();
      try { c.row.setPointerCapture(c.id); } catch (er) {}
      try { if (navigator.vibrate) navigator.vibrate(15); } catch (er) {}
      const tick = () => {
        if (p !== c) return;
        // near the top or bottom of the list: it scrolls by itself
        const b = sc.getBoundingClientRect(), up = b.top + 56 - c.y1, dn = c.y1 - (b.bottom - 56);
        if (up > 0) sc.scrollTop -= Math.min(12, up / 4); else if (dn > 0) sc.scrollTop += Math.min(12, dn / 4);
        place(); this._dragAt = Date.now();
        c.raf = requestAnimationFrame(tick);
      };
      place(); c.raf = requestAnimationFrame(tick);
    };
    const place = () => {
      const c = p, n = c.rows.length, y = c.y1 - c.sc.getBoundingClientRect().top + c.sc.scrollTop;
      const dy = clamp(y - c.y, c.tops[0] - c.tops[c.from] - 14, c.tops[n - 1] - c.tops[c.from] + 14);
      c.to = clamp(c.from + Math.round(dy / c.gap), 0, n - 1);
      c.row.style.transform = "translateY(" + dy + "px) scale(1.02)";
      c.rows.forEach((x, i) => {
        if (i === c.from) return;
        const s = i > c.from && i <= c.to ? -c.gap : i < c.from && i >= c.to ? c.gap : 0;
        x.style.transform = s ? "translateY(" + s + "px)" : "";
      });
    };
    const end = (keep) => {
      if (!p) return;
      const c = p, on = c.on; drop();
      if (!on) return;
      c.rows.forEach((x) => { x.classList.remove("mv", "shift"); x.style.transform = ""; });
      this._mv = false; this.dragging = false; this._mvEnd = Date.now();
      if (keep && this.ren && c.to !== c.from) {
        const l = c.rows.map((x) => x.getAttribute("data-rl")); l.splice(c.to, 0, l.splice(c.from, 1)[0]);
        (this.ordDraft = this.ordDraft || {})[c.rr] = l;
        // the same tile moves in the page, so nothing typed is lost
        const at = c.rows[c.to];
        at.parentNode.insertBefore(c.row, c.to > c.from ? at.nextSibling : at);
      }
      this._render(true);
    };
    this._mvStop = () => end(false);
    let gt = null;
    const gtAt = (ev) => { const r = gt.el.getBoundingClientRect(), t = this.uTh(gt.e); if (t) this.setT(gt.e, t.min + clamp((ev.clientX - r.left) / r.width, 0, 1) * (t.max - t.min)); };
    R.addEventListener("pointerdown", (ev) => {
      const el = ev.target.closest && ev.target.closest(".uths[data-e]");
      if (!el || ev.button > 0) return;
      ev.stopImmediatePropagation();
      gt = { el, e: el.getAttribute("data-e"), id: ev.pointerId };
      try { el.setPointerCapture(ev.pointerId); } catch (x) { /* a mouse without capture */ }
      this.dragging = true; this._dragAt = Date.now(); gtAt(ev);
    }, true);
    R.addEventListener("pointermove", (ev) => { if (!gt || ev.pointerId !== gt.id) return; ev.stopImmediatePropagation(); this.dragging = true; this._dragAt = Date.now(); gtAt(ev); }, true);
    ["pointerup", "pointercancel"].forEach((n) => R.addEventListener(n, (ev) => { if (!gt || ev.pointerId !== gt.id) return; gt = null; this.dragging = false; this._later = false; this._seen = {}; this._render(true); }, true));
    R.addEventListener("pointerdown", (ev) => {
      const row = this.ren && ev.target.closest && ev.target.closest(".lt.rn[data-rl]");
      if (!row || p || ev.button > 0 || ev.target.tagName === "INPUT") return;
      p = { row, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, y1: ev.clientY };
      if (ev.target.closest(".grip")) { ev.preventDefault(); start(); return; }
      row.classList.add("arm");
      p.t = setTimeout(() => p && start(), 350);
    });
    R.addEventListener("pointermove", (ev) => {
      if (!p || ev.pointerId !== p.id) return;
      p.y1 = ev.clientY;
      if (!p.on && (Math.abs(ev.clientX - p.x0) > 8 || Math.abs(ev.clientY - p.y0) > 8)) drop(); // scrolling the list
    });
    // once a light is held, the finger moves it and not the page
    this.app.addEventListener("touchmove", (ev) => { if (p && p.on && ev.cancelable) ev.preventDefault(); }, { passive: false });
    R.addEventListener("pointerup", (ev) => { if (p && ev.pointerId === p.id) { p.y1 = ev.clientY; if (p.on) place(); end(true); } });
    R.addEventListener("pointercancel", (ev) => { if (p && ev.pointerId === p.id) end(false); });
    // a tap types its name
    R.addEventListener("click", (ev) => {
      const row = this.ren && ev.target.closest && ev.target.closest(".lt.rn[data-rl]");
      if (!row || ev.target.tagName === "INPUT" || Date.now() - (this._mvEnd || 0) < 400) return;
      const inp = row.querySelector("input"); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
  }
  lampRgb(e) {
    const co = this.opt[e + "#col"];
    if (co && co.until > Date.now()) return co.mode === "rgb" ? hsvRgb(co.h, co.s, 1) : kelvinRgb(co.k);
    const s = this.st(e);
    const a = (s && s.attributes) || {};
    if (Array.isArray(a.rgb_color) && a.color_mode && a.color_mode !== "color_temp") return a.rgb_color;
    if (a.color_temp_kelvin) return kelvinRgb(a.color_temp_kelvin);
    const tone = (this.rc.lightTones && this.rc.lightTones[e]) || this.rc.lightTone || "warm";
    return kelvinRgb(LAMP_K[tone] || 2700);
  }
  lamp(cv, e) {
    const d = Math.min(3, window.devicePixelRatio || 1), g = cv.getContext("2d");
    cv.width = 52 * d; cv.height = 52 * d; g.scale(d, d);
    const on = this.isOn(e), v = this.dimmable(e) ? this.lightPct(e) / 100 : 1, a = on ? 0.3 + 0.7 * v : 0;
    const [r, gg, b] = this.lampRgb(e);
    const type = (this.rc.lightTypes && this.rc.lightTypes[e]) || "lamp";
    if (a) { const gr = g.createRadialGradient(26, 30, 2, 26, 30, 26); gr.addColorStop(0, "rgba(" + r + "," + gg + "," + b + "," + 0.75 * a + ")"); gr.addColorStop(1, "rgba(" + r + "," + gg + "," + b + ",0)"); g.fillStyle = gr; g.fillRect(0, 0, 52, 52); }
    const lit = "rgba(" + Math.min(255, r + 30) + "," + Math.min(255, gg + 40) + "," + Math.min(255, b + 60) + "," + (0.6 + 0.4 * a) + ")";
    g.lineWidth = 1.2;
    if (type === "downlight") {
      g.fillStyle = on ? "#e9e6e1" : "#77756f"; g.beginPath(); g.ellipse(26, 22, 14, 5, 0, 0, 7); g.fill();
      g.fillStyle = on ? lit : "#4d4b47"; g.beginPath(); g.ellipse(26, 22, 8, 2.6, 0, 0, 7); g.fill();
    } else if (type === "bulb" || type === "edison") {
      g.strokeStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.moveTo(26, 2); g.lineTo(26, 12); g.stroke();
      g.fillStyle = "#b89a62"; g.fillRect(22.5, 12, 7, 6);
      g.fillStyle = on ? lit : "rgba(200,200,205,.35)"; g.beginPath(); g.arc(26, 27, 9.5, 0, 7); g.fill();
      if (type === "edison") { g.strokeStyle = on ? "rgba(255,240,210,.95)" : "rgba(255,255,255,.4)"; g.beginPath(); g.moveTo(22, 30); g.lineTo(24, 24); g.lineTo(26, 30); g.lineTo(28, 24); g.lineTo(30, 30); g.stroke(); }
    } else {
      g.strokeStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.moveTo(26, 2); g.lineTo(26, 14); g.stroke();
      g.fillStyle = "#c9a46a"; g.fillRect(23, 13, 6, 5);
      g.fillStyle = on ? "#f2efe9" : "#8d8b88"; g.beginPath(); g.moveTo(13, 31); g.quadraticCurveTo(14, 17, 26, 17); g.quadraticCurveTo(38, 17, 39, 31); g.closePath(); g.fill();
      g.fillStyle = on ? lit : "#55534f"; g.beginPath(); g.ellipse(26, 31, 13, 2.8, 0, 0, 7); g.fill();
    }
  }
  _drag() {
    // lights: slide along a row to dim; a tap switches it. Sliders: shades, volume.
    const R = this.shadowRoot;
    this._moveLights();
    let cur = null;
    // no redraw while a finger is down (a tap must land on the button it started on)
    // A lift the dash doesn't see (finger slid off it, phone locked or the app sent to
    // the background mid-touch) must never stop it updating: a touch counts as down
    // for 1.5 s at most, lifts are caught anywhere on the page, and coming back to
    // the app clears it and redraws.
    R.addEventListener("pointerdown", () => { this._down = true; this._downAt = Date.now(); clearTimeout(this._downT); this._downT = setTimeout(lift, 1600); }, true);
    const lift = () => {
      clearTimeout(this._downT);
      if (!this._down && !this._later) return;
      this._down = false;
      if (this._later) { this._later = false; setTimeout(() => !this.fingerDown() && this._render(true), 50); }
    };
    R.addEventListener("pointerup", lift, true);
    R.addEventListener("pointercancel", lift, true);
    if (!this._liftWin) {
      this._liftWin = () => lift();
      this._wake = () => { if (document.visibilityState === "visible") { if (this._mvStop) this._mvStop(); this._down = false; this.dragging = false; this._later = false; this._seen = {}; this._render(true); } };
    }
    window.addEventListener("pointerup", this._liftWin, true);
    window.addEventListener("pointercancel", this._liftWin, true);
    window.addEventListener("blur", this._liftWin);
    document.addEventListener("visibilitychange", this._wake);
    let hm = null; // holding the strip above the room name (the menu button hidden)
    const hmEnd = () => { if (!hm) return; clearTimeout(hm.t); const r = R.querySelector(".hahold"); if (r) r.style.display = "none"; hm = null; };
    R.addEventListener("pointerdown", (ev) => {
      if (!ev.target.closest || !ev.target.closest("[data-hamenu]")) return;
      ev.preventDefault();
      hmEnd();
      const r = R.querySelector(".hahold"), p = r && r.querySelector(".p");
      if (r && p) { r.style.display = "block"; p.style.transition = "none"; p.style.strokeDashoffset = "119.4"; requestAnimationFrame(() => requestAnimationFrame(() => { p.style.transition = "stroke-dashoffset 3s linear"; p.style.strokeDashoffset = "0"; })); }
      hm = { t: setTimeout(() => { hmEnd(); this._haMenu(); }, 3000) };
    });
    R.addEventListener("pointerup", hmEnd);
    R.addEventListener("pointercancel", hmEnd);
    R.addEventListener("pointerleave", hmEnd);
    let cd = null; // a drag on the colour sheet
    R.addEventListener("pointerdown", (ev) => {
      const dz = ev.target.closest("[data-cdrag]");
      if (dz && this.csh) {
        cd = { el: dz, kind: dz.getAttribute("data-cdrag"), id: ev.pointerId };
        dz.setPointerCapture(ev.pointerId);
        this.dragging = true; this._dragAt = Date.now();
        this.cshDrag(cd, ev, false);
      }
    });
    R.addEventListener("pointermove", (ev) => { if (cd && ev.pointerId === cd.id) { this._dragAt = Date.now(); this.cshDrag(cd, ev, false); } });
    const cdEnd = (ev) => { if (!cd || ev.pointerId !== cd.id) return; const c = cd; cd = null; this.cshDrag(c, ev, true); this.dragging = false; this._render(true); };
    R.addEventListener("pointerup", cdEnd);
    R.addEventListener("pointercancel", cdEnd);
    R.addEventListener("contextmenu", (ev) => { if (ev.target.closest(".lt,.csh")) ev.preventDefault(); });
    // a finger put down on a list that is still gliding is there to stop it, not to switch what's under it
    R.addEventListener("scroll", (ev) => { if (ev.target.classList && ev.target.classList.contains("scroll")) this._glideAt = Date.now(); }, { capture: true, passive: true });
    R.addEventListener("pointerdown", (ev) => { this._caught = ev.pointerType !== "mouse" && Date.now() - (this._glideAt || 0) < 150; }, true);
    // once a slide is dimming, the list stays put under it
    this.app.addEventListener("touchmove", (ev) => { if (cur && cur.row && cur.moved && ev.cancelable) ev.preventDefault(); }, { passive: false });
    const TAP = 10; // px a finger may wander and still be a tap
    R.addEventListener("pointerdown", (ev) => {
      if (ev.target.closest("[data-act]")) return;
      const row = ev.target.closest(".lt");
      const sl = ev.target.closest(".slider");
      if (!row && !sl) return;
      if (row && (row.classList.contains("na") || row.classList.contains("rn"))) return; // renaming: never switches it
      if (row && this._caught) return;
      cur = { row, sl, x0: ev.clientX, y0: ev.clientY, moved: false, id: ev.pointerId, last: 0 };
      // hold a light that can change colour: the colour sheet
      if (row && !this.ren) {
        const le = row.getAttribute("data-lt"), cc = le ? this.colCaps(le) : {};
        if (cc.rgb || cc.ct) {
          const me = cur;
          row.classList.add("hold");
          me.ht = setTimeout(() => { if (cur === me && !me.moved) { me.held = true; row.classList.remove("hold"); this.cshOpen(le); } }, 480);
        }
      }
      (row || sl).setPointerCapture(ev.pointerId);
      if (sl) this._slide(cur, ev, false);
    });
    R.addEventListener("pointermove", (ev) => {
      if (!cur || ev.pointerId !== cur.id) return;
      if (cur.ht && (Math.abs(ev.clientX - cur.x0) > 8 || Math.abs(ev.clientY - cur.y0) > 8)) { clearTimeout(cur.ht); cur.ht = 0; cur.row.classList.remove("hold"); }
      if (cur.held) return;
      if (cur.row) {
        const e = cur.row.getAttribute("data-lt");
        // the first few px settle what this touch is, until it lifts: clearly sideways
        // dims, anything else is a scroll (also when the list has no further to go)
        if (!cur.way) {
          const dx = Math.abs(ev.clientX - cur.x0), dy = Math.abs(ev.clientY - cur.y0);
          if (Math.max(dx, dy) < TAP) return;
          cur.way = dx > dy * 1.5 ? "side" : "list";
        }
        if (cur.way !== "side" || !this.dimmable(e)) return;
        cur.moved = true;
        this.dragging = true; this._dragAt = Date.now();
        cur.row.classList.add("drag");
        const r = cur.row.getBoundingClientRect();
        const v = clamp(Math.round(((ev.clientX - r.left) / r.width) * 100), 1, 100);
        this.setOpt(e, { v, on: true });
        cur.row.className = "lt on drag";
        cur.row.querySelector(".fill").style.width = v + "%";
        cur.row.querySelector(".pc").textContent = v + "%";
        cur.row.querySelector(".sw").className = "sw on";
        this.lamp(cur.row.querySelector("canvas"), e);
        const now = Date.now();
        if (now - cur.last > 300) { cur.last = now; this.call("light", "turn_on", { entity_id: e, brightness_pct: v }); }
        cur.v = v;
      } else this._slide(cur, ev, false);
    });
    const end = (ev) => {
      if (!cur || ev.pointerId !== cur.id) return;
      const c = cur;
      cur = null;
      this.dragging = false;
      if (c.ht) clearTimeout(c.ht);
      if (c.row) c.row.classList.remove("hold");
      if (c.held) { setTimeout(() => (this._cshGuard = false), 80); return; } // the lift that ends the hold doesn't close the sheet
      if (c.row) {
        const e = c.row.getAttribute("data-lt");
        if (c.moved && c.v != null) this.call("light", "turn_on", { entity_id: e, brightness_pct: c.v });
        else if (!c.way && ev.type === "pointerup" && Math.max(Math.abs(ev.clientX - c.x0), Math.abs(ev.clientY - c.y0)) < TAP) this.toggle(e);
      } else this._slide(c, ev, true);
      this._render(true);
    };
    R.addEventListener("pointerup", end);
    R.addEventListener("pointercancel", end);
    // full-screen camera: swipe sideways for the next one
    let sw = null;
    R.addEventListener("pointerdown", (ev) => { sw = this.viewCam && ev.target.closest("[data-cview]") ? { x: ev.clientX, y: ev.clientY, t: Date.now() } : null; });
    R.addEventListener("pointerup", (ev) => {
      if (!sw || !this.viewCam) return;
      const dx = ev.clientX - sw.x, dy = ev.clientY - sw.y; sw = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { ev.preventDefault(); this._swiped = Date.now(); this.camGo(dx < 0 ? 1 : -1); }
    });
  }
  _slide(c, ev, done) {
    const sl = c.sl, r = sl.getBoundingClientRect();
    const v = clamp(Math.round(((ev.clientX - r.left) / r.width) * 100), 0, 100);
    this.dragging = !done; this._dragAt = Date.now();
    sl.querySelector("i").style.width = v + "%";
    sl.querySelector("b").style.left = v + "%";
    const e = sl.getAttribute("data-e"), kind = sl.getAttribute("data-kind");
    const now = Date.now();
    if (!done && now - c.last < 300) { c.v = v; return; }
    c.last = now;
    if (kind === "cover") { if (done) this.call("cover", "set_cover_position", { entity_id: e, position: v }); this.setOpt(e + "#pos", { v }); }
    else if (kind === "vol") { this.call("media_player", "volume_set", { entity_id: e, volume_level: v / 100 }); this.setOpt(e + "#vol", { v }); }
    else if (kind === "mvol") {
      // a group: every speaker in it to the same level
      this.setOpt(e + "#mvol", { v });
      [e].concat(this.maMembers(e)).forEach((x) => this.call("media_player", "volume_set", { entity_id: x, volume_level: v / 100 }));
    } else if (kind === "svol") {
      // the speaker that's playing, or one room's amp ("SPD:<id>")
      const dv = e && e.indexOf("SPD:") === 0 ? "&device_id=" + encodeURIComponent(e.slice(4)) : "";
      this.setOpt((dv ? e : "SP") + "#vol", { v }); this.spot().api("PUT", "/me/player/volume?volume_percent=" + v + dv).catch(() => {});
    }
    const pc = sl.parentNode && sl.parentNode.querySelector(".vpc");
    if (pc) pc.textContent = v + "%";
  }
  // what a light can do besides dimming: full colour and / or warm-to-cool white
  colCaps(e) {
    if (domain(e) !== "light") return { rgb: false, ct: false };
    const s = this.st(e), m = (s && s.attributes.supported_color_modes) || [];
    return { rgb: m.some((x) => ["hs", "rgb", "rgbw", "rgbww", "xy"].indexOf(x) >= 0), ct: m.indexOf("color_temp") >= 0 };
  }
  colNow(e) {
    const s = this.st(e), a = (s && s.attributes) || {}, cc = this.colCaps(e);
    const r = { kmin: a.min_color_temp_kelvin || 2200, kmax: a.max_color_temp_kelvin || 6500 };
    const co = this.opt[e + "#col"];
    if (co && co.until > Date.now()) return Object.assign(r, co);
    const hs = Array.isArray(a.hs_color) ? a.hs_color : null;
    r.mode = cc.rgb && (!cc.ct || (a.color_mode && a.color_mode !== "color_temp")) ? "rgb" : "ct";
    r.h = hs ? hs[0] : 0; r.s = hs ? hs[1] / 100 : 0; r.k = a.color_temp_kelvin || 2700;
    return r;
  }
  cshOpen(e) {
    this.csh = e; this.cshTab = this.colNow(e).mode; this._cshIn = true; this._cshGuard = true;
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (er) {}
    this._render(true);
  }
  cshHtml() {
    const e = this.csh, c = this.colNow(e), cc = this.colCaps(e), on = this.isOn(e), v = this.lightPct(e);
    const tab = cc.rgb && cc.ct ? this.cshTab : cc.rgb ? "rgb" : "ct";
    const rgb = this.lampRgb(e).join(",");
    const sub = on ? (c.mode === "rgb" ? "Colour" : Math.round(c.k) + " K white") + (this.dimmable(e) ? " \u00b7 " + v + "%" : "") : "Off";
    let h = '<div class="cshade" data-act="c-x"></div><div class="csh' + (this._cshIn ? " in" : "") + '" style="--lc:' + rgb + '"><div class="grab"></div>';
    h += '<div class="sh"><span class="big" style="background:rgb(' + rgb + ');box-shadow:0 0 24px -4px rgb(' + rgb + ')"></span><div><b>' + esc(this.name(e)) + "</b><small>" + esc(sub) + '</small></div><div class="sw' + (on ? " on" : "") + '" data-act="toggle" data-e="' + esc(e) + '"></div></div>';
    if (cc.rgb && cc.ct) h += '<div class="seg2"><div data-act="c-tab" data-v="rgb" class="' + (tab === "rgb" ? "on" : "") + '">Colour</div><div data-act="c-tab" data-v="ct" class="' + (tab === "ct" ? "on" : "") + '">White</div></div>';
    if (tab === "rgb") h += '<div class="cwh" data-cdrag="wheel"><canvas width="440" height="440"></canvas><span class="cknob"></span></div>';
    else h += '<div><div class="ctb" data-cdrag="ct"><span class="cknob"></span></div><div class="ctl"><span>Warm</span><span>Cool</span></div></div>';
    if (this.dimmable(e)) h += '<div class="cbr">' + line("sun") + '<div class="cbb" data-cdrag="bri"><i style="width:' + (on ? v : 0) + '%"></i><span>' + (on ? v + "%" : "Off") + "</span></div></div>";
    let sw = "";
    CSWATCH.forEach((x, i) => {
      if ((x[1] === "rgb" && !cc.rgb) || (x[1] === "ct" && !cc.ct)) return;
      const col = x[1] === "rgb" ? hsvRgb(x[2], x[3], 1) : kelvinRgb(x[2]);
      const sel = on && x[1] === c.mode && (x[1] === "ct" ? Math.abs(c.k - x[2]) < 150 : Math.abs(c.h - x[2]) < 6 && Math.abs(c.s - x[3]) < 0.06);
      sw += '<div data-act="c-sw" data-v="' + i + '" title="' + x[0] + '" class="' + (sel ? "on" : "") + '" style="background:rgb(' + col.join(",") + ')"></div>';
    });
    if (sw) h += '<div class="csw">' + sw + "</div>";
    return h + "</div>";
  }
  cshPaint() {
    const pg = this.app.querySelector(".pg"), cv = pg.querySelector(".cwh canvas");
    if (cv) {
      if (!this._wheel) {
        const img = new ImageData(440, 440), R = 220;
        for (let y = 0; y < 440; y++) for (let x = 0; x < 440; x++) {
          const dx = x - R, dy = y - R, d = Math.sqrt(dx * dx + dy * dy), o = (y * 440 + x) * 4;
          if (d > R) continue;
          const [r, g, b] = hsvRgb((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, d / R, 1);
          img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = d > R - 1.5 ? 120 : 255;
        }
        this._wheel = img;
      }
      cv.getContext("2d").putImageData(this._wheel, 0, 0);
    }
    this.cshKnobs();
  }
  cshKnobs() {
    const pg = this.app.querySelector(".pg"), c = this.colNow(this.csh);
    const wk = pg.querySelector(".cwh .cknob");
    if (wk) { const a = (c.h * Math.PI) / 180, r = c.s * 110; wk.style.left = 110 + Math.cos(a) * r + "px"; wk.style.top = 110 + Math.sin(a) * r + "px"; wk.style.background = "rgb(" + hsvRgb(c.h, c.s, 1).join(",") + ")"; }
    const tk = pg.querySelector(".ctb .cknob");
    if (tk) { tk.style.left = clamp((c.k - c.kmin) / (c.kmax - c.kmin), 0, 1) * 100 + "%"; tk.style.background = "rgb(" + kelvinRgb(c.k).join(",") + ")"; }
  }
  // a drag on the wheel / white bar / brightness bar: the screen follows the finger, Home Assistant every 300 ms and on lift
  cshDrag(cd, ev, done) {
    const e = this.csh; if (!e) return;
    const r = cd.el.getBoundingClientRect(), c = this.colNow(e);
    let data = null;
    if (cd.kind === "wheel") {
      const dx = ev.clientX - r.left - r.width / 2, dy = ev.clientY - r.top - r.height / 2;
      const h = Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360), sat = clamp(Math.sqrt(dx * dx + dy * dy) / (r.width / 2), 0, 1);
      this.setOpt(e + "#col", { mode: "rgb", h, s: sat, k: c.k });
      data = { hs_color: [h, Math.round(sat * 100)] };
    } else if (cd.kind === "ct") {
      const k = Math.round((c.kmin + clamp((ev.clientX - r.left) / r.width, 0, 1) * (c.kmax - c.kmin)) / 50) * 50;
      this.setOpt(e + "#col", { mode: "ct", h: c.h, s: c.s, k });
      data = { color_temp_kelvin: k };
    } else {
      const v = clamp(Math.round(((ev.clientX - r.left) / r.width) * 100), 1, 100);
      this.setOpt(e, { v, on: true });
      data = { brightness_pct: v };
    }
    if (cd.kind !== "bri") this.setOpt(e, { on: true });
    // what's on screen, without a redraw
    const pg = this.app.querySelector(".pg"), rgb = this.lampRgb(e).join(","), v = this.lightPct(e);
    const sh = pg.querySelector(".csh");
    if (sh) {
      sh.style.setProperty("--lc", rgb);
      const big = sh.querySelector(".big"); if (big) { big.style.background = "rgb(" + rgb + ")"; big.style.boxShadow = "0 0 24px -4px rgb(" + rgb + ")"; }
      const cn = this.colNow(e), sm = sh.querySelector(".sh small");
      if (sm) sm.textContent = (cn.mode === "rgb" ? "Colour" : Math.round(cn.k) + " K white") + (this.dimmable(e) ? " \u00b7 " + v + "%" : "");
      const bb = sh.querySelector(".cbb"); if (bb) { bb.firstChild.style.width = v + "%"; bb.lastChild.textContent = v + "%"; }
      const sw = sh.querySelector(".sh .sw"); if (sw) sw.className = "sw on";
      sh.querySelectorAll(".csw .on").forEach((x) => x.classList.remove("on"));
    }
    this.cshKnobs();
    const row = [...pg.querySelectorAll(".lt[data-lt]")].filter((x) => x.getAttribute("data-lt") === e)[0];
    if (row) { row.style.setProperty("--lc", rgb); const cv = row.querySelector("canvas"); if (cv) this.lamp(cv, e); }
    cd.data = Object.assign(cd.data || {}, data);
    const now = Date.now();
    if (done || now - (cd.last || 0) > 300) {
      const js = JSON.stringify(cd.data);
      if (js !== cd.sent) { cd.sent = js; this.call("light", "turn_on", Object.assign({ entity_id: e }, cd.data)); }
      cd.last = now; cd.data = null;
    }
  }
  // a light Home Assistant can't reach (unavailable, or gone)
  lightNa(e) { const s = this.st(e); return !s || s.state === "unavailable"; }
  // switched on from the dash: always 100%, not the level it was dimmed to before it went
  // off (its colour is kept). Lights that can't dim, and switches, are just switched on.
  lightsOn(es) {
    const dim = es.filter((x) => this.dimmable(x)), rest = es.filter((x) => dim.indexOf(x) < 0);
    es.forEach((x) => this.setOpt(x, { on: true, v: 100 }));
    if (dim.length) this.call("light", "turn_on", { entity_id: dim, brightness_pct: 100 });
    if (rest.length) this.call("homeassistant", "turn_on", { entity_id: rest });
  }
  toggle(e) {
    if (this.lightNa(e)) { this._toast(this.name(e) + " is unavailable"); this._render(true); return; }
    const on = !this.uOn(e);
    const d = domain(e);
    if (on && d === "light") { this.lightsOn([e]); this._render(true); return; }
    this.setOpt(e, { on });
    if (d === "light" || d === "switch" || d === "fan" || d === "input_boolean") this.call(d, on ? "turn_on" : "turn_off", { entity_id: e });
    else if (d === "climate" || d === "water_heater") {
      // a geyser that is a thermostat itself: its own on / off, or else its first mode
      const a = this.st(e).attributes, ft = a.supported_features || 0;
      if (d === "climate") { const m = (a.hvac_modes || []).filter((x) => x !== "off"); this.call(d, "set_hvac_mode", { entity_id: e, hvac_mode: on ? (m.indexOf("heat") >= 0 ? "heat" : m[0] || "heat") : "off" }); }
      else if (ft & 8) this.call(d, on ? "turn_on" : "turn_off", { entity_id: e });
      else this.call(d, "set_operation_mode", { entity_id: e, operation_mode: on ? (a.operation_list || []).filter((x) => x !== "off")[0] || "electric" : "off" });
    }
    else this.call("homeassistant", on ? "turn_on" : "turn_off", { entity_id: e });
    this._render(true);
  }

  // ---- comfort -----------------------------------------------------------------
  // a fan (or heater) that is only a switch, picked under Comfort
  comfortFan(e) {
    const s = this.st(e); if (!s) return "";
    const on = this.isOn(e), d = domain(e), a = s.attributes;
    let st = s.state === "unavailable" ? "Unavailable" : on ? "On" : "Off";
    if (d === "fan" && on && a.percentage != null) st += " \u00b7 " + a.percentage + "%";
    let h = '<div class="card' + (on ? " fon" : "") + '"><div class="row"><span class="fico">' + line(d === "fan" || /fan/i.test(this.name(e)) ? "fan" : "power") + '</span><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + esc(st) + '</small></div><div class="sw' + (on ? " on" : "") + '" data-act="toggle" data-e="' + esc(e) + '"></div></div>';
    if (d === "fan" && on && a.percentage != null && (a.supported_features & 1)) {
      h += '<div class="wrapc">';
      [[33, "Low"], [66, "Medium"], [100, "High"]].forEach((p) => { const cur = a.percentage <= 33 ? 33 : a.percentage <= 66 ? 66 : 100; h += '<div class="chip' + (p[0] === cur ? " on" : "") + '" data-act="fpct" data-e="' + esc(e) + '" data-v="' + p[0] + '">' + p[1] + "</div>"; });
      h += "</div>";
    }
    return h + "</div>";
  }
  // the mode an aircon was last in, so its switch can turn it back on in that mode
  acLast(e) {
    const s = this.st(e); this._acl = this._acl || {};
    if (s && s.state !== "off" && s.state !== "unavailable") this._acl[e] = s.state;
    if (this._acl[e]) return this._acl[e];
    const hm = (s && s.attributes.hvac_modes) || [];
    return hm.indexOf("cool") >= 0 ? "cool" : hm.filter((m) => m !== "off")[0] || "cool";
  }
  pClimate() {
    const all = this.room().climate || [];
    const es = all.filter((e) => domain(e) === "climate"), others = all.filter((e) => domain(e) !== "climate");
    if (!all.length) { this._dial = null; return '<div class="empty">No climate in this room.</div>'; }
    const ren = !!this.ren;
    let chips = '<div class="chips">';
    if (ren) chips += '<div class="chip dot" data-act="ren-done" style="background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent">Done</div><div class="chip" data-act="ren-cancel">Cancel</div>';
    else {
      const anyOn = es.some((e) => { const s = this.st(e); return s && s.state !== "off" && s.state !== "unavailable"; }) || others.some((e) => this.isOn(e));
      chips += '<div class="chip dot' + (anyOn ? "" : " off") + '" data-act="cloff"><i></i>All off</div><div class="chip" data-act="ren">' + line("pencil") + "Rename</div>";
    }
    chips += "</div>";
    if (ren) {
      this._dial = null;
      const rrow = (e) => {
        const v = this.renDraft && e in this.renDraft ? this.renDraft[e] : (this.conf && this.conf.names && this.conf.names[e]) || "";
        return '<div class="lt rn acrn"><span class="mi">' + line(domain(e) === "climate" ? "therm" : domain(e) === "fan" || /fan/i.test(this.haName(e)) ? "fan" : "power") + '</span><div class="nm"><input data-in="lname" data-e="' + esc(e) + '" value="' + esc(v) + '" placeholder="' + esc(this.haName(e)) + '" maxlength="40"><small>' + esc(this.haName(e)) + " · " + esc(e) + "</small></div></div>";
      };
      let h = "";
      if (es.length) h += '<div class="lbl" style="padding:4px 4px 0">Aircons</div>' + es.map(rrow).join("");
      if (others.length) h += '<div class="lbl" style="padding:8px 4px 0">Fans &amp; switches</div>' + others.map(rrow).join("");
      return chips + '<div class="scroll">' + h + '<div class="hint">Type a new name · leave it empty to use the Home Assistant name · every phone shows it</div></div>';
    }
    const fanCards = others.length ? '<div class="lbl" style="padding:6px 4px 0">Fans &amp; switches</div>' + others.map((e) => this.comfortFan(e)).join("") : "";
    if (!es.length) { this._dial = null; return chips + '<div class="scroll">' + fanCards + "</div>"; }
    if (!this.cl || es.indexOf(this.cl) < 0) this.cl = es[0];
    const tOf = (x, a) => (this.opt[x + "#t"] && this.opt[x + "#t"].until > Date.now() ? this.opt[x + "#t"].v : a.temperature);
    const fmt = (v) => (v == null || isNaN(Number(v)) ? "–" : Number(v).toFixed(Number(v) % 1 ? 1 : 0));
    // one card per aircon: tap to control it
    let units = "";
    if (es.length > 1) {
      units = '<div class="acu">';
      es.forEach((x) => {
        const s = this.st(x), a = (s && s.attributes) || {}, m = s ? s.state : "unavailable", off = m === "off" || m === "unavailable";
        const sub = !s || m === "unavailable" ? "Unavailable" : off ? "Off" : (MODE[m] || m) + (tOf(x, a) != null ? " · " + fmt(tOf(x, a)) + "°" : "");
        units += '<div class="acun' + (x === this.cl ? " acsel" : "") + (off ? " isoff" : "") + '" data-act="cl" data-e="' + esc(x) + '" style="--mc:' + (MODE_COL[m] || "#8a8a8a") + '"><div class="u1"><span class="acmi">' + line(MODE_ICON[m] || "climate") + "</span>" + (a.current_temperature != null ? '<span class="in">' + fmt(a.current_temperature) + "° in</span>" : "") + "</div><b>" + esc(this.name(x)) + "</b><small>" + esc(sub) + "</small></div>";
      });
      units += "</div>";
    }
    const e = this.cl, s = this.st(e);
    if (!s || s.state === "unavailable") { this._dial = null; return chips + '<div class="scroll">' + units + '<div class="card accd off"><div class="achd"><div class="nm"><b>' + esc(s ? this.name(e) : e) + "</b><small>Unavailable in Home Assistant</small></div></div></div>" + fanCards + "</div>"; }
    const a = s.attributes, mode = s.state, off = mode === "off", last = this.acLast(e);
    const t = tOf(e, a);
    const col = off ? "#8a8a8a" : MODE_COL[mode] || "#f3d39a";
    const fan = a.fan_mode != null ? String(a.fan_mode) : "";
    const cap = (x) => String(x).charAt(0).toUpperCase() + String(x).slice(1);
    const sub = off ? "Off" + (t != null ? " · was " + (MODE[last] || last).toLowerCase() + " to " + fmt(t) + "°" : "") : (MODE[mode] || mode) + (t != null ? " to " + fmt(t) + "°" : "") + (fan ? " · fan " + fan.replace(/_/g, " ") : "");
    let h = units + '<div class="card accd' + (off ? " off" : "") + '" style="--mc:' + col + '">';
    h += '<div class="achd"><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + esc(sub) + '</small></div></div>';
    this._dial = { t, min: a.min_temp || 16, max: a.max_temp || 30, col: off ? "#6d6b68" : col, inside: a.current_temperature };
    h += '<div class="acdr"><div class="acpm" data-act="tmp" data-v="-1">' + line("minus") + '</div><div class="dial"><svg viewBox="0 0 200 200"><path d="M40 160 A85 85 0 1 1 160 160" stroke="rgba(255,255,255,.1)" stroke-width="10" fill="none" stroke-linecap="round"/><path class="arc" d="M40 160 A85 85 0 1 1 160 160" stroke-width="10" fill="none" stroke-linecap="round" pathLength="100"/><line class="inmk" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0"/><circle class="knob" r="9" fill="#fff"/></svg>' +
      '<div class="c"><small>' + (off ? "Off" : esc(MODE[mode] || mode) + (t != null ? " to" : "")) + "</small><b>" + (t != null ? fmt(t) + "<sup>°</sup>" : "–") + "</b><span>" + (off ? "Tap a mode to start" : "Set temperature") + "</span></div></div>" +
      '<div class="acpm" data-act="tmp" data-v="1">' + line("plus") + "</div></div>";
    let st = "";
    if (a.current_temperature != null) st += "<div>" + line("therm") + "<em>Inside</em> " + fmt(a.current_temperature) + "°</div>";
    if (a.current_humidity != null) st += "<div>" + line("drop") + "<em>Humidity</em> " + Math.round(a.current_humidity) + "%</div>";
    if (st) h += '<div class="acst">' + st + "</div>";
    const hm = a.hvac_modes || [];
    const modes = hm.filter((m) => m !== "off").concat(hm.indexOf("off") >= 0 ? ["off"] : []);
    const hl = mode;
    if (modes.length) h += '<div class="acsec"><span class="lbl">Mode</span><div class="acseg">' + modes.map((m) => '<div class="' + (m === hl ? "on" : "") + (m === "off" ? " acoff" : "") + '" data-act="hvac" data-v="' + esc(m) + '">' + line(MODE_ICON[m] || "climate") + esc(MODE[m] || cap(m)) + "</div>").join("") + "</div></div>";
    if ((a.fan_modes || []).length) h += '<div class="acsec"><span class="lbl">Fan speed</span><div class="acseg spd">' + a.fan_modes.map((m) => '<div class="' + (String(m) === fan ? "on" : "") + '" data-act="fan" data-v="' + esc(m) + '">' + esc(cap(String(m).replace(/_/g, " "))) + "</div>").join("") + "</div></div>";
    h += "</div>";
    return chips + '<div class="scroll">' + h + fanCards + "</div>";
  }
  paintDial() {
    const d = this._dial, arc = this.shadowRoot.querySelector(".arc"), kn = this.shadowRoot.querySelector(".knob"), mk = this.shadowRoot.querySelector(".inmk");
    if (!d || !arc || d.t == null) return;
    const k = clamp((d.t - d.min) / (d.max - d.min), 0, 1);
    arc.setAttribute("stroke", d.col);
    arc.setAttribute("stroke-dasharray", k * 100 + " 100");
    try {
      const L = arc.getTotalLength(), p = arc.getPointAtLength(k * L); kn.setAttribute("cx", p.x); kn.setAttribute("cy", p.y);
      // a small white mark on the ring at the room's temperature
      if (mk && d.inside != null && !isNaN(Number(d.inside))) {
        const q = arc.getPointAtLength(clamp((Number(d.inside) - d.min) / (d.max - d.min), 0, 1) * L), cx = 100, cy = 100;
        mk.setAttribute("x1", q.x); mk.setAttribute("y1", q.y); mk.setAttribute("x2", cx + (q.x - cx) * 1.13); mk.setAttribute("y2", cy + (q.y - cy) * 1.13); mk.setAttribute("opacity", ".75");
      }
    } catch (e) {}
  }

  // ---- shades / media / scenes / security / cameras / utilities ------------------------
  slider(e, kind, v) {
    return '<div class="slider" data-e="' + esc(e) + '" data-kind="' + kind + '"><i style="width:' + v + '%"></i><b style="left:' + v + '%"></b></div>';
  }
  pShades() {
    const card = (e) => {
      const s = this.st(e); if (!s) return "";
      const pos = this.opt[e + "#pos"] && this.opt[e + "#pos"].until > Date.now() ? this.opt[e + "#pos"].v : s.attributes.current_position;
      return '<div class="card"><div class="row"><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + esc(pos != null ? pos + "% open" : s.state) + '</small></div><div class="ctrls" style="gap:10px"><div class="ib" data-act="cov" data-v="open_cover" data-e="' + esc(e) + '">' + line("up") + '</div><div class="ib" data-act="cov" data-v="stop_cover" data-e="' + esc(e) + '">' + line("stop") + '</div><div class="ib" data-act="cov" data-v="close_cover" data-e="' + esc(e) + '">' + line("down") + "</div></div></div>" + (pos != null ? this.slider(e, "cover", pos) : "") + "</div>";
    };
    let h = "";
    const groups = this.room().shadeGroups;
    if (groups) groups.forEach((g, gi) => {
      // Whole House: each room's curtains under the room, with open / close for the room
      const n = g.shades.filter((e) => { const s = this.st(e); return s && (s.state === "open" || s.state === "opening"); }).length;
      h += '<div class="lgh"><div><b>' + esc(g.name) + "</b><small>" + n + " of " + g.shades.length + ' open</small></div><div class="ctrls" style="gap:8px;padding:0"><div class="ib sm" data-act="covg" data-v="open_cover" data-g="' + gi + '">' + line("up") + '</div><div class="ib sm" data-act="covg" data-v="close_cover" data-g="' + gi + '">' + line("down") + "</div></div></div>";
      g.shades.forEach((e) => (h += card(e)));
    });
    else this.room().shades.forEach((e) => (h += card(e)));
    return '<div class="scroll">' + (h || '<div class="empty">No shades in this room.</div>') + "</div>";
  }
  pMedia() {
    let h = "";
    this.room()[this.page].forEach((e) => {
      const s = this.st(e); if (!s) return;
      const a = s.attributes, on = s.state !== "off" && s.state !== "unavailable" && s.state !== "standby";
      const vol = this.opt[e + "#vol"] && this.opt[e + "#vol"].until > Date.now() ? this.opt[e + "#vol"].v : a.volume_level != null ? Math.round(a.volume_level * 100) : null;
      const pic = a.entity_picture ? '<div class="art" style="background-image:url(&quot;' + esc(a.entity_picture) + '&quot;)"></div>' : '<div class="art">' + line(this.page === "watch" ? "watch" : "music") + "</div>";
      const title = a.media_title || (on ? (s.state === "playing" ? "Playing" : s.state.charAt(0).toUpperCase() + s.state.slice(1)) : "Off");
      const sub = a.media_artist || a.app_name || a.source || "";
      let src = "";
      if (on && Array.isArray(a.source_list) && a.source_list.length) { src = '<div class="chips" style="padding:0">'; a.source_list.slice(0, 12).forEach((x) => (src += '<div class="chip' + (x === a.source ? " on" : "") + '" data-act="src" data-e="' + esc(e) + '" data-v="' + esc(x) + '">' + esc(x) + "</div>")); src += "</div>"; }
      h += '<div class="card"><div class="row">' + pic + '<div class="nm"><b>' + esc(title) + "</b><small>" + esc(this.name(e)) + (sub ? " \u00b7 " + esc(sub) : "") + '</small></div><div class="sw' + (on ? " on" : "") + '" data-act="power" data-e="' + esc(e) + '"></div></div>' +
        (on ? '<div class="ctrls"><div class="ib" data-act="mp" data-v="media_previous_track" data-e="' + esc(e) + '">' + line("prev") + '</div><div class="ib big" data-act="mp" data-v="media_play_pause" data-e="' + esc(e) + '">' + (s.state === "playing" ? PAUSE : PLAY) + '</div><div class="ib" data-act="mp" data-v="media_next_track" data-e="' + esc(e) + '">' + line("next") + "</div></div>" : "") +
        (on && vol != null ? '<div class="row">' + line("vol") + this.slider(e, "vol", vol) + "</div>" : "") + src + "</div>";
    });
    return '<div class="scroll">' + (h || '<div class="empty">Nothing set up here for this room.</div>') + "</div>";
  }
  // ===== Listen: Music Assistant / Spotify (as on the panels), or the room's players =====
  lmode() {
    const li = this.li || {};
    const want = this.lsrc || this.P.lsrc || (this.conf && this.conf.listenStart) || "ma";
    if (want === "spotify" && li.spotify) return "spotify";
    if (li.ma) return "ma";
    if (li.spotify) return "spotify";
    return "plain";
  }
  pListen() {
    const mode = this.lmode(), li = this.li || {};
    if (mode === "plain") return this.pMedia();
    let h = "";
    if (li.ma && li.spotify) h += '<div class="seg"><div data-act="lsrc" data-v="ma" class="' + (mode === "ma" ? "on" : "") + '">Music Assistant</div><div data-act="lsrc" data-v="spotify" class="' + (mode === "spotify" ? "on" : "") + '">Spotify</div></div>';
    h += mode === "ma" ? this.maHtml() : this.spHtml();
    return '<div class="scroll">' + h + "</div>";
  }
  libRow(it, act, extra) {
    const img = it.image || it.thumb || "";
    return '<div class="li' + (it.round ? " round" : "") + (it.now ? " now" : "") + '" data-act="' + act + '"' + (extra || "") + '><div class="a"' + (img ? ' style="background-image:url(&quot;' + esc(img) + '&quot;)"' : "") + ">" + (img ? "" : line(it.icon || "music")) + "</div><div><b>" + esc(it.name) + "</b><small>" + esc(it.sub || "") + "</small></div>" + (it.chev === false ? "" : line("chevr")) + "</div>";
  }
  nowCard(o) {
    // o: {art, title, sub, on, playing, vol, zone, cmd:(k)->act attrs}
    return '<div class="card"><div class="np"><div class="art"' + (o.art ? ' style="background-image:url(&quot;' + esc(o.art) + '&quot;)"' : "") + ">" + (o.art ? "" : line("music")) + '</div><div class="npt"><b>' + esc(o.title) + "</b><small>" + esc(o.sub || "") + "</small>" + (o.where ? "<small>" + esc(o.where) + "</small>" : "") + "</div></div>" +
      (o.noCtrl ? "" : '<div class="ctrls"><div class="ib" data-act="' + o.act + '" data-v="prev">' + line("prev") + '</div><div class="ib big" data-act="' + o.act + '" data-v="play">' + (o.playing ? PAUSE : PLAY) + '</div><div class="ib" data-act="' + o.act + '" data-v="next">' + line("next") + "</div></div>") +
      (o.vol != null ? '<div class="row">' + line("vol") + (o.zone ? '<span class="lbl">Zone · ' + o.zone + "</span>" : "") + this.slider(o.volKey, o.volKind, o.vol) + '<span class="vpc">' + o.vol + "%</span></div>" : "") + "</div>";
  }
  // ---- Music Assistant (Home Assistant's Music Assistant integration) ----
  // the speakers this person can play on: everyone's, or only the ones in their rooms
  maPs() { const ps = (this.li && this.li.maPlayers) || []; if (!this.someRooms) return ps; const m = this.musicAll(); return ps.filter((e) => m.indexOf(e) >= 0); }
  maTarget() {
    const ps = this.maPs();
    if (this.maT && ps.indexOf(this.maT) >= 0) return this.maT;
    const mine = this.room().music.filter((e) => ps.indexOf(e) >= 0)[0];
    return mine || ps.filter((e) => this.st(e) && this.st(e).state === "playing")[0] || ps[0] || null;
  }
  maMembers(t) { const s = this.st(t); return ((s && s.attributes.group_members) || []).filter((x) => x !== t); }
  maHtml() {
    const t = this.maTarget();
    if (!t) return '<div class="empty">' + (this.someRooms ? "No Music Assistant speakers in your rooms." : "No Music Assistant speakers found in Home Assistant.") + "</div>";
    const s = this.st(t) || { state: "off", attributes: {} }, a = s.attributes;
    const mem = this.maMembers(t);
    const vol = this.opt[t + "#mvol"] && this.opt[t + "#mvol"].until > Date.now() ? this.opt[t + "#mvol"].v : a.volume_level != null ? Math.round(a.volume_level * 100) : null;
    let h = this.nowCard({ art: a.entity_picture, title: a.media_title || (s.state === "playing" ? "Playing" : "Pick something to play"), sub: [a.media_artist, a.media_album_name].filter(Boolean).join(" · "), where: "on " + this.name(t) + (mem.length ? " + " + mem.length : ""), playing: s.state === "playing", act: "mact", vol, volKey: t, volKind: "mvol", zone: mem.length ? mem.length + 1 : 0 });
    const tab = this.libTab || "fav";
    if (tab !== "group" && tab !== "search") h += '<div class="lbl">Speakers</div>' + this.maSpeakers(t, mem);
    h += '<div class="chips" style="padding:0">';
    [["fav", "Favourites"], ["playlists", "Playlists"], ["artists", "Artists"], ["radio", "Radio"], ["search", "Search"], ["group", "Group"]].forEach((x) => (h += '<div class="chip' + (x[0] === tab ? " on" : "") + '" data-act="ltab" data-v="' + x[0] + '">' + x[1] + "</div>"));
    h += "</div>";
    return h + '<div class="card lib">' + this.maLib(t, tab, mem) + "</div>";
  }
  maSpeakers(t, mem) {
    let h = '<div class="spk">';
    this.maPs().forEach((x) => {
      const on = x === t, g = mem.indexOf(x) >= 0, xs = this.st(x);
      h += '<div class="sk' + (on ? " on" : g ? " grp" : "") + '" data-act="mpick" data-e="' + esc(x) + '">' + line("speaker") + "<b>" + esc(this.name(x)) + "</b><small>" + (on ? "Playing on" : g ? "Joined" : xs && xs.state === "playing" ? "Playing" : "Tap to switch") + "</small>" + (on ? "" : '<div class="jn" data-act="mjoin" data-e="' + esc(x) + '">' + (g ? "✓" : "+") + "</div>") + "</div>";
    });
    return h + "</div>";
  }
  maLib(t, tab, mem) {
    if (tab === "group") {
      let h = '<div class="lbl" style="padding:2px 4px 6px">Play in more rooms with ' + esc(this.name(t)) + "</div>";
      this.maPs().filter((x) => x !== t).forEach((x) => {
        const g = mem.indexOf(x) >= 0;
        h += '<div class="li" data-act="mjoin" data-e="' + esc(x) + '"><div class="a">' + line("speaker") + "</div><div><b>" + esc(this.name(x)) + "</b><small>" + (g ? "In the group" : "Not in the group") + '</small></div><span class="chip' + (g ? " on" : "") + '" style="height:30px">' + (g ? "Joined" : "Add") + "</span></div>";
      });
      return h;
    }
    if (this.libOpen) return this.tracksHtml("mtrack");
    if (tab === "search") return '<input class="inp" data-in="lq" placeholder="Search Music Assistant" value="' + esc(this.lq || "") + '" autocomplete="off"><div class="lres">' + this.maSearchHtml() + "</div>";
    const items = (this.libCache || {})[tab];
    if (!items) { this.maLoad(tab); return '<div class="empty" style="padding:20px">Loading…</div>'; }
    if (items.err) return '<div class="empty" style="padding:20px">' + esc(items.err) + "</div>";
    if (!items.length) return '<div class="empty" style="padding:20px">' + (tab === "fav" ? "No favourites yet: star playlists or stations in Music Assistant." : "Nothing here in Music Assistant yet.") + "</div>";
    return items.map((it, i) => this.libRow(this.maItem(it), "mitem", ' data-v="' + tab + ":" + i + '"')).join("");
  }
  maItem(it) {
    const mt = it.media_type;
    return { name: it.name, image: it.image, sub: mt === "radio" ? "Radio" : mt === "album" ? "Album" : mt === "artist" ? "Artist" : mt === "track" ? (it.artists && it.artists[0] && it.artists[0].name) || "Song" : "Playlist", round: mt === "artist", chev: mt !== "radio" && mt !== "track", icon: mt === "radio" ? "radio" : "music" };
  }
  maLoad(tab) {
    const c = this.libCache || (this.libCache = {});
    if (c["_" + tab]) return;
    c["_" + tab] = true;
    const lib = (mt, fav) => this._hass.callWS({ type: "ar_4c_dash/listen", op: "library", media_type: mt, favorite: !!fav }).then((r) => (r && r.items) || []);
    const p = tab === "fav" ? Promise.all([lib("playlist", true), lib("radio", true), lib("album", true)]).then((x) => x[0].concat(x[1], x[2])) : lib(tab === "playlists" ? "playlist" : tab === "artists" ? "artist" : "radio");
    p.then((items) => { c[tab] = items; }).catch((e) => { c[tab] = { err: "Music Assistant: " + (e && e.message ? e.message : "can't load this") }; }).then(() => { c["_" + tab] = false; this._render(true); });
  }
  maSearchHtml() {
    const r = this.lres;
    if (!this.lq) return '<div class="empty" style="padding:16px">Type an artist, song, playlist or station.</div>';
    if (!r) return '<div class="empty" style="padding:16px">Searching…</div>';
    let h = "";
    [["playlists", "Playlists"], ["artists", "Artists"], ["albums", "Albums"], ["tracks", "Songs"], ["radio", "Radio"]].forEach((g) => {
      const l = r[g[0]] || [];
      if (!l.length) return;
      h += '<div class="lbl" style="padding:8px 4px 2px">' + g[1] + "</div>" + l.map((it, i) => this.libRow(this.maItem(it), "mitem", ' data-v="s' + g[0] + ":" + i + '"')).join("");
    });
    return h || '<div class="empty" style="padding:16px">Nothing found.</div>';
  }
  maFind(key) {
    const [tab, i] = key.split(":");
    if (tab[0] === "s") return ((this.lres || {})[tab.slice(1)] || [])[Number(i)];
    return ((this.libCache || {})[tab] || [])[Number(i)];
  }
  // a playlist, album or artist: its songs (Home Assistant's media browser for the speaker)
  openLib(it, ent, kind) {
    this.libOpen = { name: it.name, uri: it.uri || it.id, type: it.media_type || it.type, kind, tracks: null };
    const lo = this.libOpen;
    const done = (tracks) => { if (this.libOpen === lo) { lo.tracks = tracks; this._render(true); } };
    if (kind === "sp") {
      const path = lo.type === "playlist" ? "/playlists/" + it.id + "/tracks?limit=100" : "/artists/" + it.id + "/top-tracks?market=from_token";
      this.spot().api("GET", path).then((j) => done(((j && (j.items || j.tracks)) || []).map((x) => x.track || x).filter((x) => x && x.uri).map((x) => ({ name: x.name, sub: (x.artists || []).map((a) => a.name).join(", "), uri: x.uri, image: x.album && x.album.images && x.album.images.length ? x.album.images[x.album.images.length - 1].url : "" })))).catch((e) => done({ err: e.message }));
      return;
    }
    this._hass.callWS({ type: "media_player/browse_media", entity_id: ent, media_content_id: lo.uri, media_content_type: lo.type })
      .then((b) => done(((b && b.children) || []).filter((x) => x.can_play).map((x) => ({ name: x.title, sub: "", uri: x.media_content_id, image: x.thumbnail }))))
      .catch((e) => done({ err: e && e.message ? e.message : "Can't open this" }));
  }
  tracksHtml(act) {
    const lo = this.libOpen;
    let h = '<div class="row" style="padding:2px 2px 6px"><div class="chip" data-act="lback">' + line("chevl") + "Back</div><b style=\"font-weight:400;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\">" + esc(lo.name) + '</b><div class="chip on" data-act="' + act + '" data-v="all">' + PLAY + "Play</div></div>";
    if (!lo.tracks) return h + '<div class="empty" style="padding:20px">Loading…</div>';
    if (lo.tracks.err) return h + '<div class="empty" style="padding:20px">' + esc(lo.tracks.err) + "</div>";
    return h + lo.tracks.map((t, i) => this.libRow({ name: t.name, sub: t.sub, image: t.image, chev: false }, act, ' data-v="' + i + '"')).join("");
  }
  maPlay(t, uris, type) {
    this.call("music_assistant", "play_media", { entity_id: t, media_id: uris, media_type: type });
    this._toast("Playing on " + this.name(t));
  }
  // ---- Spotify (Spotify's Web API, with Home Assistant's Spotify login) ----
  spot() {
    if (this.sp) return this.sp;
    const card = this;
    const sp = (this.sp = {
      tok: null, exp: 0, player: null, devices: [], err: null, poll: null,
      token(force) {
        if (!force && this.tok && Date.now() < this.exp) return Promise.resolve(this.tok);
        return card._hass.callWS({ type: "ar_4c_dash/listen", op: "spotify_token" }).then((r) => {
          if (!r || !r.token) { this.err = (r && r.error) || "Spotify isn't available"; throw new Error(this.err); }
          this.err = null; this.tok = r.token; this.exp = r.expires_at ? r.expires_at * 1000 - 60000 : Date.now() + 50 * 60000;
          return this.tok;
        });
      },
      api(method, path, body, retried) {
        return this.token(false).then((tok) => fetch(path.indexOf("http") === 0 ? path : "https://api.spotify.com/v1" + path, { method, headers: Object.assign({ Authorization: "Bearer " + tok }, body ? { "Content-Type": "application/json" } : {}), body: body ? JSON.stringify(body) : undefined }).then((r) => {
          if (r.status === 401 && !retried) { this.tok = null; return this.api(method, path, body, true); }
          if (r.status === 204 || r.status === 202) return null;
          return r.text().then((t) => { let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) throw new Error((j && j.error && (j.error.message || j.error.reason)) || "HTTP " + r.status); return j; });
        }));
      },
      refresh() {
        return Promise.all([this.api("GET", "/me/player").catch(() => null), this.api("GET", "/me/player/devices").catch(() => null)]).then((r) => {
          this.player = r[0]; this.devices = (r[1] && r[1].devices) || this.devices; this.loaded = true;
          if ((card.page === "music" && card.lmode() === "spotify") || card.sheet === "settings") card._render(true);
        }).catch((e) => { this.err = e.message; card._render(true); });
      },
      start() { if (this.poll) return; this.refresh(); this.poll = setInterval(() => this.refresh(), 4000); },
      stop() { clearInterval(this.poll); this.poll = null; },
      active() { return this.devices.filter((d) => d.is_active)[0] || (this.player && this.player.device) || null; },
      later(ms) { setTimeout(() => this.refresh(), ms || 700); },
    });
    return sp;
  }
  // ---- Spotify, room by room: a room plays on its own amp; Whole House sees them all ----
  spNorm(x) { return String(x || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  spRoomDev(r) {
    if (!r || r.whole || r.spotify === "none") return null;
    const n = (x) => this.spNorm(x), devs = this.spot().devices, c = r.spotify;
    if (c && typeof c === "object") return devs.filter((d) => d.id === c.id)[0] || devs.filter((d) => c.name && n(d.name) === n(c.name))[0] || null;
    // found by name: the room's speaker's name, else the room's name (amps another room picked in Setup are left out)
    const taken = this.rooms.filter((x) => x !== r && x.spotify && typeof x.spotify === "object").map((x) => x.spotify.id);
    const rn = n(r.name), mus = (r.music || []).map((e) => n(this.name(e))).filter((x) => x.length > 2);
    let best = null, bs = 0;
    devs.forEach((d) => {
      if (taken.indexOf(d.id) >= 0) return;
      const a = n(this.spName(d)), b = n(d.name);
      let sc = 0;
      mus.forEach((m) => { if (a === m || b === m) sc = Math.max(sc, 3); else if ((a.length > 2 && (a.indexOf(m) >= 0 || m.indexOf(a) >= 0)) || (b.length > 2 && (b.indexOf(m) >= 0 || m.indexOf(b) >= 0))) sc = Math.max(sc, 2); });
      if (rn.length > 2 && (a.indexOf(rn) >= 0 || b.indexOf(rn) >= 0)) sc = Math.max(sc, 1);
      if (sc > bs) { bs = sc; best = d; }
    });
    return best;
  }
  spDevs() { const ds = this.spot().devices; return this.someRooms ? ds.filter((d) => this.spDevRoom(d)) : ds; }
  spDevRoom(d) { return d ? this.rooms.filter((r) => !r.whole && this.spRoomDev(r) === d)[0] || null : null; }
  // the room's speaker in Home Assistant, for playing along with another room
  spRoomEnt(r, d) {
    const n = (x) => this.spNorm(x), es = (r.music || []).filter((e) => this.canGroup(e));
    const dn = d ? n(this.spName(d)) : "";
    return es.filter((e) => dn && (n(this.name(e)) === dn || n(this.name(e)).indexOf(dn) >= 0 || dn.indexOf(n(this.name(e))) >= 0))[0] || es[0] || null;
  }
  spRoomMode() { const r = this.room(); return !r.whole && r.spotify !== "none" && !this.spAll; }
  // where a pick plays: this room's amp in a room, else the speaker that's playing
  spPlayPath() {
    if (!this.spRoomMode()) return "/me/player/play";
    const d = this.spRoomDev(this.room());
    if (!d) { this._toast(this.room().name + "'s amp isn't awake for Spotify"); return null; }
    return "/me/player/play?device_id=" + encodeURIComponent(d.id);
  }
  spRoomHtml() {
    const sp = this.spot(), r = this.room(), pl = sp.player || {}, it = pl.item, act = sp.active(), mine = this.spRoomDev(r);
    const art = it && it.album && it.album.images && it.album.images[0] ? it.album.images[0].url : "";
    const who = it ? (it.artists || []).map((a) => a.name).join(", ") : "";
    let h = "";
    if (sp.err) h += this.nowCard({ title: "Spotify isn't connected", sub: sp.err, noCtrl: true, act: "sact" });
    else if (!mine) {
      h += this.nowCard({ title: sp.loaded ? r.name + "'s amp isn't awake" : "Finding " + r.name + "'s amp\u2026", sub: sp.loaded ? "Spotify can't see it yet" : "", noCtrl: true, act: "sact" });
      if (sp.loaded) h += '<div class="card" style="gap:8px"><div class="hint" style="text-align:left;padding:0 2px">Turn the ' + esc(r.name) + " amp on, or open Spotify on your phone once while you\u2019re near it. Then it shows up here by itself. If it has a different name, pick it in Setup, under this room.</div>" + '<div class="wrapc" style="justify-content:flex-start"><div class="chip" data-act="sagain">Check again</div><div class="chip" data-act="spall">All speakers</div></div></div>';
    } else {
      const here = act && act.id === mine.id, lead = this.spLead(), me = this.spRoomEnt(r, mine);
      const along = !here && pl.is_playing && lead && me && lead !== me && this.maMembers(lead).indexOf(me) >= 0;
      const vh = this.opt["SPD:" + mine.id + "#vol"], vol = vh && vh.until > Date.now() ? vh.v : mine.volume_percent != null ? mine.volume_percent : null;
      if (here || along) h += this.nowCard({ art, title: it ? it.name : "Pick something to play", sub: who, where: here ? "Playing in " + r.name : "Playing along with " + ((this.spDevRoom(act) || {}).name || this.spName(act)), playing: !!pl.is_playing, act: "sact", vol, volKey: "SPD:" + mine.id, volKind: "svol" });
      else {
        h += this.nowCard({ title: "Nothing playing in " + r.name, sub: "Pick something to play here", noCtrl: true, act: "sact", vol, volKey: "SPD:" + mine.id, volKind: "svol" });
        if (act && pl.is_playing && it) {
          const there = (this.spDevRoom(act) || {}).name || this.spName(act), canAlong = lead && me && lead !== me && this.plat(me) === this.plat(lead);
          h += '<div class="card" style="flex-direction:row;align-items:center;gap:12px;padding:12px 14px"><div class="art" style="width:46px;height:46px;border-radius:12px' + (art ? ";background-image:url(&quot;" + esc(art) + "&quot;)" : "") + '">' + (art ? "" : line("music")) + '</div><div style="flex:1;min-width:0"><b style="display:block;font-weight:500;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(it.name) + '</b><small style="color:var(--muted);font-size:12px">Playing in ' + esc(there) + "</small></div></div>";
          h += '<div class="two" style="margin-top:-4px"><div class="chip" data-act="spick" data-v="' + esc(mine.id) + '" style="flex:1;justify-content:center;background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent">Bring it here</div>' + (canAlong ? '<div class="chip" data-act="sjoin" data-e="' + esc(me) + '" style="flex:1;justify-content:center">Play along</div>' : "") + "</div>";
        }
      }
    }
    return h;
  }
  spHtml() {
    const sp = this.spot();
    sp.start();
    if (this.spRoomMode()) return this.spRoomHtml() + this.spLibHtml(sp, (sp.player || {}).item, true);
    const pl = sp.player || {}, it = pl.item, dev = sp.active();
    const vh = this.opt["SP#vol"];
    const vol = vh && vh.until > Date.now() ? vh.v : dev && dev.volume_percent != null ? dev.volume_percent : null;
    let h = this.nowCard({ art: it && it.album && it.album.images && it.album.images[0] ? it.album.images[0].url : "", title: it ? it.name : sp.err ? "Spotify isn't connected" : "Pick something to play", sub: it ? (it.artists || []).map((a) => a.name).join(", ") : sp.err || "", where: dev ? "on " + this.spName(dev) : "", playing: !!pl.is_playing, act: "sact", vol, volKey: "SP", volKind: "svol" });
    const tab = this.spTab || "playlists";
    if (tab !== "group" && tab !== "search") {
      const ren = !!this.spRen;
      const back = this.spAll && !this.room().whole && this.room().spotify !== "none";
      h += '<div class="lblr"><span class="lbl">Spotify speakers</span><span style="display:flex;gap:14px">' + (back ? '<span class="lnk" data-act="spall">' + line("chevl") + "Just " + esc(this.room().name) + "</span>" : "") + (!ren && this.spLead() ? '<span class="lnk" data-act="sall">' + line("rooms") + "All rooms</span>" : "") + (this.spDevs().length ? (ren ? '<span class="lnk" data-act="spren-done">Done</span>' : '<span class="lnk" data-act="spren">' + line("pencil") + "Rename</span>") : "") + "</span></div>";
      if (ren) {
        // some amps tell Spotify a code instead of their name: name them here (every phone);
        // Play here sends the music to it, so you can hear which one it is
        h += '<div class="hint" style="text-align:left;padding:0 2px 6px">Tap Play here to hear which speaker it is, then type its name. Empty goes back to Spotify\'s name.</div>';
        this.spDevs().forEach((d) => {
          const k = "spotify." + d.id, v = this.spDraft && k in this.spDraft ? this.spDraft[k] : (this.conf.names || {})[k] || "";
          h += '<div class="spr' + (d.is_active ? " on" : "") + '">' + line("speaker") + '<div class="nm"><input data-in="spname" data-k="' + esc(k) + '" value="' + esc(v) + '" placeholder="' + esc(d.name) + '" maxlength="40"><small>' + (d.is_active ? "Playing now" : esc(d.type || "Speaker")) + '</small></div><div class="chip" data-act="spick" data-v="' + esc(d.id) + '">Play here</div></div>';
        });
      } else {
        h += '<div class="spk">';
        if (!this.spDevs().length) h += '<div class="hint" style="text-align:left;padding:8px 2px">' + (sp.err ? "Spotify: " + esc(sp.err) : "No Spotify speakers awake: open Spotify on one first.") + "</div>";
        const lead = this.spLead(), mem = lead ? this.maMembers(lead) : [];
        this.spDevs().forEach((d) => {
          const rm = this.spDevRoom(d), along = !d.is_active && rm && mem.indexOf(this.spRoomEnt(rm, d)) >= 0;
          h += '<div class="sk' + (d.is_active || along ? " on" : "") + '" data-act="spick" data-v="' + esc(d.id) + '">' + line("speaker") + "<b>" + esc(rm ? rm.name : this.spName(d)) + "</b><small>" + (rm ? esc(this.spName(d)) + " \u00b7 " : "") + (d.is_active ? "Playing" : along ? "Playing along" : "Tap to play here") + "</small></div>";
        });
        h += "</div>";
      }
    }
    return h + this.spLibHtml(sp, it, false);
  }
  spLibHtml(sp, it, inRoom) {
    const tab = this.spTab || "playlists";
    let h = '<div class="chips" style="padding:0">';
    [["playlists", "Playlists"], ["liked", "Liked songs"], ["search", "Search"], ["group", inRoom ? "Add rooms" : "Group"]].forEach((x) => (h += '<div class="chip' + (x[0] === tab ? " on" : "") + '" data-act="stab2" data-v="' + x[0] + '">' + x[1] + "</div>"));
    h += '</div><div class="card lib">';
    if (tab === "group") h += this.spGroupHtml();
    else if (this.libOpen && this.libOpen.kind === "sp") h += this.tracksHtml("strack");
    else if (tab === "search") h += '<input class="inp" data-in="sq" placeholder="Search Spotify" value="' + esc(this.sq || "") + '" autocomplete="off"><div class="lres">' + this.spSearchHtml() + "</div>";
    else {
      const c = this.spLib || (this.spLib = {});
      const items = c[tab];
      if (!items) {
        if (!c["_" + tab]) {
          c["_" + tab] = true;
          (tab === "liked" ? sp.api("GET", "/me/tracks?limit=50").then((j) => ((j && j.items) || []).map((x) => x.track)) : sp.api("GET", "/me/playlists?limit=50").then((j) => (j && j.items) || []))
            .then((l) => (c[tab] = l.filter(Boolean))).catch((e) => (c[tab] = { err: e.message })).then(() => { c["_" + tab] = false; this._render(true); });
        }
        h += '<div class="empty" style="padding:20px">Loading…</div>';
      } else if (items.err) h += '<div class="empty" style="padding:20px">Spotify: ' + esc(items.err) + "</div>";
      else if (!items.length) h += '<div class="empty" style="padding:20px">' + (tab === "liked" ? "No liked songs yet." : "No playlists in this Spotify account.") + "</div>";
      else h += items.map((x, i) => this.libRow(this.spItem(x, it), "sitem", ' data-v="' + tab + ":" + i + '"')).join("");
    }
    return h + "</div>";
  }
  spItem(x, now) {
    const imgs = (x.album && x.album.images) || x.images || [];
    const img = imgs.length ? imgs[imgs.length - 1].url : "";
    const t = x.type;
    return { name: x.name, image: img, sub: t === "playlist" ? "Playlist" + (x.owner && x.owner.display_name ? " · " + x.owner.display_name : "") : t === "artist" ? "Artist" : (x.artists || []).map((a) => a.name).join(", "), round: t === "artist", chev: t === "playlist" || t === "artist", now: !!(now && now.uri === x.uri) };
  }
  spSearchHtml() {
    const r = this.sres;
    if (!this.sq) return '<div class="empty" style="padding:16px">Type an artist, song or playlist.</div>';
    if (!r) return '<div class="empty" style="padding:16px">Searching…</div>';
    if (r.err) return '<div class="empty" style="padding:16px">Spotify: ' + esc(r.err) + "</div>";
    let h = "";
    [["tracks", "Songs"], ["playlists", "Playlists"], ["artists", "Artists"]].forEach((g) => {
      const l = ((r[g[0]] && r[g[0]].items) || []).filter(Boolean);
      if (!l.length) return;
      h += '<div class="lbl" style="padding:8px 4px 2px">' + g[1] + "</div>" + l.map((x, i) => this.libRow(this.spItem(x), "sitem", ' data-v="s' + g[0] + ":" + i + '"')).join("");
    });
    return h || '<div class="empty" style="padding:16px">Nothing found.</div>';
  }
  spFind(key) {
    const [tab, i] = key.split(":");
    if (tab[0] === "s" && tab !== "sq") { const g = (this.sres || {})[tab.slice(1)]; return ((g && g.items) || []).filter(Boolean)[Number(i)]; }
    return ((this.spLib || {})[tab] || [])[Number(i)];
  }
  // Spotify plays on one speaker; speakers of the same make join it in sync (Home Assistant grouping)
  spLead() {
    const d = this.spot().active();
    if (!d) return null;
    const n = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const all = this.musicAll(), dn = n(this.spName(d));
    return all.filter((e) => n(this.name(e)) === dn)[0] || all.filter((e) => dn && (n(this.name(e)).indexOf(dn) >= 0 || dn.indexOf(n(this.name(e))) >= 0))[0] || null;
  }
  // a Spotify speaker's name: the one given on the dash, else Spotify's own
  spName(d) { return (this.conf && this.conf.names && this.conf.names["spotify." + d.id]) || d.name || "Speaker"; }
  musicAll() { const s = []; this.rooms.forEach((r) => r.music.forEach((e) => { if (s.indexOf(e) < 0) s.push(e); })); return s; }
  canGroup(e) { const s = this.st(e); return !!s && ((s.attributes.supported_features || 0) & 524288) !== 0; }
  plat(e) { const x = this._hass.entities && this._hass.entities[e]; return (x && x.platform) || ""; }
  spGroupHtml() {
    const d = this.spot().active();
    if (!d) return '<div class="empty" style="padding:16px">Pick a speaker first: Spotify plays there, the others join it.</div>';
    const lead = this.spLead();
    let h = '<div class="lbl" style="padding:2px 4px 6px">Playing on ' + esc(this.spName(d)) + "</div>";
    if (!lead || !this.canGroup(lead)) return h + '<div class="empty" style="padding:12px">' + (lead ? esc(this.name(lead)) + " can't group with other speakers." : "This speaker isn't one of the rooms' speakers in Setup, so it can't be grouped here.") + "</div>";
    const mem = this.maMembers(lead);
    this.musicAll().filter((e) => e !== lead).forEach((e) => {
      const g = mem.indexOf(e) >= 0, ok = this.canGroup(e) && this.plat(e) === this.plat(lead);
      h += '<div class="li"' + (ok ? ' data-act="sjoin" data-e="' + esc(e) + '"' : ' style="opacity:.5"') + '><div class="a">' + line("speaker") + "</div><div><b>" + esc(this.name(e)) + "</b><small>" + (ok ? (g ? "Playing along" : "Tap to play along") : "Can't group with " + esc(this.name(lead))) + "</small></div>" + (ok ? '<span class="chip' + (g ? " on" : "") + '" style="height:30px">' + (g ? "Joined" : "Add") + "</span>" : "") + "</div>";
    });
    return h;
  }

  // ===== Watch: sources (as on the panels), or the room's TVs =====
  // Tap a source: its remote opens at once and the devices come up behind it (as Control4
  // and Savant do). Whether the TV is really on comes from Home Assistant (tv.py).
  // the source a room is on, from the moment it's picked
  wOn(i) { const w = this.wst || {}; return (w.cur || w.active || {})[this.wkey(i)] || null; }
  // is the room's TV on? true, false, or null: nothing can say
  wTv(i) { const t = ((this.wst || {}).tv || {})[this.wkey(i)]; return t && typeof t.on === "boolean" ? t.on : null; }
  // its power button was just sent, and its sensor hasn't shown it yet
  wTvWait(i) { const t = ((this.wst || {}).tv || {})[this.wkey(i)]; return !!(t && t.wait && t.on); }
  // the source that was on when this room's TV was switched off by hand
  wLeft(i) { return ((this.wst || {}).left || {})[this.wkey(i)] || null; }
  // what this phone shows, kept in step with the room: another phone, a panel or the TV's
  // own remote can change it
  wSync() {
    const room = this.ri, r = this.room(), home = this.homeId();
    let wv = this.wv;
    if (!wv || wv.room !== room || wv.home !== home) wv = this.wv = { room, home };
    const at = wv.src ? this.wTarget(wv.src).room : room, on = r.whole && !wv.src ? null : this.wOn(at);
    const id = !on ? null : r.whole ? (r.sources.filter((s) => s._r === at && s._id === on)[0] || {}).id || null : on;
    if (wv.wait && id === wv.src) wv.wait = false; // Home Assistant has it
    if (!wv.view) { wv.view = id ? "remote" : "pick"; wv.src = id; }
    else if (wv.view === "remote" && !wv.wait && wv.src !== id) { wv.src = id; wv.help = wv.open = false; if (!id) wv.view = "pick"; }
    return wv;
  }
  // after TV off on this phone: is the TV really off? With nothing to ask, the person can say
  // it's still on; with a plug or smart TV it only shows when that says so
  stillOn(i) {
    const o = this.wOffd; if (!o || o.key !== this.wkey(i) || this.wOn(i)) return "";
    const age = Date.now() - o.t, tv = this.wTv(i);
    if ((tv === false && (!this.wTvBusy(i) || age < 8000)) || (tv === true ? age > 600000 || this.wTvBusy(i) : age > 120000)) return "";
    return '<div class="wbar"><div class="t"><div><b>' + (tv ? "The TV is still on" : "Is the TV off?") + "</b><small>" + esc(o.name) + ' is off</small></div></div><div class="chip" data-act="wstill">' + line("power") + (tv ? "Switch it off" : "Still on") + "</div></div>";
  }
  wTvBusy(i) { const t = ((this.wst || {}).tv || {})[this.wkey(i)]; return !!(t && t.wait); }
  wDot(cls, text) { return '<span class="wst ' + cls + '">' + text + "</span>"; }
  // home screen: what's on in this room, with its volume and off, one tap from the remote
  watchBar() {
    const r = this.room();
    if (r.whole || !r.sources.length) return "";
    if (!this.wOn(this.ri)) return this.stillOn(this.ri);
    const wv = this.wSync();
    if (wv.view !== "remote") { wv.view = null; this.wSync(); }
    const s = this.srcOf(this.wv.src); if (!s) return "";
    const run = this.myRun(), go = run && !run.done, tv = this.wTv(this.ri);
    const st = go ? this.wDot("go", esc((run.steps[run.i] || ["Getting ready"])[0])) : tv === false ? this.wDot("off", "TV is off") : this.wDot("on", tv ? "TV is on" : "Watching");
    const vol = this.volOf(s) ? '<div class="ib" data-hold="vol" data-v="-1" aria-label="Volume down">' + line("minus") + '</div><div class="ib" data-hold="vol" data-v="1" aria-label="Volume up">' + line("plus") + "</div>" : "";
    return '<div class="wbar"><div class="t" data-act="go" data-k="watch"><div class="lg">' + this.logo(s) + "</div><div><b>" + esc(s.name) + "</b><small>" + st + "</small></div></div>" + vol + '<div class="ib pw" data-act="woff" data-v="' + this.ri + '" aria-label="TV off">' + line("power") + "</div></div>";
  }
  pWatch() {
    const r = this.room();
    if (!r.sources.length) return this.pMedia();
    const wv = this.wSync(), room = this.ri;
    if (wv.view === "remote" && this.srcOf(wv.src)) return this.watchRemote(this.srcOf(wv.src));
    wv.view = "pick";
    let h = '<div class="ask">What would you like to watch?</div>';
    const last = this.wLeft(room) || (this.wLast || {})[room];
    const inUse = this.wInUse(room);
    const tile = (s) => {
      const on = this.wOn(r.whole ? s._r : room) === (r.whole ? s._id : s.id), other = !r.whole && !on && inUse(s);
      return '<div class="src' + (on ? " on" : s.id === last ? " last" : "") + (s.hideName ? " bare" : "") + '" data-act="wgo" data-v="' + esc(s.id) + '"><div class="lg">' + this.logo(s) + "</div>" + (s.hideName ? "" : "<span>" + esc(s.name) + "</span>") + (other ? '<em class="inuse">On in ' + esc(other) + "</em>" : "") + "</div>";
    };
    if (r.whole) {
      // Whole House: the sources under their rooms, with what's on there and its off button
      let rn = null;
      r.sources.forEach((s) => {
        if (s._r !== rn) {
          const a = r.sources.filter((x) => x._r === s._r && x._id === this.wOn(s._r))[0], tv = this.wTv(s._r);
          const st = a ? this.wDot(tv === false ? "off" : "on", esc(a.name)) : tv === null ? "" : this.wDot(tv ? "on" : "", tv ? "TV is on" : "TV is off");
          h += (rn === null ? "" : "</div></div>") + '<div class="wrm"><div class="wrh"><b>' + esc(s._rn) + '</b><div class="r">' + st + (a ? '<div class="ib pw" data-act="woff" data-v="' + s._r + '" aria-label="' + esc(s._rn) + ' TV off">' + line("power") + "</div>" : "") + '</div></div><div class="srcs">'; rn = s._r;
        }
        h += tile(s);
      });
      return '<div class="scroll">' + h + "</div></div></div>";
    }
    const tv = this.wTv(room);
    if (this.wLeft(room)) h += '<div class="wtv">' + this.wDot("", "The TV was switched off by hand") + '<div class="chip" data-act="woff" data-v="' + room + '">' + line("power") + "Switch off the rest</div></div>";
    else if (tv !== null) h += '<div class="wtv">' + this.wDot(tv ? "on" : "", tv ? "TV is on" : "TV is off") + "</div>";
    h += this.stillOn(room).replace('class="wbar"', 'class="wbar" style="margin:0 0 10px"') + '<div class="srcs">';
    r.sources.forEach((s) => (h += tile(s)));
    return '<div class="scroll">' + h + "</div></div>";
  }
  srcOf(id) { return this.room().sources.filter((s) => s.id === id)[0] || null; }
  // every device a source uses (its steps, player, volume, remote)
  wDevs(s) {
    const out = [];
    const add = (e) => { if (typeof e === "string" && e.indexOf(".") > 0 && out.indexOf(e) < 0) out.push(e); };
    (Array.isArray(s && s.steps) ? s.steps : []).forEach((st) => { if (st) { add(st.e); add(st.via); } });
    if (s) { add(s.player); add(s.volume); add(s.remote && s.remote.e); }
    return out;
  }
  // (source) -> the name of another room whose source is on now and shares a device with it
  // (one DSTV decoder, one amp), or "": a hint only, this room is never taken over
  wInUse(room) {
    const busy = [];
    (this.rooms || []).forEach((x, i) => {
      if (i === room || x.whole) return;
      const sid = this.wTv(i) !== false && this.wOn(i), s = sid && (x.sources || []).filter((y) => y.id === sid)[0];
      if (s) busy.push([x.name, this.wDevs(s)]);
    });
    return (s) => { const d = this.wDevs(s), b = busy.filter((x) => x[1].some((e) => d.indexOf(e) >= 0))[0]; return b ? b[0] : ""; };
  }
  // this room's own start-up run (each room has its own; older Home Assistant sends one for the house)
  wRun(room) { const w = this.wst || {}; return w.runs ? w.runs[this.wkey(room)] || null : w.run || null; }
  // the room a source runs in (Whole House runs each source in its own room)
  wTarget(id) { const s = id && this.srcOf(id); return s && s._r != null ? { room: s._r, src: s._id } : { room: this.ri, src: id }; }
  logo(s) {
    const src = s && s.logo && s.logo.src;
    if (src && src.indexOf("lib:") === 0 && libSrc(src.slice(4))) return '<img alt="" src="' + esc(libSrc(src.slice(4))) + '">';
    if (src && src.indexOf("media:") === 0) { const m = this.media.icons.filter((x) => x.id === src.slice(6))[0]; if (m) return '<img alt="" src="' + esc(m.url) + '">'; }
    if (src && src.indexOf("lib:") !== 0 && src.indexOf("media:") !== 0) return '<img alt="" src="' + esc(src) + '">';
    return line("watch");
  }
  // a learned button's [device, command]: "TV/Power" -> ["TV", "Power"]
  irName(st) {
    const v = typeof st.v === "string" && st.v.indexOf("b64:") !== 0 ? st.v : "", l = st.label || "";
    if (l.indexOf(" \u00b7 ") > 0) return [l.split(" \u00b7 ")[0], l.split(" \u00b7 ").slice(1).join(" ")];
    if (v.indexOf("arir:") === 0) return ["", v.split("|").pop()];
    return v.indexOf("/") > 0 ? [v.split("/")[0], v.split("/").slice(1).join("/")] : ["", l || v];
  }
  stepText(st) {
    const n = st.e ? this.name(st.e) : "", v = st.v ? String(st.v) : "", btn = /^(input_)?button\./.test(st.e || "");
    if (domain(st.e || "") === "remote" && v && ["on", "input", "source", "app", "cmd"].indexOf(st.t) >= 0) {
      // through an IR remote: say what it does, not which blaster sends it
      const [d, c] = this.irName(st);
      if (st.t === "on") return [d ? "Turning on " + d : "Sending " + c, ""];
      if (st.t === "cmd") return ["Sending " + (d ? d + " " : "") + c, ""];
      return [(st.t === "app" ? "Opening " : "Switching to ") + c, d];
    }
    if (st.t === "on") return [(btn ? "Pressing " : "Turning on ") + n, ""];
    if (st.t === "press") return ["Pressing " + n, ""];
    if (st.t === "input") return ["Switching to " + (st.label || v || n), v ? n : ""];
    if (st.t === "source") return ["Source " + (v || n), v ? n : ""];
    if (st.t === "app") return ["Opening " + (st.label || v || n), v ? n : ""];
    if (st.t === "scene") return ["Running " + n, ""];
    if (st.t === "wait") return ["Waiting " + (st.s || 0) + " s", ""];
    if (st.t === "cmd") return ["Sending " + (st.label || v || "?"), n];
    if (st.t === "vol") { const m = st.m || "set", k = st.n; return [m === "set" ? "Volume to " + (k == null ? 30 : k) + "%" : m === "up" || m === "down" ? "Volume " + m + " " + (k == null ? 1 : k) : m === "mute" ? "Muting" : "Unmuting", n]; }
    return [st.label || v || "Action", n];
  }
  myRun() {
    const wv = this.wv, tg = this.wTarget(wv.src), run = this.wRun(tg.room);
    return run && run.id !== wv.prevRun && run.room === tg.room && (run.home || "h1") === this.homeId() && wv.src && run.src === tg.src ? run : null;
  }
  // the volume shown on the remote: {e, ir, name}, or null when the source has none
  volOf(s) {
    const ir = this.volBy(s) === "ir", e = ir ? this.volRem(s).e : s.volume || s.player;
    if (!e) return null;
    const st = ir ? null : this.st(e), v = st && st.attributes.volume_level;
    return { e, ir, name: (ir && this.volRem(s).name) || this.name(e), pct: typeof v === "number" ? Math.round(v * 100) : null, mute: !!(st && st.attributes.is_volume_muted) };
  }
  // why a step wasn't needed
  whyText(w) { return { tv: "TV is on", chk: "already on", box: "already on", sent: "already on", when: "not needed now" }[w] || "already"; }
  // the devices coming up: one bar per step; tap for the list
  watchSteps(s, run) {
    const wv = this.wv, tg0 = this.wTarget(s.id), slow = wv.wait && Date.now() - wv.t0 > 8500;
    if (slow) return '<div class="card wwarn"><div><b>Home Assistant didn\u2019t answer</b></div><div class="two"><div class="chip on" data-act="wretry">Try again</div></div></div>';
    if (!wv.wait && !run) return "";
    if (run && !run.done) wv.prog = run.id;
    if (run && run.done && !run.fails) {
      if (wv.prog !== run.id) return ""; // finished before this page was opened
      if (!wv.doneT) wv.doneT = setTimeout(() => { wv.doneT = wv.prog = null; this._render(true); }, 1400);
    }
    const steps = run ? run.steps : this.startSteps(s, this.rooms[tg0.room]).map((x) => this.stepText(x)), state = run ? run.state : steps.map((x, i) => (i ? "wait" : "go")), why = (run && run.why) || [];
    if (!steps.length) return "";
    const bad = steps.filter((x, i) => state[i] === "fail"), cur = run ? run.i : 0;
    const text = run && run.done ? (bad.length ? (bad.length === 1 ? bad[0][0] + ": " + (why[state.indexOf("fail")] === "still off" ? "the TV didn\u2019t react" : "no answer") : bad.length + " steps didn\u2019t answer") : "Ready") : why[cur] === "check" ? "Checking the TV" : steps[cur][0];
    let h = '<div class="wseg" data-act="wopen"><div>' + steps.map((x, i) => '<i class="' + (state[i] || "wait") + '"></i>').join("") + "</div><div><span>" + esc(text) + "</span><em>" + (run && run.done ? (wv.open ? "Hide" : "Show steps") : cur + 1 + " of " + steps.length) + "</em></div></div>";
    if (wv.open) h += '<div class="wsteps">' + steps.map((x, i) => { const st = state[i] || "wait"; return '<div class="st ' + st + '"><i>' + (st === "done" || st === "skip" ? "\u2713" : st === "fail" ? "!" : "") + "</i><span>" + esc(x[0]) + "</span><small>" + esc(st === "skip" ? this.whyText(why[i]) : st === "fail" ? why[i] || "no answer" : x[1] || "") + "</small></div>"; }).join("") + "</div>";
    if (run && run.done && bad.length && this.wTv(tg0.room) !== false) h += '<div class="two"><div class="chip" data-act="wretry">Try again</div></div>';
    return h;
  }
  watchRemote(s) {
    const wv = this.wv, tg = this.wTarget(s.id), run = this.myRun(), going = wv.wait || (run && !run.done), tv = this.wTv(tg.room);
    const hasRemote = !!(s.remote && s.remote.e), hasPlayer = !!s.player, vol = this.volOf(s), room = s._rn || this.room().name;
    let st = going ? this.wDot("go", "Getting ready") : tv === false ? this.wDot("off", "TV is off") : this.wDot("on", (tv ? "TV is on" : "Watching") + " \u00b7 " + esc(room));
    if (!going && this.wTvWait(tg.room)) st = this.wDot("go", "TV is switching on");
    const steps = this.watchSteps(s, run), warn = steps.indexOf('<div class="card') === 0;
    let h = '<div class="card wnow"><div class="nowc"><div class="lg">' + this.logo(s) + "</div><div><b>" + esc(s.name) + "</b><small>" + st + '</small></div><div class="ib pw" data-act="woff" aria-label="TV off">' + line("power") + "</div></div>" + (warn ? "" : steps) + "</div>" + (warn ? steps : "");
    if (tv === false && !going) h += '<div class="card wwarn"><div><b>The TV is off</b><small>It didn\u2019t switch on, or someone switched it off.</small></div><div class="two"><div class="chip on" data-act="wfix" data-v="power">Switch it on</div><div class="chip" data-act="woff" data-k="isoff">Leave it off</div></div></div>';
    // the room's other sources, one tap away
    const mine = this.room().whole ? this.room().sources.filter((x) => x._r === tg.room) : this.room().sources;
    if (mine.length > 1) h += '<div class="wsrc">' + mine.map((x) => '<div data-act="wgo" data-v="' + esc(x.id) + '" class="' + (x.id === s.id ? "on" : "") + (x.hideName ? " bare" : "") + '" aria-label="' + esc(x.name) + '"><div class="lg">' + this.logo(x) + "</div>" + (x.hideName ? "" : "<span>" + esc(x.name) + "</span>") + "</div>").join("") + "</div>";
    if (hasRemote || hasPlayer) {
      h += '<div class="card">';
      const nums = hasRemote ? this.padKeys(s) : [], has = nums.some((k) => k.charAt(0) === "n"), pad = has && this.npad === s.id;
      if (has) h += '<div class="wpad"><div class="wpt" data-act="wpad" data-v="' + esc(s.id) + '" role="button" aria-label="' + (pad ? "Back to the arrows" : "Number keypad") + '">' + (pad ? ARROWS : "123") + "</div>";
      if (pad) {
        const nk = (k, x, al) => '<div class="' + (nums.indexOf(k) < 0 ? "no" : "") + '" data-act="wnum" data-v="' + k + '"' + (al ? ' role="button" aria-label="' + al + '"' : "") + ">" + (x || k.charAt(1)) + "</div>";
        h += '<div class="wpn" aria-live="polite">' + esc(this.nk || "") + "</div>" + (nums.indexOf("chup") < 0 && nums.indexOf("chdn") < 0 ? "" : '<div class="wch">' + nk("chup", line("up"), "Channel up") + "<span>CH</span>" + nk("chdn", line("down"), "Channel down") + "</div>") +
          '<div class="npad">' + NUM_KEYS.slice(0, 9).map((k) => nk(k[0])).join("") + '<div class="z"></div>' + nk("n0") + '<div class="k" data-act="wnum" data-v="ok">OK</div></div>';
      } else if (hasRemote) h += '<div class="dpad"><div class="dk u" data-hold="key" data-v="up">' + line("up") + '</div><div class="dk l" data-hold="key" data-v="left">' + line("chevl") + '</div><div class="dk r" data-hold="key" data-v="right">' + line("chevr") + '</div><div class="dk d" data-hold="key" data-v="down">' + line("down") + '</div><div class="okk" data-act="wkey" data-v="ok">OK</div></div>';
      if (has) h += "</div>";
      // info, exit, record, play, pause: the ones this source has. Play alone is the round button below
      const more = pad ? MORE_KEYS.filter((k) => nums.indexOf(k[0]) >= 0 && (k[0] !== "pplay" || nums.indexOf("ppause") >= 0)) : [], apart = more.some((k) => k[0] === "pplay");
      if (more.length) h += '<div class="wmore">' + more.map((k) => '<div data-act="wnum" data-v="' + k[0] + '" role="button" aria-label="' + k[1] + '">' + ({ rec: "<i></i>Rec", pplay: PLAY, ppause: PAUSE }[k[0]] || k[1]) + "</div>").join("") + "</div>";
      const keys = hasRemote ? [["back", line("chevl")], ["home", line("home")], ["menu", MENU], ["rew", line("prev")], ["play", PLAY], ["ff", line("next")]] : [["rew", line("prev")], ["play", PLAY], ["ff", line("next")]];
      h += '<div class="wkeys">' + keys.filter((k) => !(apart && k[0] === "play")).map((k) => '<div class="ib' + (k[0] === "play" ? " big" : "") + '" data-act="wkey" data-v="' + k[0] + '">' + k[1] + "</div>").join("") + "</div></div>";
    }
    if (vol) h += '<div class="card"><div class="wvol"><div class="ib" data-hold="vol" data-v="-1">' + line("minus") + '</div><div class="n">' + (vol.pct === null ? "Volume" : vol.mute ? "Muted" : vol.pct + "%") + "<b>" + esc(vol.name) + "</b>" + (vol.pct === null ? "" : '<i><u style="width:' + vol.pct + '%"></u></i>') + '</div><div class="ib" data-hold="vol" data-v="1">' + line("plus") + '</div><div class="ib' + (vol.mute ? " on" : "") + '" data-act="wmute">' + line("mute") + "</div></div></div>";
    const fx = (act, v, b, sm) => '<div class="wfix" data-act="' + act + '" data-' + (act === "woff" ? "k" : "v") + '="' + v + '"><div><b>' + b + "</b><small>" + sm + "</small></div>" + line("chev") + "</div>";
    if (!going && (s.steps || []).length) h += wv.help || (((this.wst || {}).tv || {})[this.wkey(tg.room)] || {}).new
      ? '<div class="card" style="gap:0">' + (fx("wfix", "power", "The TV didn\u2019t switch on", "Sends its power button again, then the input")) + fx("wfix", "input", "It\u2019s on the wrong input", "Sends the input again") + (tv === true ? "" : fx("woff", "isoff", "The TV is already off", "Switches off the rest, and leaves the TV alone")) + "</div>"
      : '<div class="whelp" data-act="whelp">No picture?</div>';
    if (this.room().whole) h += '<div class="whelp" data-act="wchange">All rooms</div>';
    return '<div class="scroll">' + h + "</div>";
  }
  // the number and channel buttons this source's remote can send, from Home Assistant (no
  // numbers: no keypad). Asked again after a minute, and when the setup changes
  padKeys(s) {
    if (s.keypad === false) return [];
    const c = this._nums || (this._nums = {}), tg = this.wTarget(s.id), id = this.wkey(tg.room) + "|" + tg.src, x = c[id] || (c[id] = { t: 0, k: [] });
    if (Date.now() - x.t > 60000) {
      x.t = Date.now();
      this._hass.callWS({ type: "ar_4c_dash/watch_keys", room: tg.room, src: tg.src, home: this.homeId() }).then((r) => {
        const was = x.k.join(); x.k = list(r);
        if (x.k.join() !== was) this._render(true);
      }).catch(() => {});
    }
    return x.k;
  }
  // a keypad button: the number shows for a moment. Each is sent after the one before it, a
  // moment apart, so 1 0 1 arrives in that order and 1 1 isn't taken for one long press
  numKey(k) {
    const show = (x) => { this.nk = x; const n = this.shadowRoot.querySelector(".wpn"); if (n) n.textContent = x; };
    if (/^n\d$/.test(k)) { show(((this.nk || "") + k.charAt(1)).slice(-4)); clearTimeout(this._nkT); this._nkT = setTimeout(() => show(""), 2500); }
    const was = this.wv && this.wv.src;
    this._nq = (this._nq || Promise.resolve()).then(() => (this.wv && this.wv.src === was ? this.watchCmd("key", k) : null)).then(() => new Promise((res) => setTimeout(res, 200)));
  }
  watchCmd(kind, v) {
    const tg = this.wTarget(this.wv && this.wv.src), room = tg.room, src = tg.src || undefined; // src: after a restart Home Assistant no longer knows what's on
    if (kind === "key") return this._hass.callWS({ type: "ar_4c_dash/watch", action: "key", room, src, k: v, home: this.homeId() }).catch((er) => {
      // say why a button wasn't sent (no code chosen, not learned, offline)
      this._toast((er && er.message) || "That didn't work");
    });
    else if (kind === "vol") this._hass.callWS({ type: "ar_4c_dash/watch", action: "vol", room, src, d: Number(v), home: this.homeId() }).catch((er) => this._toast((er && er.message) || "That didn't work"));
  }
  pSecurity() {
    let h = "";
    this.house.security.forEach((e) => {
      const s = this.st(e); if (!s) return;
      const armed = s.state.indexOf("armed") === 0, trig = s.state === "triggered";
      const needCode = !!s.attributes.code_format;
      h += '<div class="card"><div class="alarm' + (trig ? " trig" : armed ? " armed" : "") + '">' + line("security") + "<b>" + esc(ALARM[s.state] || s.state) + "</b><small>" + esc(this.name(e)) + "</small></div>";
      if (this.code && this.code.e === e) {
        let dots = ""; for (let i = 0; i < Math.max(4, this.code.v.length); i++) dots += "<i" + (i < this.code.v.length ? ' class="f"' : "") + "></i>";
        let keys = ""; ["1", "2", "3", "4", "5", "6", "7", "8", "9", "x", "0", "ok"].forEach((k) => (keys += '<div data-act="key" data-v="' + k + '">' + (k === "x" ? line("back") : k === "ok" ? line("chevr") : k) + "</div>"));
        h += '<div class="lbl" style="text-align:center">Enter code to ' + esc(this.code.label) + '</div><div class="code">' + dots + '</div><div class="keys">' + keys + "</div>";
      } else {
        h += '<div class="wrapc">' + (armed || trig ? '<div class="chip" data-act="arm" data-v="alarm_disarm" data-e="' + esc(e) + '" data-c="' + (needCode ? 1 : 0) + '">Disarm</div>' : '<div class="chip" data-act="arm" data-v="alarm_arm_home" data-e="' + esc(e) + '" data-c="' + (needCode ? 1 : 0) + '">Arm home</div><div class="chip" data-act="arm" data-v="alarm_arm_away" data-e="' + esc(e) + '" data-c="' + (needCode ? 1 : 0) + '">Arm away</div>') + "</div>";
      }
      h += "</div>";
    });
    return '<div class="scroll">' + (h || '<div class="empty">No alarm set up.</div>') + "</div>";
  }
  // ---- cameras: Home Assistant cameras ("camera.x") and RTSP addresses ("rtsp:0") ------------
  isRtsp(e) { return e.indexOf("rtsp:") === 0; }
  camName(e) {
    if (!this.isRtsp(e)) return this.name(e);
    const c = ((this.conf && this.conf.rtsp) || [])[Number(e.slice(5))];
    return (c && c.name) || "Camera";
  }
  camSrc(e, w) {
    if (this.isRtsp(e)) return (this._rsnap && this._rsnap[e]) || "";
    const s = this.st(e);
    const t = s && s.attributes.access_token;
    const at = (this._camAt || (this._camAt = {}))[e] || (this._camAt[e] = Date.now());
    // w: a tile's width in pixels; Home Assistant sends a smaller picture (much quicker on the phone)
    return "/api/camera_proxy/" + e + "?token=" + encodeURIComponent(t || "") + (w ? "&width=" + w : "") + "&t=" + at;
  }
  camMjpeg(e) { const s = this.st(e), t = s && s.attributes.access_token; return "/api/camera_proxy_stream/" + e + "?token=" + encodeURIComponent(t || "") + "&t=" + Date.now(); }
  camW() { const im = this.shadowRoot.querySelector(".cam img"); const w = Math.round(((im && im.clientWidth) || 400) * Math.min(2, window.devicePixelRatio || 1)); return Math.max(320, Math.min(960, Math.round(w / 80) * 80)); }
  // a still of an RTSP camera, made by Home Assistant (the address never reaches the phone)
  _snap(e) {
    const h = this._hass;
    const path = "/api/ar_4c_dash/snap/" + e.slice(5) + "?home=" + encodeURIComponent(this.homeId());
    const get = h.fetchWithAuth ? h.fetchWithAuth(path) : fetch(path, { headers: { Authorization: "Bearer " + ((h.auth && h.auth.data && h.auth.data.access_token) || "") } });
    return get.then((r) => (r.ok ? r.blob() : null)).then((b) => {
      if (!b) return;
      const m = this._rsnap || (this._rsnap = {});
      if (m[e]) URL.revokeObjectURL(m[e]);
      m[e] = URL.createObjectURL(b);
      this.shadowRoot.querySelectorAll('img[data-cam="' + e + '"]').forEach((im) => (im.src = m[e]));
    }).catch(() => {});
  }
  // ---- cameras: quick pictures for every camera; tap one for live video full screen, swipe for the next ----
  // The page's HTML doesn't change with the cameras' states, so it is never redrawn
  // under the videos; pictures and streams are put in after drawing.
  pCameras() {
    let h = "";
    this.house.cameras.forEach((e) => {
      h += '<div class="cam" data-act="cam" data-e="' + esc(e) + '"><img alt="" data-cam="' + esc(e) + '"><span>' + esc(this.camName(e)) + "</span></div>";
    });
    return '<div class="scroll">' + (h ? '<div class="cams">' + h + "</div>" : '<div class="empty">No cameras set up.</div>') + "</div>";
  }
  camView() {
    const e = this.viewCam, all = this.house.cameras, i = all.indexOf(e);
    let dots = "";
    if (all.length > 1) all.forEach((x, j) => (dots += "<i" + (j === i ? ' class="on"' : "") + "></i>"));
    return '<div class="view" data-cview><img class="still" alt="" data-cam="' + esc(e) + '"><video playsinline muted autoplay data-vv="' + esc(e) + '"></video><div class="rtchost"></div><div class="vmsg">Connecting\u2026</div>' +
      '<div class="top"><div class="ib" data-act="camx">' + line("x") + '</div><div class="room">' + esc(this.camName(e)) + '</div><div class="sp"></div>' + (all.length > 1 ? '<small class="vcount">' + (i + 1) + " / " + all.length + "</small>" : "") + "</div>" +
      (all.length > 1 ? '<div class="vnav l" data-act="camnext" data-v="-1">' + line("chevl") + '</div><div class="vnav r" data-act="camnext" data-v="1">' + line("chevr") + '</div><div class="vdots">' + dots + "</div>" : "") + "</div>";
  }
  camGo(step) {
    const all = this.house.cameras; if (all.length < 2) return;
    const i = all.indexOf(this.viewCam);
    this._stopView();
    this.viewCam = all[(i + step + all.length) % all.length];
    this._camDir = step;
    this._render(true);
  }
  // live video by WebRTC (Home Assistant's go2rtc, as on its own camera cards): resolves true once it plays
  _rtc(e, v, st) {
    const h = this._hass, caps = this._camCaps || (this._camCaps = {});
    const capP = caps[e] ? Promise.resolve(caps[e]) : h.callWS({ type: "camera/capabilities", entity_id: e }).then((r) => (caps[e] = (r && r.frontend_stream_types) || [])).catch(() => (caps[e] = []));
    return capP.then((types) => {
      if (st.dead || types.indexOf("web_rtc") < 0 || !window.RTCPeerConnection) return false;
      return h.callWS({ type: "camera/webrtc/get_client_config", entity_id: e }).catch(() => ({})).then((cfg) => new Promise((res) => {
        if (st.dead) return res(false);
        let pc;
        try { pc = new RTCPeerConnection((cfg && cfg.configuration) || {}); } catch (x) { return res(false); }
        let sid = null, unsub = null, done = false, pend = [];
        const close = () => {
          try { pc.close(); } catch (x) { /* closed */ }
          if (unsub) unsub.then((u) => u && u()).catch(() => {}); unsub = null;
          if (v.srcObject) { try { v.srcObject = null; } catch (x) { /* gone */ } } // or HLS can't use the video
        };
        const end = (ok) => { if (done) return; done = true; clearTimeout(tm); if (!ok) close(); res(ok); };
        st.rtc = { close };
        // WebRTC counts only once a picture shows (a track alone isn't video yet); else HLS in time
        const tm = setTimeout(() => end(false), 7000);
        const frame = () => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => end(true)); const t0 = v.currentTime; const iv = setInterval(() => { if (done) return clearInterval(iv); if (v.videoWidth > 0 && v.currentTime > t0) { clearInterval(iv); end(true); } }, 250); };
        v.addEventListener("playing", frame, { once: true });
        if (cfg && cfg.dataChannel) { try { pc.createDataChannel(cfg.dataChannel); } catch (x) { /* not needed */ } }
        pc.addTransceiver("video", { direction: "recvonly" });
        pc.addTransceiver("audio", { direction: "recvonly" });
        const ms = new MediaStream();
        pc.ontrack = (ev) => { ms.addTrack(ev.track); if (v.srcObject !== ms) { v.srcObject = ms; v.play().catch(() => {}); } };
        pc.onconnectionstatechange = () => { if (pc.connectionState === "failed" && !done) end(false); };
        const send = (c) => h.callWS({ type: "camera/webrtc/candidate", entity_id: e, session_id: sid, candidate: { candidate: c.candidate, sdpMid: c.sdpMid, sdpMLineIndex: c.sdpMLineIndex } }).catch(() => {});
        pc.onicecandidate = (ev) => { if (!ev.candidate || !ev.candidate.candidate) return; if (sid) send(ev.candidate); else pend.push(ev.candidate); };
        pc.createOffer().then((o) => pc.setLocalDescription(o).then(() => o)).then((o) => {
          if (st.dead) return end(false);
          unsub = h.connection.subscribeMessage((m) => {
            if (m.type === "session") { sid = m.session_id; pend.forEach(send); pend = []; }
            else if (m.type === "answer") pc.setRemoteDescription({ type: "answer", sdp: m.answer }).catch(() => end(false));
            else if (m.type === "candidate") { const c = m.candidate; pc.addIceCandidate(typeof c === "string" ? { candidate: c, sdpMid: "0" } : c).catch(() => {}); }
            else if (m.type === "error") end(false);
          }, { type: "camera/webrtc/offer", entity_id: e, offer: o.sdp });
          unsub.catch(() => end(false));
        }).catch(() => end(false));
      }));
    }).catch(() => false);
  }
  // live video of an RTSP camera through go2rtc (as the WebRTC card does): WebRTC first (under a
  // second behind), else MSE over the same WebSocket (about a second behind, works through Nabu Casa).
  // Home Assistant passes the WebSocket on, so the camera's address never reaches the phone.
  // Resolves true once a picture shows, false when go2rtc isn't there or can't play it (then HLS).
  _go2(e, v, st) {
    const h = this._hass, how = this._goHow || (this._goHow = {});
    const CODECS = ["avc1.640029", "avc1.64002A", "avc1.640033", "hvc1.1.6.L153.B0", "mp4a.40.2", "mp4a.40.5", "flac", "opus"];
    const MS = window.ManagedMediaSource || window.MediaSource;
    const signed = () => h.callWS({ type: "ar_4c_dash/live", index: Number(e.slice(5)), home: this.homeId() }).then((r) =>
      (st.mjpegPath = r.mjpeg, h.callWS({ type: "auth/sign_path", path: r.path, expires: 60 }).then((s) => {
        const sig = ((s && s.path) || "").match(/[?&](authSig=[^&]*)/);
        const p = r.path + (sig ? "&" + sig[1] : "");
        return (h.hassUrl ? h.hassUrl(p) : location.origin + p).replace(/^http/, "ws");
      })));
    let resolved = false, drops = 0, wasLive = false;
    return new Promise((res) => {
      const settle = (ok) => { if (resolved) return; resolved = true; res(ok); };
      // a fresh signed address each time (they last a minute)
      const retry = () => {
        if (st.dead) return;
        if (++drops > 6) return st.lostLive && st.lostLive();
        setTimeout(() => { if (!st.dead) signed().then(open).catch(retry); }, Math.min(8000, 800 * drops));
      };
      const open = (wsUrl) => {
        if (st.dead) return settle(false);
        let ws, pc = null, ms = null, sb = null, onType = null, q = [], qb = 0, onData = null, mode = "", tm = null, iv = null, done = false, playing = false;
        const say = (t) => { if (st.status) st.status(t); };
        const send = (m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
        const closePc = () => { if (pc) { try { pc.close(); } catch (x) { /* closed */ } pc = null; } };
        const clearVideo = () => { try { v.srcObject = null; v.removeAttribute("src"); v.load(); } catch (x) { /* gone */ } };
        const cleanup = () => { done = true; clearTimeout(tm); clearInterval(iv); clearInterval(st.wd); closePc(); onData = null; if (ws) { ws.onclose = null; try { ws.close(); } catch (x) { /* closed */ } } ms = sb = null; q = []; };
        st.go = { close: () => { cleanup(); clearVideo(); } };
        // after it played: a dropped connection reconnects by itself (a few times)
        const lost = () => {
          if (done) return; cleanup();
          if (st.dead || !wasLive) return;
          retry();
        };
        const giveUp = () => { if (playing || wasLive) return lost(); cleanup(); clearVideo(); settle(false); };
        const arm = (ms_, f) => { clearTimeout(tm); tm = setTimeout(f, ms_); };
        const frame = (m) => {
          clearInterval(iv);
          const t0 = v.currentTime;
          iv = setInterval(() => {
            if (done || mode !== m) return clearInterval(iv);
            if (v.videoWidth > 0 && v.readyState >= 2 && v.currentTime > t0) {
              clearInterval(iv); clearTimeout(tm); playing = wasLive = true; drops = 0; how[e] = m;
              if (window.console) console.info("4C Dash: " + this.camName(e) + " live by " + (m === "webrtc" ? "WebRTC" : "MSE") + " (go2rtc)");
              settle(true);
              say((m === "webrtc" ? "Live (WebRTC)" : "Live (MSE)"));
              // a picture that stops moving for 5 s: reconnect (it may be frozen, as Apple's engine can do)
              let last = v.currentTime, still = 0;
              clearInterval(st.wd);
              st.wd = setInterval(() => {
                if (done || st.dead) return clearInterval(st.wd);
                if (v.currentTime > last + 0.01) { last = v.currentTime; still = 0; return; }
                if (document.hidden) return;
                if (++still >= 5) { clearInterval(st.wd); if (window.console) console.warn("4C Dash: video froze, reconnecting"); if (m === "mse" && v.paused) v.play().catch(() => {}); lost(); }
              }, 1000);
            }
          }, 150);
        };
        const mse = () => {
          if (done) return;
          closePc();
          if (!MS) return giveUp();
          mode = "mse"; say("Connecting (MSE)\u2026");
          ms = new MS();
          let url = null;
          if (window.ManagedMediaSource && MS === window.ManagedMediaSource) { v.disableRemotePlayback = true; v.removeAttribute("src"); v.srcObject = ms; }
          else { v.srcObject = null; url = URL.createObjectURL(ms); v.src = url; }
          ms.addEventListener("sourceopen", () => {
            if (url) URL.revokeObjectURL(url);
            if (done) return;
            send({ type: "mse", value: CODECS.filter((c) => MS.isTypeSupported('video/mp4; codecs="' + c + '"')).join() });
          }, { once: true });
          const pump = () => {
            if (done || !sb || sb.updating || !ms || ms.readyState !== "open") return;
            const b = sb.buffered;
            // keep the buffer short: a camera is watched live, not rewound
            if (b.length && v.currentTime - b.start(0) > 20) { try { sb.remove(b.start(0), v.currentTime - 8); return; } catch (x) { /* next time */ } }
            if (!q.length) return;
            let d = q[0];
            if (q.length > 1) { d = new Uint8Array(qb); let o = 0; q.forEach((x) => { d.set(new Uint8Array(x), o); o += x.byteLength; }); }
            q = []; qb = 0;
            try { sb.appendBuffer(d); } catch (x) { giveUp(); }
          };
          const live = () => {
            const b = sb && sb.buffered; if (!b || !b.length || v.paused && playing) return;
            const end = b.end(b.length - 1), gap = end - v.currentTime;
            const apple = /AppleWebKit/.test(navigator.userAgent) && !/(Chrome|Chromium|Edg|OPR)\//.test(navigator.userAgent); // iPhone app, Safari
            if (v.currentTime < b.start(b.length - 1)) v.currentTime = b.start(b.length - 1);
            else if (apple) { if (gap > 5) v.currentTime = Math.max(b.start(b.length - 1), end - 1); } // Apple stutters or freezes on speed changes
            else if (gap > 2.5) v.currentTime = Math.max(b.start(b.length - 1), end - 0.4); // jump to now
            else v.playbackRate = gap > 1 ? 1.1 : 1; // catch up gently
          };
          onType = (type) => {
            try { sb = ms.addSourceBuffer(type); sb.mode = "segments"; } catch (x) { return giveUp(); }
            if (/hvc1|hev1/.test(type) && !MS.isTypeSupported(type)) return giveUp();
            sb.addEventListener("updateend", () => { live(); pump(); });
            sb.addEventListener("error", () => giveUp());
          };
          onData = (d) => { if (qb + d.byteLength > 8e6) { q = []; qb = 0; } q.push(d); qb += d.byteLength; pump(); };
          v.play().catch(() => {});
          arm(playing ? 15000 : 12000, giveUp);
          frame("mse");
        };
        const rtc = () => {
          if (!window.RTCPeerConnection) return mse();
          mode = "webrtc"; say("Connecting (WebRTC)\u2026");
          try { pc = new RTCPeerConnection({ bundlePolicy: "max-bundle", iceServers: [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }] }); } catch (x) { return mse(); }
          const p = pc, stream = new MediaStream();
          p.addTransceiver("video", { direction: "recvonly" });
          p.addTransceiver("audio", { direction: "recvonly" });
          p.ontrack = (ev) => { if (pc !== p) return; stream.addTrack(ev.track); if (v.srcObject !== stream) { v.removeAttribute("src"); v.srcObject = stream; v.play().catch(() => {}); } };
          p.onicecandidate = (ev) => { if (pc === p) send({ type: "webrtc/candidate", value: ev.candidate ? ev.candidate.candidate : "" }); };
          p.onconnectionstatechange = () => { if (pc !== p) return; const c = p.connectionState; if (c === "failed" || (c === "disconnected" && playing)) (playing ? lost() : mse()); };
          p.createOffer().then((o) => p.setLocalDescription(o).then(() => { if (pc === p) send({ type: "webrtc/offer", value: o.sdp }); })).catch(() => { if (pc === p) mse(); });
          arm(4500, () => { if (mode === "webrtc" && !playing) mse(); }); // no picture by WebRTC soon: MSE
          frame("webrtc");
        };
        try { ws = new WebSocket(wsUrl); } catch (x) { return giveUp(); }
        ws.binaryType = "arraybuffer";
        ws.onopen = () => { if (done) return; (how[e] === "mse" ? mse : rtc)(); };
        ws.onerror = () => {};
        ws.onclose = () => { if (!done) giveUp(); };
        ws.onmessage = (m) => {
          if (done) return;
          if (typeof m.data !== "string") { if (onData) onData(m.data); return; }
          let msg; try { msg = JSON.parse(m.data); } catch (x) { return; }
          if (msg.type === "webrtc/answer" && pc) pc.setRemoteDescription({ type: "answer", sdp: msg.value }).catch(() => mode === "webrtc" && mse());
          else if (msg.type === "webrtc/candidate" && pc && msg.value) pc.addIceCandidate({ candidate: msg.value, sdpMid: "0" }).catch(() => {});
          else if (msg.type === "mse" && onType && mode === "mse") onType(msg.value);
          else if (msg.type === "error") {
            if (window.console) console.warn("4C Dash go2rtc:", msg.value);
            say("go2rtc: " + String(msg.value || "error").slice(0, 80));
            if (/no go2rtc|go2rtc:/.test(msg.value || "")) giveUp();
            else if (mode === "webrtc") mse(); // e.g. the camera's codec can't go over WebRTC (H.265)
            else giveUp();
          }
        };
      };
      signed().then(open).catch(() => settle(false));
    });
  }
  // an RTSP camera played by the WebRTC Camera card (custom:webrtc-camera), as on a standard dashboard.
  // The card gets go2rtc's stream name (never the camera's address); it signs its own WebSocket through Home Assistant.
  // Resolves true once the card is on screen, false when the card or go2rtc isn't there (then the dash's own player).
  _webrtcCard(e, vs, box) {
    const h = this._hass;
    return h.callWS({ type: "ar_4c_dash/live", index: Number(e.slice(5)), home: this.homeId() }).then((r) => {
      if (!r || !r.name || vs.dead) return false;
      const ready = customElements.get("webrtc-camera") ? Promise.resolve() : import("/webrtc/webrtc-camera.js").catch(() => {}).then(() => Promise.race([customElements.whenDefined("webrtc-camera"), new Promise((ok) => setTimeout(ok, 2500))]));
      return ready.then(() => {
        if (vs.dead || !customElements.get("webrtc-camera") || !box.isConnected) return false;
        const el = document.createElement("webrtc-camera");
        el.setConfig({ url: r.name, media: "video", muted: true, intersection: 0, digital_ptz: false, ui: false });
        el.hass = h;
        box.appendChild(el);
        vs.card = el;
        const bare = () => { try { if (el.video) el.video.controls = false; } catch (x) { /* gone */ } };
        [0, 500, 1500, 4000].forEach((t) => setTimeout(bare, t));
        return true;
      });
    }).catch(() => false);
  }
  // last resort: go2rtc's motion-JPEG in the still picture (plays on any phone); resolves true when pictures move
  _rtspMjpeg(e, st) {
    const h = this._hass, R = this.shadowRoot, im = R.querySelector(".view img.still");
    if (!im || !st.mjpegPath) return Promise.resolve(false);
    return h.callWS({ type: "auth/sign_path", path: st.mjpegPath, expires: 3600 }).then((s) => {
      const sig = ((s && s.path) || "").match(/[?&](authSig=[^&]*)/);
      const url = (h.hassUrl ? h.hassUrl(st.mjpegPath) : st.mjpegPath) + (sig ? "&" + sig[1] : "");
      return new Promise((res) => {
        if (st.dead) return res(false);
        const tm = setTimeout(() => { im.onload = im.onerror = null; res(false); }, 9000);
        im.onerror = () => { clearTimeout(tm); im.onload = im.onerror = null; res(false); };
        im.onload = () => { clearTimeout(tm); im.onload = im.onerror = null; res(true); };
        this._mjpeg = e; // a picture stream is running: the still-picture loop leaves the picture alone
        im.src = url;
      });
    }).catch(() => false);
  }
  // one live stream on a video element; calls back when it plays or can't
  _stream(e, v, on) {
    const st = { hls: null, dead: false, ok: false, t0: Date.now() };
    const fail = (why) => { clearTimeout(st.timer); clearTimeout(st.nf); clearInterval(st.iv); if (st.dead) return; st.dead = true; if (st.hls) { st.hls.destroy(); st.hls = null; } if (st.rtc) st.rtc.close(); if (st.go) st.go.close(); on && on(false, why); };
    st.lostLive = () => fail("The camera's live video stopped");
    const ask = this.isRtsp(e) ? { type: "ar_4c_dash/stream", index: Number(e.slice(5)), home: this.homeId() } : { type: "camera/stream", entity_id: e };
    // live video that hasn't shown a picture in 15 s won't: say so and keep showing pictures
    const slow = this.isRtsp(e); // an RTSP camera can take a while to start its stream
    st.timer = setTimeout(() => fail("Live video took too long"), slow ? 40000 : 15000);
    // shown only once a real frame is on screen: "playing" alone can still be black
    const shown = () => { if (st.dead || st.ok) return; st.ok = true; clearTimeout(st.timer); clearTimeout(st.nf); clearInterval(st.iv); on && on(true); };
    const watch = () => v.addEventListener("playing", () => {
      if (st.dead || st.ok) return;
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => shown());
      const t0 = v.currentTime;
      st.iv = setInterval(() => { if (v.videoWidth > 0 && v.currentTime > t0) shown(); }, 250);
      // sound or nothing, but no picture: the phone can't show this camera's video (often H.265)
      st.nf = setTimeout(() => { if (!st.ok && !v.videoWidth) fail("This phone can't show this camera's video (set the camera to H.264)"); }, 6000);
    }, { once: true });
    const hlsGo = () => this._hass.callWS(ask).then((res) => {
      if (st.dead) return;
      if (!res || !res.url) return fail("Home Assistant gave no live address for this camera");
      loadHls().then((Hls) => {
        if (st.dead) return;
        if (Hls && Hls.isSupported()) {
          const hls = (st.hls = new Hls({ liveSyncDurationCount: 2, maxBufferLength: 8, lowLatencyMode: true, manifestLoadingMaxRetry: 8, manifestLoadingRetryDelay: 1000, levelLoadingMaxRetry: 8, levelLoadingRetryDelay: 1000, fragLoadingMaxRetry: 6 }));
          let tries = 0;
          hls.on(Hls.Events.ERROR, (_, d) => {
            if (!d || !d.fatal) return;
            // the camera's stream is still starting: ask again a few times before giving up
            if (d.type === "networkError" && tries++ < 5) { setTimeout(() => { if (!st.dead && st.hls === hls) hls.startLoad(); }, 1500); return; }
            if (d.type === "mediaError" && tries++ < 3) { hls.recoverMediaError(); return; }
            fail("Live video isn't available for this camera (" + (d.details || d.type || "error") + (d.response && d.response.code ? " " + d.response.code : "") + ")");
          });
          hls.on(Hls.Events.MANIFEST_PARSED, (_, d) => {
            const c = (d && d.levels && d.levels[0] && d.levels[0].videoCodec) || "";
            if (/^(hvc1|hev1)/i.test(c) && !(window.MediaSource && MediaSource.isTypeSupported('video/mp4; codecs="' + c + '"'))) fail("h265");
          });
          hls.loadSource(res.url);
          hls.attachMedia(v);
          v.play().catch(() => {});
        } else if (v.canPlayType("application/vnd.apple.mpegurl")) { v.src = res.url; v.play().catch(() => {}); }
        else fail(Hls ? "This browser can't play live video" : "The live video player didn't load");
      });
    }).catch((er) => fail("Home Assistant said: " + ((er && (er.message || er.code)) || (typeof er === "string" ? er : "no answer"))));
    // WebRTC first, unless it didn't work for this camera before (then straight to HLS)
    const bad = this._rtcBad || (this._rtcBad = {});
    // an RTSP camera: go2rtc first (WebRTC / MSE, quick), Home Assistant's HLS only without it
    const first = this.isRtsp(e) ? this._go2(e, v, st) : bad[e] ? Promise.resolve(false) : this._rtc(e, v, st);
    first.then((ok) => {
      if (st.dead) return;
      if (ok) { if (!this.isRtsp(e)) delete bad[e]; return shown(); } // WebRTC / MSE is showing pictures
      if (st.go) {
        st.go = null;
        if (st.altLive) {
          if (st.status) st.status("Connecting (picture stream)\u2026");
          return st.altLive().then((alt) => {
            if (st.dead) return;
            if (alt) { clearTimeout(st.timer); clearTimeout(st.nf); st.ok = true; if (st.status) st.status("Live (picture stream)"); return; }
            if (st.status) st.status("Slow stream (HLS)\u2026"); if (st.onRetry) st.onRetry(); hlsFallback();
          });
        }
        if (st.status) st.status("Slow stream (HLS)\u2026"); if (st.onRetry) st.onRetry();
      }
      hlsFallback();
    });
    const hlsFallback = () => {
      if (st.rtc) { bad[e] = true; if (st.onRetry) st.onRetry(); } // it was tried and didn't show anything
      st.rtc = null; clearTimeout(st.timer); st.timer = setTimeout(() => fail("Live video took too long"), slow ? 40000 : 12000); // HLS gets its own time
      watch(); hlsGo();
    };
    st.stop = () => {
      clearTimeout(st.timer); clearTimeout(st.nf); clearInterval(st.iv); st.dead = true;
      if (st.hls) { st.hls.destroy(); st.hls = null; } if (st.rtc) st.rtc.close(); if (st.go) st.go.close();
      try { v.srcObject = null; v.removeAttribute("src"); v.load(); } catch (x) { /* gone */ }
    };
    return st;
  }
  // after drawing the cameras page: pictures in, streams on (the open camera only while one is open)
  _camFill() {
    const R = this.shadowRoot, tiles = this._tiles || (this._tiles = {});
    R.querySelectorAll("img[data-cam]").forEach((im) => { const e = im.getAttribute("data-cam"), src = this.camSrc(e, im.closest(".cam") ? this.camW() : 0); if (src && !im.getAttribute("src")) im.src = src; });
    const view = !!this.viewCam;
    R.querySelectorAll("video[data-cv]").forEach((v) => {
      const e = v.getAttribute("data-cv"), t = tiles[e];
      if (view) { if (t) { t.stop(); delete tiles[e]; } return; }
      if (t && t.v === v) return;
      if (t) t.stop();
      const cam = v.closest(".cam");
      const nt = this._stream(e, v, (ok) => { if (cam) cam.classList.toggle("on", ok); if (!ok) { nt.failed = true; } });
      nt.v = v; tiles[e] = nt;
    });
    Object.keys(tiles).forEach((e) => { if (!tiles[e].v.isConnected) { tiles[e].stop(); delete tiles[e]; } });
    const vv = R.querySelector("video[data-vv]");
    if (vv && (!this._vs || this._vs.v !== vv)) {
      this._stopView();
      const e = this.viewCam, msg = R.querySelector(".vmsg");
      const own = () => {
      const vs = (this._vs = this._stream(e, vv, (ok, why) => {
        if (this._vs !== vs) return;
        if (ok) { if (msg) msg.style.display = "none"; vv.classList.add("on"); return; }
        this._liveFail = true;
        const im = R.querySelector(".view img.still");
        if (!this.isRtsp(e) && im) {
          // the camera's video can't play on this phone (often H.265): Home Assistant's picture stream instead
          this._mjpeg = e; im.src = this.camMjpeg(e);
          if (msg) { msg.style.display = ""; msg.textContent = why === "h265" ? "Live (picture stream): this camera sends H.265" : "Live (picture stream)"; clearTimeout(this._mjT); this._mjT = setTimeout(() => { if (this._vs === vs) msg.style.display = "none"; }, 3500); }
        } else if (msg) msg.textContent = (why && why !== "h265" ? why : "Live video isn't available for this camera") + (/showing pictures/.test(why || "") ? "" : ": showing pictures");
      }));
      vs.v = vv;
      if (this.isRtsp(e)) vs.altLive = () => this._rtspMjpeg(e, vs);
      vs.status = (t) => { if (this._vs === vs && msg && !vv.classList.contains("on") || (this._vs === vs && msg && /^Live|^go2rtc|^Slow/.test(t))) { msg.style.display = ""; msg.textContent = t; if (/^Live/.test(t)) { clearTimeout(this._stT); this._stT = setTimeout(() => { if (this._vs === vs) msg.style.display = "none"; }, 2500); } } };
      vs.onRetry = () => { if (this._vs === vs && msg) msg.textContent = "Connecting another way\u2026"; };
      };
      if (this.isRtsp(e)) {
        // the WebRTC Camera card first; the placeholder keeps the still-picture loop quiet while it plays
        const box = R.querySelector(".view .rtchost");
        const cs = (this._vs = { v: vv, dead: false, ok: true, t0: Date.now(), card: null, stop() { this.dead = true; if (this.card) { this.card.remove(); this.card = null; } vv.classList.remove("on"); } });
        vv.classList.add("on"); // "live video playing": the still pictures stop
        this._webrtcCard(e, cs, box).then((ok) => {
          if (cs.dead || this._vs !== cs) return;
          if (ok) { if (msg) msg.style.display = "none"; return; }
          vv.classList.remove("on"); this._vs = null; own(); // no card or no go2rtc: the dash's own player
        });
      } else own();
      if (this._camDir) { const d = this._camDir; this._camDir = 0; const box = R.querySelector(".view"); if (box) { box.classList.add(d > 0 ? "inr" : "inl"); } }
    }
  }
  _stopView() {
    if (this._vs) { this._vs.stop(); this._vs = null; }
    this._liveFail = false;
    if (this._mjpeg) { this._mjpeg = null; const im = this.shadowRoot.querySelector(".view img.still"); if (im) im.removeAttribute("src"); } // closes the picture stream
  }
  _stopLive() {
    this._stopView();
    Object.keys(this._tiles || {}).forEach((e) => this._tiles[e].stop());
    this._tiles = {};
  }
  _camLoop() {
    // still pictures: every camera on the page, or the open camera while its live video isn't playing
    clearInterval(this._camT);
    const busy = this._camBusy || (this._camBusy = {}), next = this._camNext || (this._camNext = {});
    const tick = () => {
      if (this.page !== "cameras") return clearInterval(this._camT);
      this.house.cameras.forEach((e) => {
        if (this.viewCam && e !== this.viewCam) return;
        const t = this.viewCam ? this._vs : null;
        if (t && !t.dead && t.v && t.v.classList.contains("on")) return; // live video playing
        if (this._mjpeg === e) return; // a picture stream is running
        if (busy[e] && Date.now() - busy[e] < 15000) return; // the last picture is still coming
        if (next[e] && Date.now() < next[e]) return; // a slow camera waits a little longer
        const t0 = (busy[e] = Date.now());
        const after = () => { delete busy[e]; next[e] = Date.now() + (this.viewCam && this._liveFail && this.isRtsp(e) ? 0 : Math.max(2000, (Date.now() - t0) * 2)); };
        if (this.isRtsp(e)) return this._snap(e).then(after);
        (this._camAt || (this._camAt = {}))[e] = Date.now();
        const n = new Image();
        n.onload = () => { after(); this.shadowRoot.querySelectorAll('img[data-cam="' + e + '"]').forEach((im) => (im.src = n.src)); };
        n.onerror = after;
        n.src = this.camSrc(e, this.viewCam ? 0 : this.camW());
      });
    };
    tick();
    this._camT = setInterval(tick, 1000);
  }
  // ---- Utilities ---------------------------------------------------------------------
  // the section a utility is in: as sorted in Setup, else (nothing sorted at all) by its name
  uSecOf(e, gm) {
    if (gm && Object.keys(gm).length) return gm[e] === "pool" || gm[e] === "irrigation" || gm[e] === "geyser" ? gm[e] : "more";
    return uGuess(this.name(e) + " " + e.replace(/_/g, " "));
  }
  // the design on this phone: its own pick (Settings > Look), else the house's (Setup)
  uMode() {
    const m = uPage(this.P.util) || uPage(this.conf && this.conf.utilPage) || "list";
    return (m === "sculpt" || m === "gallery") && this._no3d ? "glass" : m; // a phone that can't show the pieces
  }
  uVal(e) {
    const s = this.st(e), n = parseFloat(s.state), u = s.attributes.unit_of_measurement || "";
    if (s.state === "unavailable" || s.state === "unknown") return "\u2013";
    if (!isFinite(n) || !/^[-+]?[\d.]+$/.test(s.state)) return s.state.charAt(0).toUpperCase() + s.state.slice(1).replace(/_/g, " ");
    return (Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10) + (u === "%" ? "%" : /^°/.test(u) ? "\u00b0" : u ? " " + u : "");
  }
  // what a section's piece shows: its kind, the entity behind each part, on / off,
  // temperatures (in °C) and the tank's level, and the big reading
  uPiece(g) {
    const nm = (e) => (this.name(e) + " " + e.replace(/[._]/g, " ")).toLowerCase();
    const tog = g.list.filter((e) => U_TOG.indexOf(domain(e)) >= 0);
    if (g.k === "geyser") tog.sort((a, b) => (this.uTh(b) ? 1 : 0) - (this.uTh(a) ? 1 : 0));
    const read = g.list.filter((e) => tog.indexOf(e) < 0);
    const unit = (e) => String(this.st(e).attributes.unit_of_measurement || ""), num = (e) => { const v = parseFloat(this.st(e).state); return isFinite(v) ? v : null; };
    const on = (e) => (e && this.uOn(e) ? 1 : 0), any = tog.some((e) => this.uOn(e)) ? 1 : 0;
    const temps = read.filter((e) => /^°[CF]$/.test(unit(e)) && num(e) !== null), degC = (e) => (unit(e) === "°F" ? ((num(e) - 32) * 5) / 9 : num(e));
    const r = { spec: { kind: "plain" }, parts: [tog[0]], val: { on: [any] }, big: "" };
    if (g.k === "pool") {
      const light = tog.filter((e) => domain(e) === "light" || /light|lamp|\bled/.test(nm(e)))[0], run = tog.filter((e) => e !== light);
      r.spec = { kind: "pool" };
      r.parts = [run.filter((e) => /pump|filter/.test(nm(e)))[0] || run[0] || light, light || run[0]];
      r.val = { on: [run.some((e) => this.isOn(e)) ? 1 : 0, on(light)] };
    } else if (g.k === "irrigation") {
      r.spec = { kind: "irrigation", low: tog.length > 1 };
      r.parts = [tog[0], tog.slice(1).filter((e) => this.isOn(e))[0] || tog[1]]; // a tap stops the zone that runs, else starts the second
      r.val = { on: [on(tog[0]), tog.slice(1).some((e) => this.isOn(e)) ? 1 : 0] };
    } else if (g.k === "geyser") {
      const c = tog.slice(0, 3), ths = c.map((e) => this.uTh(e)), gc = (this.conf && this.conf.geysers) || {}, taken = c.map((e) => (gc[e] || {}).temp), left = temps.filter((t) => taken.indexOf(t) < 0), words = (e) => nm(e).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(geyser|switch|sensor|temp|temperature|water|boiler)$/.test(w));
      // each geyser gets the temperature that shares a word with its name, else the next one
      const by = c.map((e) => { const w = words(e), i = left.findIndex((t) => words(t).some((x) => w.indexOf(x) >= 0)); return ths[c.indexOf(e)] || i < 0 ? null : left.splice(i, 1)[0]; }).map((t, i) => (ths[i] ? null : t || left.shift() || null));
      const C = (v, t) => (v === null || !t.F ? v : ((v - 32) * 5) / 9);
      r.spec = { kind: "geyser", n: Math.max(1, c.length) };
      if (ths.some((t) => t)) r.spec.th = ths.map((t) => (t ? (t.ent ? 2 : 1) : 0));
      r.parts = c;
      if (!r.big && by[0]) r.big = Math.round(num(by[0])) + "\u00b0"; // the first geyser's own reading
      r.val = { on: c.length ? c.map(on) : [0], temp: c.length ? by.map((t, i) => (ths[i] ? C(ths[i].water, ths[i]) : t ? degC(t) : null)) : [temps[0] ? degC(temps[0]) : null], set: ths.map((t) => (t ? C(t.set, t) : null)), say: ths.map((t) => (t && t.water !== null ? this.uDeg(t.water) : null)) };
      ths.forEach((t, i) => { if (t && t.on && !t.heat && t.set !== null && t.water !== null) r.val.on[i] = 0.35; }); // hot enough: a softer glow
      const w0 = ths.filter((t) => t && t.water !== null)[0];
      if (w0) r.big = this.uDeg(w0.water);
      const ht = c.filter((e, i) => ths[i] && ths[i].heat)[0];
      if (ht && tog.filter((e) => this.uOn(e)).length === 1) r.say = this.name(ht) + " heating";
    } else if (g.list.some((e) => /borehole|\bwell\b|\btank|jojo|reservoir|\bwater\b/.test(nm(e)))) {
      const lv = read.filter((e) => unit(e) === "%" && num(e) !== null), l = lv.filter((e) => /tank|level|water|jojo|reservoir/.test(nm(e)))[0] || lv[0];
      const pump = tog.filter((e) => /borehole|pump|\bwell\b|tank|jojo|valve|fill/.test(nm(e)))[0];
      r.spec = { kind: "borehole" };
      r.parts = [pump || tog[0]];
      r.val = { on: [pump ? on(pump) : any], level: l ? num(l) / 100 : null };
      if (l) r.big = Math.round(num(l)) + "%";
    }
    if (!r.big && temps[0]) r.big = Math.round(num(temps[0])) + "\u00b0";
    const run = tog.filter((e) => this.uOn(e));
    if (!r.say) r.say = run.length === 1 ? this.name(run[0]) + " on" : run.length ? (run.length === tog.length ? (run.length === 2 ? "Both on" : "All on") : run.length + " of " + tog.length + " on") : tog.length ? "Off" : g.txt;
    r.any = any;
    return r;
  }
  uOn(e) { if (domain(e) !== "climate") return this.isOn(e); const o = this.opt[e], s = this.st(e); return o && o.until > Date.now() && o.on != null ? o.on : !!s && ["off", "unavailable", "unknown"].indexOf(s.state) < 0; }
  // a geyser's thermostat and water temperature: the ones picked in Setup, or its own (a climate / water heater entity).
  // null for a geyser that only switches on and off
  uTh(e) {
    const c = ((this.conf && this.conf.geysers) || {})[e] || {}, own = domain(e) === "climate" || domain(e) === "water_heater", ent = c.set || (own ? e : null), s = ent && this.st(ent), a = (s && s.attributes) || {};
    const nr = (v) => { const x = parseFloat(v); return isFinite(x) ? x : null; }, thermo = ent && (domain(ent) === "climate" || domain(ent) === "water_heater");
    const ts = c.temp && this.st(c.temp), hu = ((this._hass.config || {}).unit_system || {}).temperature || "°C", F = /F/.test(hu);
    const water = ts ? nr(/^(climate|water_heater)$/.test(domain(c.temp)) ? ts.attributes.current_temperature : ts.state) : thermo ? nr(a.current_temperature) : null;
    if (!s && water === null) return null;
    const lo = nr(thermo ? a.min_temp : a.min), hi = nr(thermo ? a.max_temp : a.max), min = lo === null ? (F ? 85 : 30) : lo, max = hi === null || hi <= min ? min + (F ? 75 : 45) : hi, step = nr(thermo ? a.target_temp_step : a.step) || 1;
    let set = s ? nr(thermo ? a.temperature : s.state) : null;
    const p = (this._gt || {})[e];
    if (p) { if (p.until > Date.now() && set !== p.v) set = p.v; else delete this._gt[e]; }
    const on = this.uOn(e), act = thermo ? a.hvac_action : null, heat = on && (act ? act === "heating" || act === "preheating" : set !== null && water !== null && water < set - (F ? 1 : 0.5));
    return { ent, set, water, min, max, step, on, heat, F: ts && /F/.test(ts.attributes.unit_of_measurement || "") ? true : F, thermo };
  }
  uDeg(v, step) { return (step && step < 1 ? Math.round(v * 10) / 10 : Math.round(v)) + "\u00b0"; }
  // what it's doing, in words
  uThSay(e, t) {
    const s = this.st(e), w = t.water === null ? "" : this.uDeg(t.water);
    if (s && s.state === "unavailable") return "Not answering";
    if (!t.on) return "Off" + (w ? " \u00b7 water " + w : "");
    if (t.heat && t.set !== null) return "Heating to " + this.uDeg(t.set, t.step);
    if (t.set !== null && w) return "Ready at " + w;
    return "On" + (w ? " \u00b7 water " + w : t.set !== null ? " \u00b7 set to " + this.uDeg(t.set, t.step) : "");
  }
  uThPos(t) { const f = (v) => clamp(((v - t.min) / (t.max - t.min)) * 100, 0, 100); return { set: t.set === null ? null : f(t.set), water: t.water === null ? null : f(t.water) }; }
  // the slider and its buttons; only the numbers when there's nothing to set
  uThHtml(e) {
    const t = this.uTh(e); if (!t || !t.ent) return "";
    const p = this.uThPos(t), b = (d) => '<div class="bt" data-act="gt" data-e="' + esc(e) + '" data-v="' + d + '"><svg viewBox="0 0 20 20"><path d="M4 10h12' + (d > 0 ? "M10 4v12" : "") + '"/></svg></div>';
    return '<div class="uth">' + b(-1) + '<div class="uths" data-e="' + esc(e) + '"><div class="k"></div>' + (p.water === null ? "" : '<div class="f" style="width:' + p.water.toFixed(1) + "%;--fw:" + (10000 / Math.max(1, p.water)).toFixed(0) + '%"></div><div class="q" style="left:' + clamp(p.water, 16, 84).toFixed(1) + '%">Water ' + this.uDeg(t.water) + "</div>") +
      (p.set === null ? "" : '<div class="n" style="left:' + p.set.toFixed(1) + '%"><em>' + this.uDeg(t.set, t.step) + "</em></div>") + "</div>" + b(1) + "</div>";
  }
  // set it: shown at once, sent when the finger rests
  setT(e, v) {
    const t = this.uTh(e); if (!t || !t.ent) return;
    const x = clamp(Math.round(v / t.step) * t.step, t.min, t.max), nv = Math.round(x * 10) / 10;
    if (nv === t.set) return;
    (this._gt = this._gt || {})[e] = { v: nv, until: Date.now() + 9000 };
    this._gtT = this._gtT || {};
    clearTimeout(this._gtT[e]);
    this._gtT[e] = setTimeout(() => {
      const d = domain(t.ent), low = t.F ? 131 : 55;
      if (this._gt[e]) this._gt[e].until = Date.now() + 9000;
      this.call(d, t.thermo ? "set_temperature" : "set_value", t.thermo ? { entity_id: t.ent, temperature: nv } : { entity_id: t.ent, value: nv });
      if (nv < low && t.max >= low) this._toast("Under " + low + "\u00b0 bacteria can grow in the water. " + (t.F ? 140 : 60) + "\u00b0 is the safe setting");
    }, 700);
    // on the page straight away, without a redraw under the finger
    const n = this.uTh(e), p = this.uThPos(n), say = this.uThSay(e, n);
    this.app.querySelectorAll(".uths").forEach((el) => {
      if (el.getAttribute("data-e") !== e) return;
      const k = el.querySelector(".n"); if (!k) return;
      k.style.left = p.set.toFixed(1) + "%"; k.firstChild.textContent = this.uDeg(nv, t.step);
      const w = el.closest(".u5w1,.ub.big"), sm = w && w.querySelector("small"); if (sm) sm.textContent = say;
    });
    if (this._u5 && this._u5.val) this._u5.val = this.uSecs().map((g) => this.uPiece(g).val);
  }
  // a sensor or number that already shows on its geyser isn't listed again
  uShown(list) {
    const g = (this.conf && this.conf.geysers) || {}, used = {};
    list.forEach((e) => { const c = g[e]; if (c) { if (c.set && c.set !== e) used[c.set] = 1; if (c.temp && c.temp !== e) used[c.temp] = 1; } });
    return list.filter((e) => !used[e]);
  }
  uRow(e) {
    const th = this.uTh(e);
    if (th && U_TOG.indexOf(domain(e)) >= 0) {
      const na = this.st(e).state === "unavailable";
      return '<div class="u5w1" data-n="' + esc(e) + '"><div class="u5r' + (th.on ? " on" : "") + (na ? " na" : "") + '" data-act="toggle" data-e="' + esc(e) + '"><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + esc(this.uThSay(e, th)) + '</small></div><i class="u5s"></i></div>' + this.uThHtml(e) + "</div>";
    }
    const s = this.st(e), tog = U_TOG.indexOf(domain(e)) >= 0, na = s.state === "unavailable", on = tog && this.uOn(e);
    return tog
      ? '<div class="u5r' + (on ? " on" : "") + (na ? " na" : "") + '" data-act="toggle" data-e="' + esc(e) + '"><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + (na ? "Not answering" : on ? "On" : "Off") + '</small></div><i class="u5s"></i></div>'
      : '<div class="u5r rd" data-e="' + esc(e) + '"><div class="nm"><b>' + esc(this.name(e)) + "</b></div><em>" + esc(this.uVal(e)) + "</em></div>";
  }
  // plain buttons: everything on one page
  uTiles(items) {
    return '<div class="ubs">' + this.uShown(items).map((e) => {
      const th = this.uTh(e);
      if (th && U_TOG.indexOf(domain(e)) >= 0) {
        const c = (th.on ? " on" : "") + (this.st(e).state === "unavailable" ? " na" : ""), in1 = '<div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + esc(this.uThSay(e, th)) + '</small></div><i class="u5s"></i>';
        return th.ent ? '<div class="ub big' + c + '" data-n="' + esc(e) + '"><div class="hd' + c + '" data-act="toggle" data-e="' + esc(e) + '">' + in1 + "</div>" + this.uThHtml(e) + "</div>" : '<div class="ub' + c + '" data-act="toggle" data-e="' + esc(e) + '">' + in1 + "</div>";
      }
      const s = this.st(e), tog = U_TOG.indexOf(domain(e)) >= 0, na = s.state === "unavailable", on = tog && this.uOn(e);
      return tog
        ? '<div class="ub' + (on ? " on" : "") + (na ? " na" : "") + '" data-act="toggle" data-e="' + esc(e) + '"><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + (na ? "Not answering" : on ? "On" : "Off") + '</small></div><i class="u5s"></i></div>'
        : '<div class="ub rd" data-e="' + esc(e) + '"><div class="nm"><b>' + esc(this.name(e)) + "</b></div><em>" + esc(this.uVal(e)) + "</em></div>";
    }).join("") + "</div>";
  }
  // where panel i of N stands when the page is at pos
  u5Lay(i, pos, N) {
    const d = i - pos, x = d - Math.round(d / N) * N, a = Math.abs(x);
    return ["translate(-50%,-50%) translateX(" + (x * 92).toFixed(2) + "%) translateZ(" + (-a * 220).toFixed(1) + "px) rotateY(" + (-x * 30).toFixed(2) + "deg)", a > 1.6 ? "0" : (1 - a * 0.45).toFixed(3), String(9 - Math.round(a * 4)), a > 1.6 ? "none" : "auto"];
  }
  u5Html(gs, mode) {
    const n = gs.length;
    if (!(this.uix >= 0 && this.uix < n)) this.uix = 0;
    const P = this.uix, dots = n > 1 ? '<div class="u5d">' + gs.map((g, j) => '<i class="' + (j === P ? "cur" : "") + '"></i>').join("") + "</div>" : "";
    if (mode === "glass") {
      const N = n === 1 ? 1 : n * Math.ceil(4 / n), pos = this._u5 ? this._u5.pos : P, ps = gs.map((g) => this.uPiece(g));
      let h = '<div class="u5"><div class="u5g" data-nn="' + N + '">';
      for (let i = 0; i < N; i++) {
        const g = gs[i % n], q = ps[i % n], l = this.u5Lay(i, pos, N), fl = this.uflp === g.k && Math.round(pos) === i;
        h += '<div class="u5p' + (q.any ? " on" : "") + (i % n === P ? " fnt" : "") + (fl ? " flip" : "") + '" style="transform:' + l[0] + ";opacity:" + l[1] + ";z-index:" + l[2] + ";pointer-events:" + l[3] + '"><div class="u5i">' + [-2, -4, -6].map((z) => '<div class="u5e" style="transform:translateZ(' + z + 'px)"></div>').join("") +
          '<div class="u5f fr" data-act="u-flip" data-i="' + i + '"><div class="u5t"><svg viewBox="0 0 286 280">' + U_ART[q.spec.kind]("u5c" + i) + '</svg></div><div class="u5x"><em>' + esc(q.big) + "</em><b>" + esc(g.title) + "</b><small>" + esc(q.say) + "</small></div></div>" +
          '<div class="u5f bk"><div class="u5b" data-act="u-flip" data-i="' + i + '">' + line("chevl") + esc(g.title) + '</div><div class="u5l">' + this.uShown(g.list).map((e) => this.uRow(e)).join("") + "</div></div></div></div>";
      }
      return h + '</div><div class="u5c">' + dots + "</div></div>";
    }
    // the same height for every section, so the piece above stands still
    const tall = (x) => this.uShown(x.list).reduce((n, e) => n + 59 + (U_TOG.indexOf(domain(e)) >= 0 && (this.uTh(e) || {}).ent ? 95 : 0), 0), rows = Math.min(Math.max.apply(null, gs.map(tall)), 274);
    const g = gs[P], q = this.uPiece(g), ar = (d) => (n > 1 ? '<div class="u5a" data-act="u-go" data-v="' + d + '">' + line(d < 0 ? "chevl" : "chevr") + "</div>" : "<div></div>");
    return '<div class="u5"><div class="u5v" data-act="u-pick"><div class="u5w">One moment\u2026</div></div><div class="u5c"><div class="u5h">' + ar(-1) + "<div><b>" + esc(g.title) + "</b><small>" + esc((q.big ? q.big + " \u00b7 " : "") + q.say) + "</small></div>" + ar(1) + '</div><div class="u5l" style="height:' + rows + 'px">' + this.uShown(g.list).map((e) => this.uRow(e)).join("") + "</div>" + dots + "</div></div>";
  }
  // after every redraw: the touch, the pieces' states and, for the 3D designs, the canvas
  u5Mount(host) {
    const mode = this.uMode(), gs = this.uSecs(), n = gs.length, wrap = (x) => ((x % n) + n) % n;
    if (!n) return;
    const st = this._u5 || (this._u5 = { pos: this.uix || 0, goal: this.uix || 0, vel: 0, raf: 0, drag: null });
    if (!st.drag && !st.vel && Math.abs(st.goal - st.pos) < 0.002 && wrap(Math.round(st.goal)) !== this.uix) st.pos = st.goal = this.uix; // another section now
    st.n = n; st.mode = mode; st.host = host; st.fr = 0;
    st.panes = mode === "glass" ? [...host.querySelectorAll(".u5p")] : null;
    if (!host.__m) { host.__m = true; this.u5Touch(host, st); }
    if (mode !== "glass") {
      const ps = gs.map((g) => this.uPiece(g));
      st.parts = ps.map((q) => q.parts); st.val = ps.map((q) => q.val); st.specs = ps.map((q) => q.spec);
      this.u5Load();
    }
    this.u5Run();
  }
  // the pieces and three.js: fetched once, the first time they're shown
  u5Load() {
    if (this._u3 || this._u3l) return;
    this._u3l = true;
    const q = "?v=" + VERSION, no = () => { this._u3l = false; this._no3d = true; if (this.page === "utilities") this._render(true); };
    Promise.all([import(BASE + "/three.module.min.js" + q), import(BASE + "/utilities-3d.js" + q)]).then((m) => {
      const u = new m[1].default(m[0]);
      u.el.addEventListener("webglcontextlost", () => { if (this._u3 !== u) return; this._u3 = null; this._u3n = (this._u3n || 0) + 1; if (this._u3n > 2) return no(); u.el.remove(); this.u5Load(); });
      this._u3 = u; this._u3l = false;
      this.u5Run();
    }).catch((e) => { console.warn("AR 4C Dash: the 3D pieces can't be shown here", e); no(); });
  }
  u5Go(goal) {
    const st = this._u5; if (!st) return;
    st.goal = goal; this.uflp = null;
    if (st.mode === "glass") { this.dragging = true; this._dragAt = Date.now(); if (st.panes) st.panes.forEach((p) => p.classList.remove("flip")); }
    this.u5Front(goal);
    this.u5Run();
  }
  // the section in front changed: its name, switches and dot
  u5Front(pos) {
    const st = this._u5, k = ((Math.round(pos) % st.n) + st.n) % st.n;
    if (k === this.uix) return;
    this.uix = k;
    if (st.mode === "glass") { const d = this.app.querySelectorAll(".pg .u5d i"); d.forEach((x, j) => x.classList.toggle("cur", j === k)); st.panes.forEach((p, i) => p.classList.toggle("fnt", i % st.n === k)); }
    else this._render(true);
  }
  u5Run() {
    const st = this._u5;
    if (!st || st.raf) return;
    const step = (ts) => {
      st.raf = 0;
      if (!st.host || !st.host.isConnected || this.page !== "utilities") { st.vel = 0; st.pos = st.goal = Math.round(st.goal); st.last = 0; return; }
      const dt = st.last ? Math.min(50, ts - st.last) : 16; st.last = ts;
      let moving = !!st.drag && st.drag.m;
      if (!st.drag && (st.goal !== st.pos || st.vel)) {
        // a soft spring, the same speed on a 60 and a 120 Hz screen
        for (let k = 0; k < Math.max(1, Math.round(dt / 8)); k++) { st.vel = st.vel * 0.883 + (st.goal - st.pos) * 0.0087; st.pos += st.vel; }
        moving = true;
        if (Math.abs(st.goal - st.pos) < 0.002 && Math.abs(st.vel) < 0.002) {
          st.pos = st.goal = ((Math.round(st.goal) % st.n) + st.n) % st.n; st.vel = 0; moving = false;
          if (st.mode === "glass") { this.dragging = false; if (this._later) { this._later = false; this._seen = {}; } this._render(true); }
        }
      }
      if (st.mode === "glass") {
        const N = st.panes.length;
        st.panes.forEach((p, i) => { const l = this.u5Lay(i, st.pos, N); p.style.transform = l[0]; p.style.opacity = l[1]; p.style.zIndex = l[2]; p.style.pointerEvents = l[3]; });
        if (moving) st.raf = requestAnimationFrame(step); else st.last = 0;
        return;
      }
      st.raf = requestAnimationFrame(step);
      const u = this._u3;
      if (!u || document.hidden || this.sheet) return;
      st.fr++;
      if (!moving && st.fr % 2 && !st.val.some((v) => v.on.some((x) => x))) return; // nothing runs: half as often
      if (u.el.parentNode !== st.host) { st.host.innerHTML = ""; st.host.appendChild(u.el); }
      u.set(st.specs, st.mode === "gallery");
      u.val = st.val;
      u.size(st.host.clientWidth, st.host.clientHeight);
      try { u.draw(ts / 1000, st.pos); } catch (e) { console.warn("AR 4C Dash: 3D", e); this._no3d = true; this._render(true); return; }
      // a phone that can't keep up gives up detail, and in the end shows the smoked glass
      if (this._keep3d) return;
      st.slow = (st.slow || 16) * 0.97 + dt * 0.03;
      if (st.slow > 38 && ts - (st.eased || (st.eased = ts)) > 2500) { st.eased = ts; st.slow = 16; if (!u.lighter()) { this._no3d = true; this._render(true); } }
    };
    st.raf = requestAnimationFrame(step);
  }
  u5Touch(host, st) {
    host.addEventListener("pointerdown", (ev) => { if (st.n > 1) st.drag = { x: ev.clientX, y: ev.clientY, p: st.pos, m: false, lx: ev.clientX, lt: performance.now(), v: 0 }; });
    host.addEventListener("pointermove", (ev) => {
      const d = st.drag; if (!d) return;
      const dx = ev.clientX - d.x;
      if (!d.m) {
        if (Math.abs(dx) < 8 || Math.abs(ev.clientY - d.y) > Math.abs(dx)) return;
        d.m = true; this.uflp = null;
        if (st.panes) st.panes.forEach((p) => p.classList.remove("flip"));
        try { host.setPointerCapture(ev.pointerId); } catch (e) {}
      }
      if (st.mode === "glass") { this.dragging = true; this._dragAt = Date.now(); }
      const now = performance.now();
      if (now > d.lt) { d.v = d.v * 0.6 + ((ev.clientX - d.lx) / (now - d.lt)) * 0.4; d.lx = ev.clientX; d.lt = now; }
      st.pos = d.p - dx / (Math.min(host.clientWidth, 560) * 0.75); st.goal = st.pos; st.vel = 0;
      this.u5Front(st.pos);
      this.u5Run();
    });
    const end = () => {
      const d = st.drag; if (!d) return;
      st.drag = null;
      if (!d.m) { if (st.pos !== Math.round(st.pos)) this.u5Go(Math.round(st.pos)); return; }
      this._swiped = Date.now();
      const b = Math.round(d.p), fl = Math.abs(d.v) > 0.35 ? -Math.sign(d.v) : 0;
      let t = Math.round(st.pos);
      if (fl && t === b) t = b + fl;
      this.u5Go(clamp(t, b - 2, b + 2));
    };
    host.addEventListener("pointerup", end);
    host.addEventListener("pointercancel", end);
  }
  // a tap on the 3D page: the part that was touched, or the piece at the side
  u5Pick(ev) {
    const st = this._u5, u = this._u3;
    if (!st || !u || u.el.parentNode !== st.host) return;
    const r = st.host.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((ev.clientY - r.top) / r.height) * 2, h = u.pick(x, y);
    if (h) {
      const d = h.i - st.goal, k = Math.round(d - Math.round(d / st.n) * st.n);
      if (k) return this.u5Go(Math.round(st.goal) + k);
      const e = st.parts[h.i] && st.parts[h.i][h.j];
      if (e) this.toggle(e);
      return;
    }
    if (st.n > 1 && Math.abs(x) > 0.7) this.u5Go(Math.round(st.goal) + Math.sign(x));
  }
  // ---- the 3D icons: one big icon per section, round and round -----------
  uSecs() {
    const items = this.house.utilities.filter((e) => this.st(e));
    return U_SECT.map((x) => {
      const list = items.filter((e) => this.uSecOf(e, this.conf && this.conf.utilGroups) === x[0]);
      if (x[0] === "geyser") list.sort((a, b) => ((this.uTh(b) || {}).ent ? 1 : 0) - ((this.uTh(a) || {}).ent ? 1 : 0)); // the ones you can set come first
      const tog = list.filter((e) => U_TOG.indexOf(domain(e)) >= 0);
      const on = tog.filter((e) => this.uOn(e)).length;
      return { k: x[0], title: x[1], def: x[2], col: x[3], list, on, txt: on ? on + " running" : tog.length ? "Off" : list.length + (list.length === 1 ? " reading" : " readings") };
    }).filter((g) => g.list.length);
  }
  uIcon(g) {
    const v = this.conf && this.conf.icons && this.conf.icons["u_" + g.k];
    if (v && v !== "line") { const h = this.icon("u_" + g.k); if (h.indexOf("<img") === 0) return h; }
    return '<img alt="" src="' + esc(libSrc(g.def)) + '">';
  }
  // where icon i sits when the slider is at pos (both as whole icons; pos may be between two)
  uLay(i, pos, N) {
    let d = i - pos; d -= Math.round(d / N) * N;
    const ad = Math.abs(d), sg = d < 0 ? -1 : 1;
    const tx = sg * (Math.min(ad, 1) * 115 + Math.max(ad - 1, 0) * 56);
    return ["translateX(" + tx.toFixed(1) + "%) rotateY(" + (-sg * Math.min(ad, 1) * 46).toFixed(1) + "deg) scale(" + (1 - Math.min(ad, 1) * 0.4).toFixed(3) + ")", ad > 2.3 ? "0" : String(Math.round((1 - Math.max(ad - 0.9, 0) * 0.75) * 100) / 100)];
  }
  uHub(gs) {
    const n = gs.length, N = n * Math.max(1, Math.ceil(5 / n));
    if (!(this.uix >= 0 && this.uix < n)) this.uix = 0;
    const P = this.uix;
    let h = '<div class="u3d" data-n="' + n + '" data-nn="' + N + '"><div class="u3w">';
    gs.forEach((g, j) => (h += '<div class="u3h" style="background:radial-gradient(circle,rgba(' + g.col + ",.5),rgba(" + g.col + ",.2) 36%,rgba(" + g.col + ',0) 70%);opacity:' + (j === P ? (g.on ? 1 : 0.45) : 0.004) + '"></div>'));
    for (let i = 0; i < N; i++) { const l = this.uLay(i, P, N); h += '<div class="u3i" data-i="' + i + '" data-k="' + gs[i % n].k + '" style="transform:' + l[0] + ";opacity:" + l[1] + '">' + this.uIcon(gs[i % n]) + "</div>"; }
    gs.forEach((g, j) => (h += '<div class="u3l" style="opacity:' + (j === P ? 1 : 0.004) + '"><b>' + esc(g.title) + "</b><span>" + esc(g.txt) + "</span></div>"));
    h += '</div><div class="u3dots">' + gs.map((g, j) => '<i class="' + (j === P ? "cur" : "") + '"></i>').join("") + "</div></div>";
    return h;
  }
  // the slider's touch: drag follows the finger, a flick goes one along, a tap on the
  // front icon opens its section; it glides frame by frame from wherever it is
  uMount() {
    const s3 = this.app && this.app.querySelector(".pg .s3v");
    if (s3) return this.s3Mount(s3);
    const u5 = this.app && this.app.querySelector(".pg .u5v,.pg .u5g");
    if (u5) return this.u5Mount(u5);
    const box = this.app && this.app.querySelector(".pg .u3d");
    if (!box) return;
    // a redraw while it's on screen keeps the slider; other sections (Setup) start it again
    const id = [...box.querySelectorAll(".u3i")].map((x) => x.getAttribute("data-k")).join();
    if (box.__m === id) return;
    if (box.__m) { const c = box.cloneNode(true); box.replaceWith(c); return this.uMount(); }
    box.__m = id;
    const n = Number(box.getAttribute("data-n")), N = Number(box.getAttribute("data-nn"));
    const its = [...box.querySelectorAll(".u3i")], halos = [...box.querySelectorAll(".u3h")], lbs = [...box.querySelectorAll(".u3l")], dots = [...box.querySelectorAll(".u3dots i")];
    let cur = this.uix || 0, raf = 0, x0 = null, y0 = 0, t0 = 0, dx = 0, moved = false, pos0 = 0, SP = 200, downIt = null;
    const lay = (pos) => { cur = pos; its.forEach((it, i) => { const l = this.uLay(i, pos, N); it.style.transform = l[0]; it.style.opacity = l[1]; }); };
    const rest = () => {
      const P = ((Math.round(cur) % n) + n) % n;
      const gs = this.uSecs();
      this.uix = P;
      // the icons repeat all the way round: rest on the first set, as a redraw draws it. Left on
      // another set, a redraw put a different copy in front and the next tap only turned the slider
      lay(P);
      halos.forEach((el, j) => (el.style.opacity = j === P ? (gs[j] && gs[j].on ? 1 : 0.45) : 0.004));
      lbs.forEach((el, j) => (el.style.opacity = j === P ? 1 : 0.004));
      dots.forEach((el, j) => el.classList.toggle("cur", j === P));
      box.classList.remove("drag");
      this.dragging = false;
      if (this._later) { this._later = false; this._seen = {}; this._render(true); }
    };
    const animTo = (t) => {
      cancelAnimationFrame(raf);
      const from = cur, dist = Math.abs(t - from);
      box.classList.add("drag");
      this.dragging = true; this._dragAt = Date.now(); // no redraw while it glides: it would jump back
      if (dist < 0.004) return rest();
      const D = Math.max(220, Math.min(460, 220 + dist * 170));
      let ts0 = 0;
      const step = (ts) => {
        if (!ts0) ts0 = ts;
        const k = Math.min(1, (ts - ts0) / D);
        lay(from + (t - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; rest(); }
      };
      raf = requestAnimationFrame(step);
    };
    box.addEventListener("pointerdown", (ev) => {
      downIt = ev.target.closest(".u3i");
      cancelAnimationFrame(raf); raf = 0;
      pos0 = cur; x0 = ev.clientX; y0 = ev.clientY; t0 = Date.now(); dx = 0; moved = false;
      SP = (box.querySelector(".u3w").getBoundingClientRect().width || 360) * 0.57;
      try { box.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    box.addEventListener("pointermove", (ev) => {
      if (x0 === null) return;
      dx = ev.clientX - x0;
      if (!moved) {
        if (Math.abs(dx) < 8 || Math.abs(ev.clientY - y0) > Math.abs(dx)) return;
        moved = true; box.classList.add("drag");
      }
      this.dragging = true; this._dragAt = Date.now();
      lay(pos0 - dx / SP);
    });
    const end = (ev) => {
      if (x0 === null) return;
      x0 = null;
      if (!moved) {
        const i = downIt ? its.indexOf(downIt) : -1;
        if (ev.type !== "pointerup" || i < 0) return animTo(Math.round(cur));
        let d = i - Math.round(cur); d -= Math.round(d / N) * N;
        if (d !== 0) return animTo(Math.round(cur) + d);
        this.uix = ((Math.round(cur) % n) + n) % n;
        this.usec = downIt.getAttribute("data-k");
        this._swiped = Date.now(); // the click that follows lands on the section: drop it
        this.dragging = false;
        this._render();
        return;
      }
      this._swiped = Date.now();
      const v = dx / Math.max(1, Date.now() - t0), base = Math.round(pos0);
      let t = Math.round(cur);
      if (dx < -SP * 0.22 || v < -0.5) t = Math.max(t, base + 1);
      else if (dx > SP * 0.22 || v > 0.5) t = Math.min(t, base - 1);
      else t = base;
      animTo(t);
    };
    box.addEventListener("pointerup", end);
    box.addEventListener("pointercancel", end);
  }
  uRows(items) {
    let rows = "";
    this.uShown(items).forEach((e) => {
      const th = this.uTh(e);
      if (th && U_TOG.indexOf(domain(e)) >= 0) { rows += '<div class="u5w1" data-n="' + esc(e) + '"><div class="row urow"><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + esc(this.uThSay(e, th)) + '</small></div><div class="sw' + (th.on ? " on" : "") + '" data-act="toggle" data-e="' + esc(e) + '"></div></div>' + this.uThHtml(e) + "</div>"; return; }
      const s = this.st(e), d = domain(e), tog = U_TOG.indexOf(d) >= 0;
      const val = tog ? "" : s.state + (s.attributes.unit_of_measurement ? " " + s.attributes.unit_of_measurement : "");
      rows += '<div class="row urow"><div class="nm"><b>' + esc(this.name(e)) + "</b><small>" + esc(tog ? (this.isOn(e) ? "On" : "Off") : "") + "</small></div>" + (tog ? '<div class="sw' + (this.isOn(e) ? " on" : "") + '" data-act="toggle" data-e="' + esc(e) + '"></div>' : '<div class="pc" style="font-size:20px">' + esc(val) + "</div>") + "</div>";
    });
    return rows;
  }
  pUtil() {
    // Utilities: all the switches and readings in one card; Solar on its own tab
    const so = this.solarCfg(), items = this.house.utilities.filter((e) => this.st(e));
    const tab = so && items.length ? (this.utab === "solar" ? "solar" : "items") : so ? "solar" : "items";
    let h = "";
    if (so && items.length) h += '<div class="seg' + (tab === "solar" && this.soMode() === "simple" ? " s3s" : "") + '" style="margin-top:12px"><div data-act="utab" data-v="items" class="' + (tab === "items" ? "on" : "") + '">Utilities</div><div data-act="utab" data-v="solar" class="' + (tab === "solar" ? "on" : "") + '">Solar</div></div>';
    if (tab === "solar") {
      const sm = this.soMode();
      return h + (sm === "simple" || sm === "lines" ? this.s3Html(so, sm) : '<div class="scroll">' + this.solarHtml() + "</div>");
    }
    const mode = this.uMode();
    if (mode === "sculpt" || mode === "gallery" || mode === "glass") {
      const g5 = this.uSecs();
      if (g5.length) return h + this.u5Html(g5, mode);
    }
    // 3D icons: the sections as big icons; tap one for its switches
    const gs = mode === "icons" ? this.uSecs() : [];
    if (gs.length > 1) {
      const g = gs.filter((x) => x.k === this.usec)[0];
      if (!g) { this.usec = null; return h + this.uHub(gs); }
      return h + '<div class="u3hd" data-act="uback"><span class="bk">' + line("chevl") + '</span><span class="ic">' + this.uIcon(g) + "</span><div><b>" + esc(g.title) + "</b><small>" + esc(g.txt) + '</small></div></div><div class="scroll"><div class="card ulist">' + this.uRows(g.list) + "</div></div>";
    }
    return h + '<div class="scroll">' + (items.length ? this.uTiles(items) : '<div class="empty">No utilities set up.</div>') + "</div>";
  }

  // ---- garage doors (whole home) ------------------------------------------------
  gState(e) {
    const s = this.st(e), d = domain(e);
    // an open/closed sensor, when one is set, says how the door is
    const sn = this.conf && this.conf.garageSensors && this.conf.garageSensors[e], ss = sn && this.st(sn);
    if (ss && ss.state !== "unavailable" && ss.state !== "unknown") {
      const v = String(ss.state).toLowerCase(), open = ["on", "open", "opening", "true", "1"].indexOf(v) >= 0;
      return { st: open ? "open" : "closed", pos: open ? 100 : 0, label: open ? "Open" : "Closed", sensor: true };
    }
    if (!s || s.state === "unavailable") return { st: "na", pos: 0, label: "Not answering" };
    if (d === "cover") {
      const p = s.attributes.current_position;
      const st = s.state, pos = typeof p === "number" ? p : st === "open" ? 100 : st === "closed" ? 0 : st === "opening" ? 55 : 45;
      const label = { open: "Open", closed: "Closed", opening: "Opening\u2026", closing: "Closing\u2026" }[st] || st;
      return { st, pos, label: label + (typeof p === "number" && (st === "opening" || st === "closing" || (st === "open" && p < 100)) ? " " + p + "%" : "") };
    }
    if (d === "lock") return { st: s.state === "unlocked" ? "open" : "closed", pos: s.state === "unlocked" ? 100 : 0, label: s.state === "unlocked" ? "Unlocked" : "Locked" };
    return { st: "relay", pos: 0, label: "Tap to open or close" }; // a relay or button: no open/closed of its own
  }
  ago(t) {
    const m = Math.round((Date.now() - new Date(t).getTime()) / 60000);
    return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago";
  }
  pGarage() {
    let h = "";
    this.house.garage.forEach((e) => {
      const s = this.st(e); if (!s) return;
      const g = this.gState(e), moving = g.st === "opening" || g.st === "closing", open = g.st === "open" || g.st === "opening";
      const main = g.st === "relay" ? ["press", "Open / close"] : open ? ["close", "Close"] : ["open", "Open"];
      const at = s.last_changed && (g.sensor ? (this.st(this.conf.garageSensors[e]) || {}).last_changed : s.last_changed);
      h += '<div class="card gd ' + g.st + '"><div class="gdh"><div><b>' + esc(this.name(e)) + "</b><small>" + esc(g.label) + (g.st !== "relay" && !moving && at ? " \u00b7 " + this.ago(at) : "") + '</small></div><i class="gdot"></i></div>' +
        '<div class="gdoor" data-act="gdo" data-v="' + main[0] + '" data-e="' + esc(e) + '"><div class="gin"><svg viewBox="0 0 120 40"><path d="M14 34c2-9 9-14 22-15l14-8h28c9 0 15 4 21 10 6 1 9 4 9 9v4z"/><circle cx="32" cy="34" r="6"/><circle cx="90" cy="34" r="6"/></svg></div>' +
        '<div class="gpan" data-e="' + esc(e) + '" data-to="' + Math.max(0, Math.min(96, g.pos)) + '" style="transform:translateY(-' + ((this._gp || {})[e] != null ? this._gp[e] : Math.max(0, Math.min(96, g.pos))) + '%)"></div></div>' +
        '<div class="gbt"><div class="pill gmain" data-act="gdo" data-v="' + main[0] + '" data-e="' + esc(e) + '">' + line(main[0] === "close" ? "down" : main[0] === "open" ? "up" : "garage") + main[1] + "</div></div></div>";
    });
    return '<div class="scroll">' + (h || '<div class="empty">No garage doors set up.</div>') + "</div>";
  }

  // ---- solar (Utilities): the dash's own flow, or the Energy Flow Card --------------
  solarCfg() {
    const so = this.conf && this.conf.solar;
    return so && so.mode && so.mode !== "off" && so.e && (so.e.solar_power || so.e.home_power) ? so : null;
  }
  kw(e) {
    const s = e && this.st(e); if (!s) return null;
    const v = parseFloat(s.state); if (isNaN(v)) return null;
    const u = String(s.attributes.unit_of_measurement || "W").toLowerCase();
    return u === "kw" ? v : u === "mw" ? v * 1000 : v / 1000;
  }
  kwh(e) {
    const s = e && this.st(e); if (!s) return null;
    const v = parseFloat(s.state); if (isNaN(v)) return null;
    const u = String(s.attributes.unit_of_measurement || "kWh").toLowerCase();
    return u === "wh" ? v / 1000 : u === "mwh" ? v * 1000 : v;
  }
  solarHtml() {
    const so = this.solarCfg(); if (!so) return "";
    if (this.soMode() === "card") {
      if (this.efc === false) return '<div class="card"><div class="hint" style="padding:6px">The Energy Flow Card isn\'t installed in Home Assistant (HACS \u2192 Dashboard). Showing the dash\'s own solar view meanwhile.</div></div>' + this.solarFlow(so);
      return '<div class="efc-host"></div>';
    }
    return this.solarFlow(so);
  }
  solarFlow(so) {
    const e = so.e, pv = this.kw(e.solar_power), soc = e.battery_soc && this.st(e.battery_soc) ? parseFloat(this.st(e.battery_soc).state) : null;
    let grid = this.kw(e.grid_power), bat = this.kw(e.battery_power), home = this.kw(e.home_power);
    if (grid != null && so.invGrid) grid = -grid;
    if (bat != null && so.invBat) bat = -bat;
    if (grid != null && this.soGrid(so) === false) grid = 0;
    const f = (v) => (v == null ? "–" : Math.abs(v) < 1 ? Math.round(Math.abs(v) * 1000) + " W" : Math.abs(v).toFixed(1) + " kW");
    const on = (v) => v != null && Math.abs(v) > 0.02;
    const COL = { pv: "242,184,75", gr: "95,211,160", hm: "201,182,255", bt: "108,199,240" };
    const IC = {
      sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7"/>',
      pyl: '<path d="M8 21l4-18 4 18M6 8h12M5 12h14M9.5 15h5M8 21l6.5-6M16 21l-6.5-6"/>',
      hse: '<path d="M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5h4v5"/>',
      bat: '<rect x="6.5" y="4.5" width="11" height="17" rx="2"/><path d="M10 2.5h4"/>',
      out: '<path d="M12 19V5M6 11l6-6 6 6"/>', inn: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    };
    const svg = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + IC[k] + "</svg>";
    // what's happening, in words
    let say;
    if (e.solar_power && pv != null && pv > 0.05) say = '<em style="color:#f2b84b">Solar</em> is running the house' + (on(bat) && bat > 0 ? ", charging the battery" : "") + (on(grid) && grid < 0 ? " and selling " + f(grid) : on(grid) && grid > 0 ? ", topping up " + f(grid) + " from the grid" : "") + ".";
    else if (on(bat) && bat < 0) say = 'No sun right now: the <em style="color:#6cc7f0">battery</em> is running the house' + (on(grid) && grid > 0 ? ", with " + f(grid) + " from the grid" : "") + ".";
    else if (e.grid_power && on(grid) && grid > 0) say = "No sun right now: the house is on the grid.";
    else say = "";
    const big = pv == null ? (home == null ? null : home) : pv;
    let h = '<div class="so"><div class="sohd"><div class="sok">' + (pv == null ? "Home now" : "Solar now") + '</div><div class="sonow">' + (big == null ? "–" : big < 1 ? Math.round(big * 1000) + "<i>W</i>" : big.toFixed(1) + "<i>kW</i>") + "</div>" + (say ? '<div class="sosay">' + say + "</div>" : "") + "</div>";
    // the flow: a diamond, each value clear of the lines; dots run the way the power goes
    const nob = !e.battery_power && !e.battery_soc, cy = nob ? 66 : 46; // no battery: a shorter box
    const P = { pv: [50, nob ? 21 : 15], gr: [17, cy], hm: [83, cy], bt: [50, 80] };
    const fl = (k, v, out) => {
      const x = P[k][0], y = P[k][1], go = on(v), sp = go ? Math.max(0.5, 2.6 - Math.min(2, Math.abs(v) / 3)) : 0;
      return '<line x1="' + x + '" y1="' + y + '" x2="50" y2="' + cy + '" class="sofl" vector-effect="non-scaling-stroke"/>' + (go ? '<line x1="' + x + '" y1="' + y + '" x2="50" y2="' + cy + '" class="sofd' + (out ? " rev" : "") + '" pathLength="100" style="stroke:rgb(' + COL[k] + ");color:rgb(" + COL[k] + ");animation-duration:" + sp.toFixed(2) + 's" vector-effect="non-scaling-stroke"/>' : "");
    };
    const node = (k, ic, val, lab, idle) => {
      const v = k === "pv" || k === "bt";
      return '<div class="son' + (idle ? " idle" : "") + (v ? " sovt" : "") + '" style="--c:' + COL[k] + ";left:" + P[k][0] + "%;top:" + P[k][1] + '%"><span class="soic">' + svg(ic) + "</span>" + (v ? '<span class="sotx">' : "") + '<span class="sov">' + val + '</span><span class="sol">' + lab + "</span>" + (v ? "</span>" : "") + "</div>";
    };
    let ln = '<svg class="soln" viewBox="0 0 100 100" preserveAspectRatio="none">';
    if (e.solar_power) ln += fl("pv", pv, false);
    if (e.grid_power) ln += fl("gr", grid, grid != null && grid < 0);
    if (e.home_power) ln += fl("hm", home, true);
    if (e.battery_power) ln += fl("bt", bat, bat != null && bat > 0);
    ln += '</svg><i class="sohub" style="left:50%;top:' + cy + '%"></i>';
    h += '<div class="sofc' + (nob ? " nob" : "") + '">' + ln;
    if (e.solar_power) h += node("pv", "sun", f(pv), "Solar", !on(pv));
    if (e.grid_power) h += node("gr", "pyl", this.soGrid(so) === false ? "Off" : f(grid), this.soGrid(so) === false ? "Grid is off" : on(grid) ? (grid < 0 ? "Selling" : "Buying") : "Grid", !on(grid));
    if (e.home_power) h += node("hm", "hse", f(home), "Home", false);
    if (e.battery_power || e.battery_soc) h += node("bt", "bat", e.battery_power ? f(bat) : Math.round(soc || 0) + "%", on(bat) ? (bat > 0 ? "Charging" : "In use") : "Battery", !on(bat));
    h += "</div>";
    // the battery: its level, and what it's doing
    if (soc != null && !isNaN(soc)) {
      const lv = Math.max(0, Math.min(100, Math.round(soc)));
      h += '<div class="sobat"><span class="sobi">' + svg("bat") + '</span><div class="sobar"><div class="sobt"><b>' + lv + "%</b><small>" + (on(bat) ? (bat > 0 ? "Charging · " + f(bat) + " in" : "In use · " + f(bat) + " out") : "Resting") + '</small></div><div class="sotr"><i class="' + (on(bat) && bat > 0 ? "sochg" : "") + '" style="width:' + lv + '%"></i></div></div></div>';
    }
    // today
    const tot = [["solar_daily", "pv", "sun", "Solar made"], ["home_daily", "hm", "hse", "Home used"], ["grid_import_daily", "gr", "inn", "From the grid"], ["grid_export_daily", "gr", "out", "Sold to the grid"]].filter((x) => e[x[0]]);
    if (tot.length) {
      h += '<div class="solbl">Today</div><div class="sotd">' + tot.map((x) => { const v = this.kwh(e[x[0]]); return '<div style="--c:' + COL[x[1]] + '"><span class="soti">' + svg(x[2]) + "</span><span><b>" + (v == null ? "–" : v.toFixed(1)) + "<em>kWh</em></b><small>" + x[3] + "</small></span></div>"; }).join("") + "</div>";
      // self-powered: the share of today's use that didn't come from the grid
      const hd = this.kwh(e.home_daily), gi = this.kwh(e.grid_import_daily);
      if (hd != null && gi != null && hd > 0.1) {
        const pc = Math.max(0, Math.min(100, Math.round(((hd - gi) / hd) * 100))), R = 22, C = 2 * Math.PI * R;
        h += '<div class="soself"><div class="sork"><svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="' + R + '" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="5"/><circle cx="27" cy="27" r="' + R + '" fill="none" stroke="#5fd3a0" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + ((C * pc) / 100).toFixed(1) + " " + C.toFixed(1) + '"/></svg><span>' + pc + "%</span></div><div><b>Self-powered today</b><small>" + pc + "% of the power you used came from your own " + (e.battery_power || e.battery_soc ? "sun and battery" : "sun") + "</small></div></div>";
      }
    }
    return h + "</div>";
  }
  // the design on this phone: its own pick (Settings > Look), else the house's (Setup)
  soMode() {
    const so = this.solarCfg(), m = SO_MODES.some((x) => x[0] === this.P.solar) ? this.P.solar : so ? so.mode : "";
    return m === "simple" && (this._no3d || this._no3s) ? "lines" : m; // a phone that can't show the house, or not smoothly
  }
  // kW now: battery + charging, grid + buying. A house without a "home use" sensor: worked out
  soNow(so) {
    const e = so.e, z = (v) => (v == null ? 0 : v), pv = this.kw(e.solar_power), n = parseFloat(e.battery_soc && this.st(e.battery_soc) ? this.st(e.battery_soc).state : "");
    let grid = this.kw(e.grid_power), bat = this.kw(e.battery_power), home = this.kw(e.home_power);
    if (grid != null && so.invGrid) grid = -grid;
    if (bat != null && so.invBat) bat = -bat;
    const online = this.soGrid(so);
    if (online === false && so.e.grid_power) grid = 0; // off is off, whatever a slow meter still says
    if (home == null && (pv != null || grid != null)) home = Math.max(0, z(pv) + z(grid) - z(bat));
    return { pv, grid, bat, home, online, soc: isFinite(n) ? Math.max(0, Math.min(100, n)) : null };
  }
  // is the grid there? true, false, or null: no sensor for it, or the sensor doesn't say
  soGrid(so) {
    const e = so.e.grid_online, s = e && this.st(e); if (!s) return null;
    const v = String(s.state).trim().toLowerCase(), u = String(s.attributes.unit_of_measurement || "").toLowerCase(), dc = s.attributes.device_class;
    if (!v || v === "unavailable" || v === "unknown" || v === "none") return null;
    let on;
    if (/^-?[\d.]+$/.test(v)) on = parseFloat(v) > (u === "v" ? 80 : u === "hz" ? 40 : 0); // the inverter's grid voltage or frequency
    else if (/^(on|off)$/.test(v)) on = (v === "on") !== (dc === "problem");
    else on = !/off|disconnect|not |no |fault|fail|out|lost|loss|absent|island|down|false|shed/.test(v);
    return on !== !!so.invOnline;
  }
  // the hour for the sky, with sunrise always at 5.5 and sunset at 19
  soHour() {
    const s = this.st("sun.sun"), a = (s && s.attributes) || {}, up = Date.parse(a.next_rising), dn = Date.parse(a.next_setting), now = Date.now(), D = 864e5, part = (x, y) => clamp((now - x) / (y - x), 0, 1);
    if (isFinite(up) && isFinite(dn)) return dn < up ? 5.5 + 13.5 * part(up - D, dn) : (19 + 10.5 * part(dn - D, up)) % 24;
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  }
  soSky() { const w = this.wxEnt(), s = w && this.st(w); return { k: (s && SKY[s.state]) || "partlycloudy", s: s && WXC[s.state] ? s : null }; }
  s3Html(so, mode) {
    const e = so.e, d = this.soNow(so), z = (v) => (v == null ? 0 : v), on = (v) => v != null && Math.abs(v) > 0.02;
    const f = (v) => (v == null ? "\u2013" : Math.abs(v) < 0.995 ? Math.round(Math.abs(v) * 1000) + " W" : Math.abs(v).toFixed(1) + " kW");
    const hasB = !!(e.battery_power || e.battery_soc), hasG = !!(e.grid_power || e.grid_online), hasP = !!e.solar_power, off = d.online === false;
    const sun = on(d.pv) && d.pv > 0, inn = on(d.bat) && d.bat > 0, out = on(d.bat) && d.bat < 0, buy = on(d.grid) && d.grid > 0, sell = on(d.grid) && d.grid < 0;
    const and = (l) => (l.length > 2 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l.join(" and "));
    let say = "";
    if (sun && (out || buy)) say = "The sun is helping, with " + and([].concat(out ? ["the battery"] : [], buy ? ["the grid"] : [])) + " doing the rest.";
    else if (sun) say = "The sun is running " + "the house" + (inn && sell ? ", charging the battery and selling " + f(d.grid) : inn ? " and charging the battery" : sell ? " and selling " + f(d.grid) : "") + ".";
    else if (out) say = "The battery is running the house" + (buy ? ", with help from the grid" : sell ? " and selling " + f(d.grid) : "") + ".";
    else if (buy) say = "The house is on the grid" + (inn ? ", which is charging the battery too" : "") + ".";
    if (off) say = "The grid is off." + (say ? " " + say : "");
    const big = f(sun || d.home == null ? d.pv : d.home).split(" ");
    const w = this.soSky(), t = w.s && w.s.attributes.temperature;
    let h = '<div class="s3">' + (mode === "simple" ? '<div class="s3v"><div class="s3w">One moment\u2026</div></div>' : this.s3Lines(d, { hasB, hasG, hasP, f, on }, w)) +
      '<div class="s3t' + (this.house.utilities.some((x) => this.st(x)) ? " up" : "") + '">' + (w.s ? (t != null ? "<b>" + Math.round(t) + "\u00b0</b>" : "") + "<small>" + esc(wxName(w.s.state)) + "</small>" : "") + "</div>" +
      '<div class="s3b"><div class="s3n">' + big[0] + (big[1] ? "<i>" + big[1] + " " + (sun || d.home == null ? "solar" : "used now") + "</i>" : "") + "</div>" + '<div class="s3y">' + say + "</div>";
    const row = (c, n, s, v, lit, bar) => '<div class="s3r' + (lit ? " on" : "") + '" style="--c:' + c + '"><u></u><div class="nm"><b>' + n + "</b><small>" + s + "</small>" + (bar == null ? "" : '<div class="br"><i style="width:' + Math.round(bar) + '%"></i></div>') + "</div><em>" + v + "</em></div>";
    if (hasP) h += row("#ffb648", "Solar", d.pv == null ? "Not answering" : sun ? "Making power" : "No sun now", f(d.pv), sun);
    if (hasP + hasB + hasG > 1) {
      const src = [].concat(sun ? ["solar"] : [], out ? ["battery"] : [], buy ? ["grid"] : []), to = ["home"].concat(inn ? ["battery"] : [], sell ? ["grid"] : []), s = and(src);
      h += row("#f1ede6", "Inverter", src.length ? s.charAt(0).toUpperCase() + s.slice(1) + " to " + and(to) : d.pv == null && d.bat == null && d.grid == null ? "Not answering" : "Resting", d.pv == null && d.bat == null && d.grid == null ? "\u2013" : f((sun ? d.pv : 0) + (out ? -d.bat : 0) + (buy ? d.grid : 0)), src.length > 0);
    }
    if (d.home != null) h += row("rgb(var(--accrgb))", "Home", "Using now", f(d.home), on(d.home));
    if (hasB) h += row("#6cc7f0", "Battery", (d.bat == null && d.soc == null ? "Not answering" : inn ? "Charging" : out ? "In use" : d.soc != null && d.soc > 98 ? "Full" : "Resting") + (on(d.bat) ? " \u00b7 " + f(d.bat) : ""), d.soc == null ? f(d.bat) : Math.round(d.soc) + "%", on(d.bat), d.soc);
    if (hasG && off) { const t = Date.parse((this.st(e.grid_online) || {}).last_changed); h += row("#ff6b5e", "Grid", "Offline" + (isFinite(t) ? " since " + new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }) : ""), "Off", true); }
    else if (hasG) h += row("#7fe0ae", "Grid", buy ? "Buying" : sell ? "Selling" : d.online ? "Online, not in use" : d.grid == null ? "Not answering" : "Not in use", e.grid_power ? f(d.grid) : d.online ? "On" : "\u2013", on(d.grid) || (!e.grid_power && d.online));
    const tot = [["solar_daily", "Solar made"], ["home_daily", "Home used"], ["grid_import_daily", "From the grid"], ["grid_export_daily", "Sold to the grid"]].filter((x) => e[x[0]]);
    if (tot.length) h += '<div class="s3h">Today</div><div class="s3d">' + tot.map((x) => { const v = this.kwh(e[x[0]]); return "<div><b>" + (v == null ? "\u2013" : v.toFixed(1)) + "<i>kWh</i></b><small>" + x[1] + "</small></div>"; }).join("") + "</div>";
    const hd = this.kwh(e.home_daily), gi = this.kwh(e.grid_import_daily);
    if (hd != null && gi != null && hd > 0.1) {
      const pc = clamp(Math.round(((hd - gi) / hd) * 100), 0, 100), C = 2 * Math.PI * 25;
      h += '<div class="s3f"><svg viewBox="0 0 58 58"><circle cx="29" cy="29" r="25" fill="none" stroke="rgba(241,237,230,.14)" stroke-width="1.5"/>' + (pc ? '<circle cx="29" cy="29" r="25" fill="none" stroke="#7fe0ae" stroke-width="2.5" stroke-linecap="round" transform="rotate(-90 29 29)" stroke-dasharray="' + ((C * pc) / 100).toFixed(1) + " " + C.toFixed(1) + '"/>' : "") + '<text x="29" y="34" text-anchor="middle" fill="#f1ede6" font-size="15">' + pc + "%</text></svg><div><b>Self-powered today</b><small>" + pc + "% of what the house used came from your own sun" + (hasB ? " and battery" : "") + ".</small></div></div>";
    }
    return h + "</div></div>";
  }
  // the same in fine gold lines: everything runs through the inverter on the house's wall
  s3Lines(d, o, w) {
    const f = o.f, on = o.on, hr = this.soHour(), p = (hr - 5.5) / 13.5, day = p >= 0 && p <= 1;
    const th = Math.PI * (1 - clamp(p, 0, 1)), sx = 180 + 158 * Math.cos(th), sy = 250 - 206 * Math.sin(th), wet = ["rainy", "pouring", "storm", "sleet"].indexOf(w.k) >= 0, cl = wet || ["cloudy", "partlycloudy", "lightning", "snowy", "fog"].indexOf(w.k) >= 0;
    const fl = (c, path, v, rev) => '<path class="wr" d="' + path + '"/>' + (on(v) ? '<path class="fl' + (rev ? " rev" : "") + '" stroke="' + c + '" d="' + path + '" style="animation-duration:' + (1.5 - Math.min(1, Math.abs(v) / 3)).toFixed(1) + 's"/>' : "");
    const lit = clamp(0.35 + (d.home || 0) * 0.3, 0.3, 1), lv = d.soc == null ? 60 : d.soc, dial = on(d.pv) && d.pv >= Math.max(-(d.bat || 0), d.grid || 0) ? "#ffb648" : on(d.bat) && -d.bat >= (d.grid || 0) ? "#6cc7f0" : "#7fe0ae";
    let s = '<div class="s3l"><svg viewBox="0 0 360 312" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="s3g"><stop offset="0" stop-color="#ffb648" stop-opacity=".55"/><stop offset="1" stop-color="#ffb648" stop-opacity="0"/></radialGradient></defs><path d="M22 250A158 206 0 0 1 338 250" class="ln" opacity=".32"/>';
    if (day) s += '<path d="M22 250A158 206 0 0 1 ' + sx.toFixed(1) + " " + sy.toFixed(1) + '" class="ln" stroke-width="1.6"/><g transform="translate(' + sx.toFixed(1) + " " + sy.toFixed(1) + ')" opacity="' + (wet || w.k === "cloudy" ? 0.35 : 1) + '"><circle r="34" fill="url(#s3g)"/><circle r="8" fill="#ffd28a"/></g>';
    if (cl) s += '<g class="cd ln" stroke="#c9d3da" opacity=".7"><path d="M132 92h62a15 15 0 0 0 1-30 22 22 0 0 0-41-9 17 17 0 0 0-26 13 13 13 0 0 0 4 26z" style="stroke:#c9d3da"/></g>';
    if (wet) s += [136, 152, 168, 184].map((x, i) => '<path class="rn" d="M' + x + " " + (100 + (i % 2) * 6) + "l-9 " + 46 + '" style="animation-delay:-' + i * 0.23 + 's"/>').join("");
    s += '<path d="M12 250H348" class="wr"/>';
    if (o.hasG) s += '<path class="ln" d="M42 250l12-66 12 66M36 200h36M40 214h28M48 220l14 14M60 220l-15 18M46 236l19 14"' + (d.online === false ? ' opacity=".45"' : "") + "/>" + (d.online == null ? "" : '<circle cx="54" cy="179" r="3.4" fill="' + (d.online ? "#5fe39a" : "#ff4a3d") + '"/>');
    s += '<path class="ln" d="M112 250v-34h108v34M104 216h124M128 216v-28h54v28M120 188h70M148 250v-20h14v20"/>' + (o.hasP ? '<path class="ln" style="stroke:#8fb4ec" d="M128 183l14-20h50l-14 20zM145 183l14-20M162 183l14-20M135 173h50"/>' : "") +
      '<g fill="#f4ac58" opacity="' + lit.toFixed(2) + '"><rect x="119" y="224" width="22" height="17"/><rect x="136" y="196" width="15" height="13"/><rect x="159" y="196" width="15" height="13"/></g>' +
      '<rect x="188" y="222" width="20" height="21" rx="2" fill="#17141a" class="ln" style="fill:#17141a"/><circle cx="198" cy="231" r="5" fill="none" stroke="' + dial + '" stroke-width="1.6"/>';
    if (o.hasP) s += fl("#ffb648", "M198 190V221", d.pv, false);
    if (o.hasG) s += fl("#7fe0ae", "M66 256H194V244", d.grid, d.grid < 0);
    if (o.hasB) s += fl("#6cc7f0", "M202 244V256H286", d.bat, d.bat < 0) + '<rect x="288" y="185" width="34" height="65" rx="3" class="ln"/><rect x="291" y="' + (188 + 59 * (1 - lv / 100)).toFixed(1) + '" width="28" height="' + ((59 * lv) / 100).toFixed(1) + '" fill="#6cc7f0" opacity=".85"/>';
    s += fl("#fff0d8", "M188 234H164", d.home, false);
    const cap = (x, a, b) => '<text class="cp" x="' + x + '" y="282">' + a + '</text><text class="sb" x="' + x + '" y="300">' + b + "</text>";
    if (o.hasG) s += d.online === false ? cap(54, "Off", "Grid") : cap(54, d.grid == null ? (d.online ? "On" : "\u2013") : f(d.grid), on(d.grid) ? (d.grid < 0 ? "Selling" : "Buying") : "Grid");
    s += cap(166, f(d.home), "Home");
    if (o.hasB) s += cap(305, d.soc == null ? f(d.bat) : Math.round(d.soc) + "%", on(d.bat) ? (d.bat > 0 ? "Charging" : "In use") : "Battery");
    return s + "</svg></div>";
  }
  // the 3D house: its canvas, and what it shows
  s3Mount(host) {
    const st = this._s3 || (this._s3 = { raf: 0 });
    st.host = host;
    if (!this._v3 && !this._v3l) {
      this._v3l = true;
      const q = "?v=" + VERSION, no = () => { this._v3l = false; this._no3d = true; if (this.page === "utilities") this._render(true); };
      Promise.all([import(BASE + "/three.module.min.js" + q), import(BASE + "/utilities-3d.js" + q), import(BASE + "/solar-3d.js" + q)]).then((m) => {
        const V = m[2].default(m[0], m[1].default), v = new V();
        v.el.addEventListener("webglcontextlost", () => { if (this._v3 !== v) return; this._v3 = null; this._v3n = (this._v3n || 0) + 1; v.el.remove(); if (this._v3n > 2) return no(); if (st.host && st.host.isConnected) this.s3Mount(st.host); });
        this._v3 = v; this._v3l = false; st.slow = 33; st.eased = 0; st.last = 0;
        this.s3Run();
      }).catch((e) => { console.warn("AR 4C Dash: the 3D house can't be shown here", e); no(); });
    }
    this.s3Run();
  }
  s3Run() {
    const st = this._s3;
    if (!st || st.raf) return;
    const step = (ts) => {
      st.raf = 0;
      if (!st.host || !st.host.isConnected || this.page !== "utilities") { st.last = 0; return; }
      st.raf = requestAnimationFrame(step);
      const v = this._v3, so = this.solarCfg();
      if (!v || !so || document.hidden || this.sheet) { st.last = 0; return; }
      if (st.last && ts - st.last < 29) return; // 30 pictures a second is plenty, and easy on the battery
      const dt = st.last ? ts - st.last : 33;
      st.last = ts;
      if (v.el.parentNode !== st.host) { st.host.innerHTML = ""; st.host.appendChild(v.el); st.tags = null; }
      const d = this.soNow(so), e = so.e;
      v.sol = { pv: Math.max(0, d.pv || 0), bat: d.bat || 0, grid: d.grid || 0, home: d.home || 0, soc: d.soc, online: d.online };
      v.set([{ kind: "villa", pv: !!e.solar_power, bat: !!(e.battery_power || e.battery_soc), grid: !!(e.grid_power || e.grid_online) }], false);
      const T = v.still ? 1 : ts / 1000; // "reduce motion" on the phone: nothing drifts, falls or flashes
      try { v.size(st.host.clientWidth, st.host.clientHeight); v.live(T, this.soHour(), this.soSky().k); v.draw(T, 0); this.s3Tags(st, v, d); } catch (er) { console.warn("AR 4C Dash: 3D house", er); this._no3s = true; this._render(true); return; }
      // a phone that can't keep up gives up detail, and in the end shows the gold lines
      if (this._keep3d) return;
      if (!st.eased) st.eased = ts + 2000; // the first moments are always slow
      if (ts < st.eased) return;
      st.slow = st.slow * 0.96 + Math.min(200, dt) * 0.04;
      if (st.slow > 62) { st.eased = ts + 2500; st.slow = 33; if (!v.lighter()) { this._no3s = true; this._render(true); } }
    };
    st.raf = requestAnimationFrame(step);
  }
  // the live values on the picture itself: by the panels, on the grid's and the battery's line, on the house
  s3Tags(st, v, d) {
    if (!st.tags) {
      st.tags = {};
      [["pv", "#ffb648"], ["grid", "#7fe0ae"], ["bat", "#6cc7f0"], ["home", "rgb(var(--accrgb))"]].forEach((x) => { const e = document.createElement("div"); e.className = "s3g"; e.innerHTML = "<i></i><span></span>"; e.style.setProperty("--c", x[1]); st.host.appendChild(e); st.tags[x[0]] = e; });
    }
    const W = st.host.clientWidth;
    v.labels().forEach((l) => {
      const e = st.tags[l.k], n = d[l.k], off = l.k === "grid" && d.online === false, show = off || (n != null && Math.abs(n) > 0.02);
      const tx = off ? "Grid off" : !show ? "" : Math.abs(n) < 0.995 ? Math.round(Math.abs(n) * 1000) + " W" : Math.abs(n).toFixed(1) + " kW";
      e.style.opacity = show ? 1 : 0;
      if (l.k === "grid") e.style.setProperty("--c", off ? "#ff5a4d" : "#7fe0ae");
      if (tx && e.__t !== tx) { e.lastChild.textContent = e.__t = tx; e.__w = e.offsetWidth; }
      const w = e.__w || 70;
      e.style.transform = "translate(" + clamp(l.x - w / 2, 6, W - w - 6).toFixed(1) + "px," + (l.y - 13).toFixed(1) + "px)";
    });
  }
  // the Energy Flow Card (HACS), kept alive across redraws and fed this dash's entities
  efcMount() {
    const so = this.solarCfg(), host = this.shadowRoot.querySelector(".efc-host");
    if (!so || this.soMode() !== "card" || !host) return;
    if (!customElements.get("energy-flow-card")) {
      if (this.efc === undefined) {
        this.efc = null;
        const done = () => { this.efc = customElements.get("energy-flow-card") ? true : false; this._render(true); };
        this._hass.callWS({ type: "lovelace/resources" }).then((rs) => {
          const r = (rs || []).filter((x) => /energy-flow-card(\.js)?(\?|$)/.test(x.url || ""))[0];
          if (!r) return done();
          // a script tag, as Home Assistant loads dashboard resources (the card finds its icons from it)
          const sc = document.createElement("script");
          sc.type = "module"; sc.src = r.url; sc.onerror = done;
          document.head.appendChild(sc);
          customElements.whenDefined("energy-flow-card").then(done);
          setTimeout(() => { if (this.efc === null) done(); }, 15000);
        }).catch(done);
      }
      return;
    }
    const cfg = Object.assign({ type: "custom:energy-flow-card", inverter_preset: so.preset || "default", theme_mode: "dark", sun_entity: "sun.sun", show_totals: false, compact: true }, so.e);
    delete cfg.grid_online;
    if (this.conf.weather) cfg.weather_entity = this.conf.weather;
    if (so.invGrid) cfg.invert_grid_sign = true;
    if (so.invBat) cfg.invert_battery_sign = true;
    const key = JSON.stringify(cfg);
    if (!this.efcEl || this.efcKey !== key) { this.efcEl = document.createElement("energy-flow-card"); this.efcEl.setConfig(cfg); this.efcKey = key; }
    this.efcEl.hass = this._hass;
    if (this.efcEl.parentNode !== host) host.appendChild(this.efcEl);
  }

  // ---- who's home (home screen) ------------------------------------------------------
  // ---- under the settings corner: temperature, sunrise / sunset, motion ------------
  statusHtml() {
    const c = (this.conf && this.conf.status) || {};
    let h = "", row = "";
    if (c.temp) {
      const s = this.st(c.temp);
      let v = s ? (domain(c.temp) === "weather" ? s.attributes.temperature : domain(c.temp) === "climate" ? s.attributes.current_temperature : s.state) : null;
      // a humidity sensor shows as % with a droplet; anything else as degrees
      const hum = s && domain(c.temp) === "sensor" && (s.attributes.device_class === "humidity" || s.attributes.unit_of_measurement === "%");
      if (v != null && !isNaN(parseFloat(v))) row += '<div class="sti">' + (hum ? DROP : line("climate")) + "<b>" + Math.round(parseFloat(v) * 10) / 10 + (hum ? "%" : "\u00b0") + "</b></div>";
    }
    if (c.sun) {
      const s = this.st("sun.sun"), t = (x) => (x ? new Date(x).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }) : "\u2013");
      if (s) row += '<div class="sti sun"><span>' + SUNUP + t(s.attributes.next_rising) + "</span><span>" + SUNDN + t(s.attributes.next_setting) + "</span></div>";
    }
    h += row;
    if (c.motion) {
      // only while something moves: which room (by its presence sensor)
      const rooms = (this.rooms || []).filter((r) => !r.whole && (r.presence || []).some((e) => { const x = this.st(e); return x && (x.state === "on" || x.state === "detected" || x.state === "home"); }));
      rooms.forEach((r) => (h += '<div class="sti mot"><i></i><span>' + esc(r.name) + "</span></div>"));
    }
    const z = Math.max(1, Math.min(1.5, Number((this.conf && this.conf.statusScale) || 1)));
    return h ? '<div class="stat"><div class="stz" style="zoom:' + z + '">' + h + "</div></div>" : "";
  }
  // the home buttons' look, shared by every phone (a phone's own older choice until one is set)
  look() { return this.conf && this.conf.look ? this.conf.look : this.P.look === "bare" ? "bare" : "rings"; }
  peopleOn() { const p = this.conf && this.conf.people; return !!(p && p.on && Array.isArray(p.list) && p.list.length); }
  peopleHtml() {
    if (!this.peopleOn()) return "";
    let h = '<div class="ppl">';
    this.conf.people.list.forEach((e) => {
      const s = this.st(e); if (!s) return;
      // people show their first name; a phone (device tracker) its own name
      const home = s.state === "home", nm = domain(e) === "person" ? this.name(e).split(" ")[0] : this.name(e);
      const zone = home ? "Home" : s.state === "not_home" ? "Away" : s.state === "unknown" || s.state === "unavailable" ? "\u2013" : (this.st("zone." + s.state) ? this.name("zone." + s.state) : s.state.replace(/_/g, " "));
      const pic = s.attributes.entity_picture;
      const av = pic ? '<img alt="" src="' + esc(this._hass.hassUrl ? this._hass.hassUrl(pic) : pic) + '">' : "<span>" + esc(nm.slice(0, 1).toUpperCase()) + "</span>";
      h += '<div class="pp' + (home ? " home" : "") + '"><div class="av">' + av + "<i></i></div><b>" + esc(nm) + "</b><small>" + esc(zone) + "</small></div>";
    });
    return h + "</div>";
  }

  // ---- sheets: rooms + settings ---------------------------------------------------
  // ---- weather: now, the next hours and the next days (Home Assistant's forecasts, kept live while open) ----
  wxStart() {
    const e = this.wxEnt(); if (!e) return;
    this.wxStop();
    const f = (this.wxf = { e, daily: null, hourly: null, subs: [] });
    ["daily", "hourly"].forEach((k) => {
      const p = this._hass.connection.subscribeMessage((m) => { if (this.wxf !== f) return; f[k] = (m && m.forecast) || []; if (this.sheet === "weather") this._render(true); }, { type: "weather/subscribe_forecast", entity_id: e, forecast_type: k });
      p.catch(() => { if (this.wxf !== f) return; f[k] = f[k] || []; if (this.sheet === "weather") this._render(true); });
      f.subs.push(p);
    });
  }
  wxStop() { const f = this.wxf; if (!f) return; this.wxf = null; f.subs.forEach((p) => p.then((u) => u && u()).catch(() => {})); }
  wxSheet() {
    const e = this.wxEnt(), s = e && this.st(e), f = this.wxf || {};
    const close = '<div class="ib" data-act="close">' + line("x") + "</div>";
    if (!s) return '<div class="sheet wxsh"><div class="shh"><b>Weather</b>' + close + '</div><div class="shb"><div class="empty">No weather set up.</div></div></div>';
    const a = s.attributes, tu = a.temperature_unit || "\u00b0", wu = a.wind_speed_unit || "";
    const dg = (v) => (v == null || isNaN(Number(v)) ? "\u2013" : Math.round(Number(v)) + "\u00b0");
    const daily = (f.daily || (Array.isArray(a.forecast) ? a.forecast : [])) || [], hourly = f.hourly || [];
    const d0 = daily[0] || {}, h0 = hourly[0] || {};
    const rain = h0.precipitation_probability != null ? h0.precipitation_probability : d0.precipitation_probability;
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const bear = a.wind_bearing != null && !isNaN(Number(a.wind_bearing)) ? dirs[Math.round(Number(a.wind_bearing) / 45) % 8] : typeof a.wind_bearing === "string" ? a.wind_bearing : "";
    let h = '<div class="wxnow">' + wxPic(s.state, 72) + '<div class="big">' + (a.temperature != null ? Math.round(a.temperature) : "\u2013") + "<sup>" + esc(tu.indexOf("F") >= 0 ? "\u00b0F" : "\u00b0") + "</sup></div><div><b>" + esc(wxName(s.state)) + "</b>" +
      (a.apparent_temperature != null ? "<small>Feels like " + dg(a.apparent_temperature) + "</small>" : "") + (d0.temperature != null ? "<small>H " + dg(d0.temperature) + (d0.templow != null ? " \u00b7 L " + dg(d0.templow) : "") + "</small>" : "") + "</div></div>";
    const st = [];
    if (rain != null) st.push(["Rain", Math.round(rain) + "%", ""]);
    if (a.humidity != null) st.push(["Humidity", Math.round(a.humidity) + "%", ""]);
    if (a.wind_speed != null) st.push(["Wind", Math.round(a.wind_speed), esc(wu) + (bear ? " " + esc(bear) : "")]);
    if (st.length) h += '<div class="wxst">' + st.map((x) => "<div><small>" + x[0] + "</small><b>" + x[1] + (x[2] ? "<em>" + x[2] + "</em>" : "") + "</b></div>").join("") + "</div>";
    const hm = (t) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
    if (hourly.length) h += '<div class="wxlbl">Next hours</div><div class="wxhr">' + hourly.slice(0, 12).map((x, i) => '<div class="' + (i ? "" : "n") + '">' + (i ? hm(x.datetime) : "Now") + wxPic(x.condition, 26) + "<b>" + dg(x.temperature) + "</b><i>" + (x.precipitation_probability >= 20 ? Math.round(x.precipitation_probability) + "%" : "") + "</i></div>").join("") + "</div>";
    else if (f.hourly === null && this.wxf) h += '<div class="wxlbl">Next hours</div><div class="hint" style="text-align:left;padding:2px 4px">Loading\u2026</div>';
    const days = daily.slice(0, 7);
    if (days.length) {
      const lows = days.map((x) => (x.templow != null ? Number(x.templow) : Number(x.temperature))), highs = days.map((x) => Number(x.temperature));
      const mn = Math.min.apply(null, lows), mx = Math.max.apply(null, highs), sp = Math.max(1, mx - mn);
      const today = new Date().toDateString();
      h += '<div class="wxlbl">Next ' + days.length + ' days</div><div class="wxdl">' + days.map((x, i) => {
        const dt = new Date(x.datetime), lo = x.templow != null ? Number(x.templow) : Number(x.temperature), hi = Number(x.temperature);
        const nm = dt.toDateString() === today ? "Today" : dt.toLocaleDateString([], { weekday: "short" });
        return '<div class="wxd"><span class="dn">' + esc(nm) + "</span>" + wxPic(x.condition, 24) + '<span class="rp">' + (x.precipitation_probability >= 20 ? Math.round(x.precipitation_probability) + "%" : "") + '</span><span class="lo">' + (x.templow != null ? dg(lo) : "") + '</span><span class="tb"><i style="left:' + Math.round(((lo - mn) / sp) * 100) + "%;right:" + Math.round(((mx - hi) / sp) * 100) + '%"></i></span><span class="hi">' + dg(hi) + "</span></div>";
      }).join("") + "</div>";
    } else if (f.daily === null && this.wxf) h += '<div class="wxlbl">Next days</div><div class="hint" style="text-align:left;padding:2px 4px">Loading\u2026</div>';
    else if (!hourly.length) h += '<div class="hint" style="text-align:left;padding:6px 4px">This weather service doesn\u2019t give a forecast.</div>';
    return '<div class="sheet wxsh"><div class="shh"><b>Weather</b>' + close + '</div><div class="shb">' + h + "</div></div>";
  }
  sheetHtml() {
    if (this.sheet === "weather") return this.wxSheet();
    if (this.sheet === "r-timer" && this.tdraft) return this.timerSheet();
    if (this.sheet === "r-scene" && this.sdraft) return this.sceneSheet();
    if (this.sheet === "rooms") return this.roomsSheet();
    if (this.sheet === "lscenes") return this.lScenes();
    if (this.sheet === "rooms-old") {
      let h = "";
      this.rooms.forEach((r, i) => {
        if (r.hid) return;
        const n = r.lights.filter((e) => this.isOn(e)).length;
        h += '<div class="rm' + (i === this.ri ? " on" : "") + '" data-act="room" data-v="' + i + '"><b>' + esc(r.name) + "</b><small>" + (r.lights.length ? (n ? n + " on" : "Lights off") : "") + "</small></div>";
      });
      return '<div class="sheet"><div class="shh"><b>Rooms</b><div class="ib" data-act="close">' + line("x") + '</div></div><div class="shb">' + h + "</div></div>";
    }
    // the gear opens Look only; 12 quick taps just left of the close cross unlock Icons and Setup
    const tab = this.setOpen ? this.setTab || "look" : "look";
    let h = this.setOpen ? '<div class="chips" style="padding:0 4px 4px"><div class="chip' + (tab === "look" ? " on" : "") + '" data-act="stab" data-v="look">Look</div><div class="chip' + (tab === "icons" ? " on" : "") + '" data-act="stab" data-v="icons">Icons</div>' + (this.admin ? '<div class="chip' + (tab === "setup" ? " on" : "") + '" data-act="stab" data-v="setup">Setup</div>' : "") + "</div>" : "";
    if (tab === "setup" && this.admin) return '<div class="sheet">' + this.setHead() + '<div class="shb">' + h + this.setupHtml() + "</div>" + (this.pick ? this.pickHtml() : "") + (this.logoPick ? this.logoPickHtml() : "") + "</div>";
    if (tab === "icons") {
      h += '<div class="hint" style="text-align:left;padding:4px 4px 2px">An icon you change here changes on every phone.</div>';
      // the Utilities 3D slider's sections come after the home buttons
      const usl = this.uMode() === "icons" ? this.uSecs() : [];
      const ug = {}; (usl.length > 1 ? usl : []).forEach((g) => (ug["u_" + g.k] = g));
      this.cats(true).concat(Object.keys(ug)).forEach((k) => {
        const mine = this.conf && this.conf.icons && this.conf.icons[k];
        const sec = ug[k];
        h += '<div class="it' + (this.icOpen === k ? " open" : "") + '"><div class="ih" data-act="icopen" data-v="' + k + '"><span class="now">' + (sec ? this.uIcon(sec) : this.icon(k)) + "</span><b>" + (sec ? "Utilities: " + sec.title : TITLES[k]) + "</b><small>" + (mine ? "Changed" : "As set up") + "</small></div>";
        if (this.icOpen === k) {
          const cat = this.icCat || (sec ? "Utilities" : IC_FOR[k]) || "all";
          h += '<div class="cats">';
          [["all", "All"]].concat(IC_CATS.map((c) => [c, c])).forEach((c) => (h += '<div class="chip' + (c[0] === cat ? " on" : "") + '" data-act="iccat" data-v="' + esc(c[0]) + '">' + esc(c[1]) + "</div>"));
          h += '</div><div class="ig">';
          const tile = (v, html, l) => (h += '<div class="tile' + ((mine || "") === v ? " on" : "") + '" data-act="icpick" data-k="' + k + '" data-v="' + esc(v) + '"><i>' + html + "</i><span>" + esc(l) + "</span></div>");
          if (sec) tile("", '<img alt="" src="' + esc(libSrc(sec.def)) + '">', "As set up");
          else { tile("", this.instIcon(k), "As set up"); tile("line", line(k), "Line"); }
          h += '<label class="tile up"><i>' + line("plus") + '</i><span>Upload</span><input type="file" accept="image/*" data-in="iconfile" data-k="' + k + '" hidden></label>';
          (this.up.icon || []).forEach((u) => (h += '<div class="tile' + ((mine || "") === u ? " on" : "") + '" data-act="icpick" data-k="' + k + '" data-v="' + esc(u) + '"><i><img alt="" src="' + esc(u) + '"></i><span>Yours</span><b class="tdel" data-act="up-del" data-kind="icon" data-v="' + esc(u) + '">' + line("x") + "</b></div>"));
          this.media.icons.forEach((m) => tile("media:" + m.id, '<img alt="" src="' + esc(m.url) + '">', m.name || "Uploaded"));
          (cat === "all" ? IC_CATS : [cat]).forEach((c) => {
            const names = Object.keys(LIB || {}).filter((n) => LIB[n].c === c);
            if (!names.length) return;
            h += '<div class="gh">' + esc(c) + "</div>";
            names.forEach((n) => tile("lib:" + n, '<img alt="" src="' + esc(libSrc(n)) + '">', LIB[n].n || n));
          });
          h += "</div>";
        }
        h += "</div>";
      });
    } else {
      h += '<div class="setrow"><span class="lbl">Buttons</span><div class="chip' + (this.look() !== "bare" ? " on" : "") + '" data-act="look" data-v="rings">Rings</div><div class="chip' + (this.look() === "bare" ? " on" : "") + '" data-act="look" data-v="bare">Icons only</div></div>';
      {
        const mOn = !(this.conf && this.conf.haMenu === false);
        h += '<div class="setrow" style="flex-wrap:wrap"><span class="lbl">Home Assistant menu</span><div class="chip' + (mOn ? " on" : "") + '" data-act="hamenu" data-v="1">Show</div><div class="chip' + (mOn ? "" : " on") + '" data-act="hamenu" data-v="0">Hide</div>' +
          '<div class="hint" style="text-align:left;padding:2px 0 0;width:100%">' + (mOn ? "The \u2630 button top left opens Home Assistant\u2019s sidebar." : "The \u2630 button is hidden and swiping doesn\u2019t open the sidebar. Press and hold the strip above the room name (top left) for 3 seconds to open Home Assistant\u2019s sidebar.") + "</div></div>";
      }
      const st = (this.conf && this.conf.status) || {};
      if (st.temp || st.sun || st.motion) {
        const z = Math.round(Math.max(1, Math.min(1.5, Number(this.conf.statusScale || 1))) * 100);
        h += '<div class="setrow" style="flex-wrap:wrap"><span class="lbl">Top right size</span><span class="lbl" data-zv style="margin-left:auto">' + z + '%</span><input type="range" class="rng" data-in="ssize" min="100" max="150" step="5" value="' + z + '"></div>';
      }
      if (this.house.utilities.length) {
        const hm = uPage(this.conf && this.conf.utilPage) || "list", mine = uPage(this.P.util);
        h += '<div class="setrow" style="flex-wrap:wrap"><span class="lbl">Utilities page</span><div class="chip' + (mine ? "" : " on") + '" data-act="u-look" data-v="">As set up</div>' + U_MODES.map((x) => '<div class="chip' + (mine === x[0] ? " on" : "") + '" data-act="u-look" data-v="' + x[0] + '">' + x[1] + "</div>").join("") +
          '<div class="hint" style="text-align:left;padding:2px 0 0;width:100%">' + U_MODES.filter((x) => x[0] === (mine || hm))[0][2] + ". " + (mine ? "Only on your phone." : "Set up as: " + U_MODES.filter((x) => x[0] === hm)[0][1] + ".") + "</div></div>";
      }
      if (this.solarCfg()) {
        const mine = SO_MODES.filter((x) => x[0] === this.P.solar)[0], hs = this.solarCfg().mode, hn = SO_MODES.filter((x) => x[0] === hs)[0];
        h += '<div class="setrow" style="flex-wrap:wrap"><span class="lbl">Solar page</span><div class="chip' + (mine ? "" : " on") + '" data-act="so-look" data-v="">As set up</div>' + SO_MODES.map((x) => '<div class="chip' + (mine === x ? " on" : "") + '" data-act="so-look" data-v="' + x[0] + '">' + x[1] + "</div>").join("") +
          '<div class="hint" style="text-align:left;padding:2px 0 0;width:100%">' + (mine ? mine[2] + ". Only on your phone." : "Set up as: " + (hn ? hn[1] : "Energy Flow Card") + ".") + "</div></div>";
      }
      if (this.admin && this.setOpen) h += this.brandSetupHtml();
      h += '<div class="lbl" style="padding:6px 4px">Background</div><div class="bgs">';
      const bt = (v, img, l) => (h += '<div class="bgt' + ((this.P.bg || "") === v ? " on" : "") + '" data-act="bg" data-v="' + esc(v) + '"><i style="background-image:url(&quot;' + esc(img) + '&quot;)"></i><small>' + esc(l) + "</small></div>");
      bt("", this.url(this.room().image) || this.url(this.rc.houseImage) || BASE + "/backgrounds/thumbs/villa.jpg?v=" + VERSION, "As set up");
      h += '<label class="bgt up"><i>' + line("plus") + '</i><small>Upload photo</small><input type="file" accept="image/*" data-in="bgfile" hidden></label>';
      (this.up.bg || []).forEach((u) => (h += '<div class="bgt' + ((this.P.bg || "") === u ? " on" : "") + '" data-act="bg" data-v="' + esc(u) + '"><i style="background-image:url(&quot;' + esc(u) + '&quot;)"></i><small>Yours</small><b class="tdel" data-act="up-del" data-kind="bg" data-v="' + esc(u) + '">' + line("x") + "</b></div>"));
      this.media.backgrounds.forEach((m) => bt("media:" + m.id, m.url, m.name || "Uploaded"));
      Object.keys(PRESETS).forEach((k) => bt("preset:" + k, BASE + "/backgrounds/thumbs/" + PRESETS[k] + "?v=" + VERSION, BG_NAMES[k] || k));
      h += "</div>";
    }
    return '<div class="sheet">' + this.setHead() + '<div class="shb">' + h + "</div>" + (this.logoUp ? '<div class="pick">' + this.upHtml() + "</div>" : "") + "</div>";
  }
  setHead() {
    return '<div class="shh"><b>Settings</b><div class="shx"><div class="ib hid" data-act="stap"></div><div class="ib" data-act="close">' + line("x") + "</div></div></div>";
  }
  upList(kind) {
    return this._hass.callWS({ type: "ar_4c_dash/logo", op: "list", kind }).then((r) => { this.up[kind] = (r && r.logos) || []; this._render(true); }).catch(() => {});
  }
  bgFile(f) {
    if (!f) return;
    const img = new Image(), u = URL.createObjectURL(f);
    img.onload = () => {
      // a photo for the background: shrunk for phones, sent as JPEG
      const k = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      this._toast("Uploading\u2026");
      this._hass.callWS({ type: "ar_4c_dash/logo", op: "upload", kind: "bg", data: c.toDataURL("image/jpeg", 0.86) }).then((r) => {
        this.P.bg = r.url; this._save(); this.upList("bg"); this._toast("Background set");
      }).catch((er) => this._toast(er && er.message ? er.message : "Couldn't upload the photo"));
    };
    img.onerror = () => { URL.revokeObjectURL(u); this._toast("That picture can't be opened"); };
    img.src = u;
  }

  // ---- Setup (admins): rooms and what is in them, saved for everyone ----------------
  draftStart() {
    this.draft = JSON.parse(JSON.stringify(this.conf || { rooms: [] }));
    if (!Array.isArray(this.draft.rooms)) this.draft.rooms = [];
    this.dirty = false;
    this.sOpen = this.draft.rooms.length ? 0 : null;
    this.pick = null;
    // AR NSPanel Pro installed? then its panels can be copied from (optional)
    this.nsp = null;
    this._hass.callWS({ type: "ar_nspanel_pro/list" }).then((l) => { this.nsp = (l && l.panels) || []; this._render(true); }).catch(() => {});
  }
  chipsFor(arr, where) {
    let h = '<div class="wrapc" style="justify-content:flex-start">';
    const cf = /:climate$/.test(where);
    (arr || []).forEach((e, i) => (h += '<div class="chip" data-act="s-rm" data-w="' + where + '" data-v="' + i + '">' + (cf && domain(e) !== "climate" ? line("fan") : "") + esc(this.st(e) ? this.name(e) : e) + line("x") + "</div>"));
    h += '<div class="chip" style="border-style:dashed" data-act="s-pick" data-w="' + where + '">' + line("plus") + "Add</div></div>";
    return h;
  }
  // the screens and the part that runs in Home Assistant must be the same version, or what's new isn't saved
  srvNote() {
    if (this.srv === undefined || this.srv === VERSION) return "";
    const n = (v) => String(v).split(".").reduce((a, x) => a * 1000 + (parseInt(x, 10) || 0), 0), newer = this.srv && n(this.srv) > n(VERSION);
    return '<div class="card" style="gap:6px;margin-bottom:14px;border-color:rgba(var(--accrgb),.55)"><b style="font-weight:500">' + (newer ? "This phone has an older 4C Dash" : "Restart Home Assistant") + '</b><div class="hint" style="text-align:left;padding:0">' +
      (newer ? "Home Assistant runs " + esc(this.srv) + ", this phone still shows " + VERSION + ". Close the app and open it again."
        : "The screens are version " + VERSION + ", but Home Assistant still runs " + (this.srv ? esc(this.srv) : "an older one") + ", so new settings can't be saved yet. If this is still here after a restart, a file is missing: install the full " + VERSION + " zip and restart again.") + "</div></div>";
  }
  setupHtml() {
    if (!this.draft) this.draftStart();
    const d = this.draft;
    let h = this.srvNote() + this.homesSetupHtml() + this.accessHtml() + '<div class="lbl" style="padding:18px 4px 2px">Rooms' + (this.multiHome() ? " in " + esc(this.hm.name) : "") + "</div>";
    d.rooms.forEach((rm, i) => {
      const n = SETUP_CATS.reduce((t, c) => t + ((rm[c[0]] || []).length), 0);
      h += '<div class="it' + (this.sOpen === i ? " open" : "") + '"><div class="ih" data-act="s-open" data-v="' + i + '"><span class="now">' + line(rm.whole ? "rooms" : "home") + "</span><b>" + esc(rm.name || "Room " + (i + 1)) + "</b><small>" + (rm.whole ? "All rooms" : n + (n === 1 ? " device" : " devices") + ((rm.sources || []).length ? " \u00b7 " + rm.sources.length + " to watch" : "")) + "</small></div>";
      if (this.sOpen === i) {
        h += '<div class="sbody"><input class="inp" data-in="name" data-v="' + i + '" value="' + esc(rm.name || "") + '" placeholder="Room name" maxlength="40">';
        if (rm.whole) h += '<div class="hint" style="text-align:left;padding:0">Everything from every room: the lights, speakers and TVs. Move it to where you want it in the list.</div><div class="lbl">Whole-house scenes</div><div class="hint" style="text-align:left;padding:0">Shown on the home screen, and on Scenes and Lights in every room.</div>' + this.chipsFor(rm.scenes, i + ":scenes");
        const lOn = typeof rm.listen === "boolean" ? rm.listen : rm.whole || list(rm.music).length > 0;
        h += '<div class="lbl">Listen in this room</div><div class="wrapc" style="justify-content:flex-start"><div class="chip' + (lOn ? " on" : "") + '" data-act="s-listen" data-v="' + i + '" data-on="1">On</div><div class="chip' + (lOn ? "" : " on") + '" data-act="s-listen" data-v="' + i + '" data-on="0">Off</div></div>';
        if (!rm.whole && lOn && (this.li || {}).spotify) {
          // this room's Spotify speaker: found by name, or chosen here
          const sp = this.spot(); if (!sp.loaded && !this._spSetupAsk) { this._spSetupAsk = true; sp.refresh(); }
          const c = rm.spotify, picked = c && typeof c === "object" ? c : null;
          const tmp = Object.assign({}, rm, { name: rm.name || "", music: list(rm.music), spotify: undefined }), auto = c ? null : this.spRoomDev(tmp);
          h += '<div class="lbl">Spotify speaker</div><div class="hint" style="text-align:left;padding:0">Listen in this room plays Spotify on this amp. Automatic finds the one whose name matches the room or its speaker.</div><div class="wrapc" style="justify-content:flex-start">';
          h += '<div class="chip' + (!c ? " on" : "") + '" data-act="s-spot" data-v="' + i + '" data-k="auto">Automatic' + (auto ? " \u00b7 " + esc(this.spName(auto)) : "") + "</div>";
          const devs = sp.devices.filter((d) => !/smartphone|computer/i.test(d.type || ""));
          if (picked && !devs.some((d) => d.id === picked.id)) h += '<div class="chip on" data-act="s-spot" data-v="' + i + '" data-k="' + esc(picked.id) + '" data-n="' + esc(picked.name || "") + '">' + esc(picked.name || "Chosen speaker") + " (asleep)</div>";
          devs.forEach((d) => (h += '<div class="chip' + (picked && picked.id === d.id ? " on" : "") + '" data-act="s-spot" data-v="' + i + '" data-k="' + esc(d.id) + '" data-n="' + esc(d.name || "") + '">' + esc(this.spName(d)) + "</div>"));
          h += '<div class="chip' + (c === "none" ? " on" : "") + '" data-act="s-spot" data-v="' + i + '" data-k="none">No Spotify here</div></div>';
          if (sp.loaded && !devs.length) h += '<div class="hint" style="text-align:left;padding:0">No Spotify speakers awake right now: turn the amps on to pick one.</div>';
        }
        if (!rm.whole) {
          SETUP_CATS.forEach((c) => (h += '<div class="lbl">' + c[1] + "</div>" + this.chipsFor(rm[c[0]], i + ":" + c[0])));
          h += this.sourcesHtml(rm, i);
        }
        h += '<div class="wrapc" style="justify-content:flex-start;margin-top:6px">' + (i > 0 ? '<div class="chip" data-act="s-mv" data-v="' + i + '" data-d="-1">' + line("up") + "Move up</div>" : "") + (i < d.rooms.length - 1 ? '<div class="chip" data-act="s-mv" data-v="' + i + '" data-d="1">' + line("down") + "Move down</div>" : "") + '<div class="chip" data-act="s-del" data-v="' + i + '" style="color:#ff9a8a">' + (this.delArm === i ? "Tap again to delete" : "Delete room") + "</div></div></div>";
      }
      h += "</div>";
    });
    h += '<div class="wrapc" style="justify-content:flex-start;margin-top:10px"><div class="chip" style="border-style:dashed" data-act="s-add">' + line("plus") + "Add room</div>" + (d.rooms.some((x) => x.whole) ? "" : '<div class="chip" style="border-style:dashed" data-act="s-whole">' + line("plus") + "Add Whole House</div>") + "</div>";
    {
      // where Listen's music comes from: Home Assistant's own integrations hold the logins
      const li = this.li || {}, n = (li.maPlayers || []).length;
      h += '<div class="lbl" style="padding:18px 4px 6px">Music</div><div class="card" style="background:transparent;padding:12px;gap:10px">';
      h += '<div class="srow"><div><b style="font-weight:500">Music Assistant</b><div class="hint" style="text-align:left;padding:0">' + (li.ma ? "Linked through Home Assistant \u00b7 " + n + (n === 1 ? " speaker" : " speakers") : "Not linked yet: add the Music Assistant integration in Home Assistant with your Music Assistant server address and login.") + '</div></div><div class="chip" data-act="s-goto" data-v="' + (li.ma ? "/config/integrations/integration/music_assistant" : "/config/integrations/dashboard/add?domain=music_assistant") + '">' + (li.ma ? "Open" : "Link") + "</div></div>";
      h += '<div class="srow"><div><b style="font-weight:500">Spotify</b><div class="hint" style="text-align:left;padding:0">' + (li.spotify ? "Linked through Home Assistant (Spotify or SpotifyPlus)" : "Not linked yet: add Spotify (or SpotifyPlus from HACS) in Home Assistant and sign in.") + '</div></div><div class="chip" data-act="s-goto" data-v="' + (li.spotify ? "/config/integrations/integration/spotify" : "/config/integrations/dashboard/add?domain=spotify") + '">' + (li.spotify ? "Open" : "Link") + "</div></div></div>";
    }
    if (this.li && this.li.ma && this.li.spotify) h += '<div class="lbl" style="padding:18px 4px 6px">Listen opens on</div><div class="wrapc" style="justify-content:flex-start"><div class="chip' + (d.listenStart !== "spotify" ? " on" : "") + '" data-act="s-lstart" data-v="ma">Music Assistant</div><div class="chip' + (d.listenStart === "spotify" ? " on" : "") + '" data-act="s-lstart" data-v="spotify">Spotify</div></div>';
    h += '<div class="lbl" style="padding:18px 4px 2px">Whole home</div><div class="card" style="background:transparent;padding:12px">';
    HOUSE_CATS.forEach((c) => {
      h += '<div class="lbl">' + c[1] + "</div>" + this.chipsFor(d[c[0]], "h:" + c[0]);
      if (c[0] === "utilities" && d.rooms.some((x) => x.whole)) {
        h += '<div class="srow"><div><b style="font-weight:500">Show in every room</b><div class="hint" style="text-align:left;padding:0">' + (d.utilRooms ? "On: Utilities is a button in every room" : "Off: Utilities only shows on Whole House") + '</div></div><div class="sw' + (d.utilRooms ? " on" : "") + '" data-act="u-rooms"></div></div>';
      }
      if (c[0] === "utilities" && (d.utilities || []).length) {
        const um = uPage(d.utilPage) || "list";
        h += '<div class="srow" style="flex-wrap:wrap;justify-content:flex-start"><b style="font-weight:500;flex:1 1 100%">Utilities page</b>' + U_MODES.map((x) => '<div class="chip' + (um === x[0] ? " on" : "") + '" data-act="u-page" data-v="' + x[0] + '">' + x[1] + "</div>").join("") + "</div>";
        h += '<div class="hint" style="text-align:left;padding:0">' + U_MODES.filter((x) => x[0] === um)[0][2] + ". Each phone can pick its own in Settings &gt; Look." + (um === "icons" ? " The icons: Settings &gt; Icons (pick one or upload your own)." : "") + "</div>";
        h += '<div class="hint" style="text-align:left;padding:6px 0 0">Put each one in its section, for the 3D designs:</div>';
        d.utilities.forEach((e) => { const g = this.uSecOf(e, d.utilGroups); h += '<div class="srow" style="flex-wrap:wrap"><small style="flex:1 1 100%">' + esc(this.name(e)) + "</small>" + U_SECT.map((x) => '<div class="chip' + (g === x[0] ? " on" : "") + '" data-act="u-sec" data-e="' + esc(e) + '" data-v="' + x[0] + '">' + x[1] + "</div>").join("") + "</div>";
          if (g === "geyser" && U_TOG.indexOf(domain(e)) >= 0) {
            const gc = (d.geysers || {})[e] || {}, own = domain(e) === "climate" || domain(e) === "water_heater";
            h += [["set", "Thermostat, to set its temperature"], ["temp", "Water temperature"]].filter((x) => !own || x[0] === "temp").map((x) => '<div class="srow" style="padding-left:14px"><small>' + x[1] + "</small>" + (gc[x[0]] ? '<div class="chip" data-act="gt-clr" data-e="' + esc(e) + '" data-v="' + x[0] + '">' + esc(this.name(gc[x[0]])) + line("x") + "</div>" : '<div class="chip" style="border-style:dashed" data-act="s-pick" data-w="h:g' + x[0] + ":" + esc(e) + '">' + line("plus") + (own ? "Its own" : "Choose") + "</div>") + "</div>").join("");
          }
        });
      }
      if (c[0] === "garage" && (d.garage || []).length) {
        // each door: an optional sensor that says open or closed
        h += '<div class="hint" style="text-align:left;padding:0">Shown on the Whole House home screen. Optional: a sensor that says whether each door is open or closed.</div>';
        d.garage.forEach((e) => { const sn = (d.garageSensors || {})[e]; h += '<div class="srow"><small>' + esc(this.name(e)) + "</small>" + (sn ? '<div class="chip" data-act="gs-clr" data-e="' + esc(e) + '">' + esc(this.name(sn)) + line("x") + "</div>" : '<div class="chip" style="border-style:dashed" data-act="s-pick" data-w="h:gsensor:' + esc(e) + '">' + line("plus") + "Open/closed sensor</div>") + "</div>"; });
      }
    });
    h += '<div class="lbl">Weather</div>' + this.chipsFor(d.weather ? [d.weather] : [], "h:weather");
    // top right of the home screen, under the settings corner
    const sc = d.status || {}, onOff = (k, on) => '<div class="wrapc" style="justify-content:flex-start"><div class="chip' + (on ? "" : " on") + '" data-act="s-stat" data-v="' + k + '" data-on="0">Off</div><div class="chip' + (on ? " on" : "") + '" data-act="s-stat" data-v="' + k + '" data-on="1">Show</div></div>';
    h += '<div class="lbl">Top right: temperature or humidity</div><div class="hint" style="text-align:left;padding:0">Your weather (its temperature), a temperature sensor, a humidity sensor (shown as %) or an aircon (its room temperature).</div>' + this.chipsFor(sc.temp ? [sc.temp] : [], "h:ptemp");
    h += '<div class="lbl">Top right: sunrise & sunset</div>' + onOff("sun", sc.sun);
    h += '<div class="lbl">Top right: motion</div>' + onOff("motion", sc.motion) + (sc.motion ? '<div class="hint" style="text-align:left;padding:0">Shows a room while its presence / motion sensor (set in each room) sees someone; nothing when nobody is moving.</div>' : "");
    // who's home on the home screen
    const pe = d.people || {};
    h += '<div class="lbl">Who\'s home (home screen)</div><div class="wrapc" style="justify-content:flex-start"><div class="chip' + (pe.on ? "" : " on") + '" data-act="s-ppl" data-v="0">Off</div><div class="chip' + (pe.on ? " on" : "") + '" data-act="s-ppl" data-v="1">Show</div></div>';
    if (pe.on) h += '<div class="hint" style="text-align:left;padding:0">Only the people and phones added here show on the home screen (people, or device trackers such as the Home Assistant app on a phone).</div>' + this.chipsFor(pe.list || [], "h:people");
    // solar (Utilities)
    const so = d.solar || {}, sm = so.mode || "off";
    h += '<div class="lbl">Solar (in Utilities)</div><div class="wrapc" style="justify-content:flex-start">' + [["off", "Off"]].concat(SO_MODES, [["card", "Energy Flow Card"]]).map((x) => '<div class="chip' + (sm === x[0] ? " on" : "") + '" data-act="s-solar" data-v="' + x[0] + '">' + x[1] + "</div>").join("") + "</div>";
    if (sm !== "off") {
      h += '<div class="hint" style="text-align:left;padding:0">' + (sm === "card" ? "Your Energy Flow Card (HACS), sized for the phone, fed with these sensors." : (SO_MODES.filter((x) => x[0] === sm)[0] || SO_MODES[0])[2] + ". The sky follows your weather and your sunrise. Each phone can pick its own in Settings &gt; Look.") + " Leave out what you don't have.</div>";
      SOLAR_KEYS.forEach((k) => { const v = (so.e || {})[k[0]]; h += '<div class="srow"><small>' + k[1] + "</small>" + (v ? '<div class="chip" data-act="so-clr" data-v="' + k[0] + '">' + esc(this.name(v)) + line("x") + "</div>" : '<div class="chip" style="border-style:dashed" data-act="s-pick" data-w="h:solar:' + k[0] + '">' + line("plus") + "Choose</div>") + "</div>"; });
      if (sm === "card") h += '<div class="lbl">Inverter</div><select class="sel" data-in="so-preset">' + INVERTERS.map((x) => '<option value="' + x[0] + '"' + ((so.preset || "default") === x[0] ? " selected" : "") + ">" + x[1] + "</option>").join("") + "</select>";
      h += '<div class="wrapc" style="justify-content:flex-start"><div class="chip' + (so.invGrid ? " on" : "") + '" data-act="so-inv" data-v="invGrid">Flip grid direction</div><div class="chip' + (so.invBat ? " on" : "") + '" data-act="so-inv" data-v="invBat">Flip battery direction</div>' + ((so.e || {}).grid_online ? '<div class="chip' + (so.invOnline ? " on" : "") + '" data-act="so-inv" data-v="invOnline">Flip online / offline</div>' : "") + "</div>";
      if ((so.e || {}).grid_online) { const g = this.soGrid({ e: so.e, invOnline: so.invOnline }); h += '<div class="hint" style="text-align:left;padding:0">The grid reads as <b>' + (g == null ? "unknown" : g ? "online" : "offline") + "</b> right now. If that's the wrong way round, flip it. An on / off sensor, the inverter's grid status or its grid voltage all work.</div>"; }
    }
    h += '<div class="lbl">RTSP cameras</div><div class="hint" style="text-align:left;padding:0">Cameras that aren\'t in Home Assistant: their address, e.g. rtsp://admin:password@192.168.1.64:554/Streaming/Channels/102. Only admins ever see the address.</div>';
    (d.rtsp || []).forEach((c, i) => (h += '<div class="rtr"><input class="inp" data-in="rname" data-v="' + i + '" value="' + esc(c.name || "") + '" placeholder="Name" maxlength="40"><input class="inp" data-in="rurl" data-v="' + i + '" value="' + esc(c.url || "") + '" placeholder="rtsp://\u2026" autocapitalize="off" autocomplete="off" spellcheck="false"><div class="chip" data-act="rtsp-rm" data-v="' + i + '">' + line("x") + "Remove</div></div>"));
    h += '<div class="chip" style="border-style:dashed;align-self:flex-start" data-act="rtsp-add">' + line("plus") + "Add RTSP camera</div></div>";
    h += this.namesHtml(d);
    if (this.nsp && this.nsp.length) {
      h += '<div class="lbl" style="padding:18px 4px 6px">Copy from an AR NSPanel Pro panel</div><div class="wrapc" style="justify-content:flex-start">';
      this.nsp.forEach((pn) => (h += '<div class="chip" data-act="s-import" data-v="' + esc(pn.device_id) + '">' + (this.impArm === pn.device_id ? "Tap again: replaces this setup" : esc(pn.name || pn.device_id)) + "</div>"));
      h += "</div>";
    }
    h += '<div style="position:sticky;bottom:0;padding:16px 0 4px;background:linear-gradient(transparent,rgba(16,15,19,.98) 30%)"><div class="pill" data-act="s-save" style="justify-content:center;background:' + (this.dirty ? "rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent" : "var(--glass)") + '">' + (this.dirty ? "Save for everyone" : "Saved") + "</div></div>";
    return h;
  }
  // ---- Watch sources (the same format as the panels') ----
  sourcesHtml(rm, i) {
    let h = '<div class="lbl" style="margin-top:6px">Watch sources</div><div class="hint" style="text-align:left;padding:0">"What would you like to watch?": each source switches on what it needs, step by step, then shows its remote.</div>';
    if ((rm.sources || []).length) h += this.senseHtml(rm, i);
    (rm.sources || []).forEach((sc, j) => {
      const key = i + ":" + j, open = this.wsOpen === key;
      h += '<div class="it' + (open ? " open" : "") + '" style="margin-top:4px"><div class="ih" data-act="w-open" data-v="' + key + '"><span class="now lgs">' + this.logo(sc) + "</span><b>" + esc(sc.name || "Source") + "</b><small>" + (sc.steps || []).length + " steps</small></div>";
      if (open) {
        h += '<div class="sbody"><input class="inp" data-in="sname" data-v="' + key + '" value="' + esc(sc.name || "") + '" placeholder="Name, e.g. Netflix" maxlength="40">';
        h += '<div class="wrapc" style="justify-content:flex-start"><div class="chip" data-act="s-logo" data-v="' + key + '">' + line("icons") + "Choose logo</div></div>";
        h += '<div class="lbl">On the Watch page</div><div class="wrapc" style="justify-content:flex-start"><div class="chip' + (sc.hideName ? "" : " on") + '" data-act="s-hname" data-v="' + key + '" data-h="0">Name under logo</div><div class="chip' + (sc.hideName ? " on" : "") + '" data-act="s-hname" data-v="' + key + '" data-h="1">Logo only</div></div>';
        h += '<div class="lbl">Uses the TV</div><div class="wrapc" style="justify-content:flex-start"><div class="chip' + (sc.noTv ? "" : " on") + '" data-act="s-notv" data-v="' + key + '" data-h="0">Yes</div><div class="chip' + (sc.noTv ? " on" : "") + '" data-act="s-notv" data-v="' + key + '" data-h="1">No, sound only</div></div>';
        h += '<div class="lbl">Steps</div>';
        (sc.steps || []).forEach((st, k) => (h += this.stepHtml(st, key + ":" + k) + (this.powerBtn(st) ? this.powerBtnHtml(rm, sc, k, key + ":" + k) : this.startPow(st) || st.t === "cmd" || st.when ? this.startWhenHtml(st, key + ":" + k) : "")));
        h += '<div class="chip" style="border-style:dashed;align-self:flex-start" data-act="st-add" data-v="' + key + '">' + line("plus") + "Add step</div>";
        h += this.flowHtml(rm, sc, key);
        h += this.powerHtml(this.draft.rooms[i], sc, key);
        h += '<div class="lbl">When leaving ' + esc(sc.name || "this source") + ' (optional steps)</div><div class="hint" style="text-align:left;padding:0">Run before anything goes off, when another source is picked or the TV goes off, e.g. a scene that puts the lights back. A Press button step has its own switches: by default it\u2019s sent on TV off only.</div>';
        (sc.exit || []).forEach((st, k) => (h += this.stepHtml(st, key + ":x" + k) + (st.t === "press" ? this.exitWhenHtml(st, key + ":x" + k) : "")));
        h += '<div class="chip" style="border-style:dashed;align-self:flex-start" data-act="st-addx" data-v="' + key + '">' + line("plus") + "Add leaving step</div>";
        const one = (label, f, val, extra) => '<div class="lbl">' + label + '</div><div class="wrapc" style="justify-content:flex-start">' + (val ? '<div class="chip" data-act="w-clr" data-v="' + key + ":" + f + '">' + esc((f === "remote" && sc.remote.name) || this.name(val)) + line("x") + "</div>" : '<div class="chip" style="border-style:dashed" data-act="s-pick" data-w="w:' + key + ":" + f + '">' + line("plus") + "Choose</div>") + (extra || "") + "</div>";
        const re = sc.remote && sc.remote.e, kind = re && this.irKind(re) ? "ir" : (sc.remote && sc.remote.kind) || "appletv"; // a remote that learns codes is always IR
        h += one("Remote", "remote", re, re && !(this.irKind(re) && domain(re) !== "remote") ? '<select class="inp sel" data-in="rkind" data-v="' + key + '">' + [["appletv", "Apple TV"], ["androidtv", "Android TV"], ["roku", "Roku"], ["ir", "IR / other"]].map((o) => '<option value="' + o[0] + '"' + (o[0] === kind ? " selected" : "") + ">" + o[1] + "</option>").join("") + "</select>" : "");
        if (re && kind === "ir") h += this.irHtml(sc.remote, key);
        else if (re) {
          const atv = domain(re) !== "media_player" && (this.plat(re) === "apple_tv" || (kind === "appletv" && !/^(androidtv_remote|roku)$/.test(this.plat(re)))); // it has no number buttons of its own
          h += this.ownKeysHtml(sc.remote, key, atv);
          if (!atv || PAD_KEYS.some((k) => (sc.remote.keys || {})[k[0]])) h += this.padHtml(key);
        }
        h += one("Player (play / pause)", "player", sc.player);
        const vb = this.volBy(sc);
        h += '<div class="lbl">Volume</div><div class="wrapc" style="justify-content:flex-start">' + [["device", "Smart device"], ["ir", "IR or other buttons"]].map((o) => '<div class="chip' + (vb === o[0] ? " on" : "") + '" data-act="w-volby" data-v="' + key + '" data-k="' + o[0] + '">' + o[1] + "</div>").join("") + "</div>";
        h += vb === "ir" ? this.irHtml(this.volRem(sc), key + ":v", VOL_KEYS) : one("Volume device", "volume", sc.volume);
        h += '<div class="wrapc" style="justify-content:flex-start;margin-top:6px"><div class="chip" data-act="w-del" data-v="' + key + '" style="color:#ff9a8a">' + (this.wDelArm === key ? "Tap again to delete" : "Delete source") + "</div></div></div>";
      }
      h += "</div>";
    });
    return h + '<div class="chip" style="border-style:dashed;align-self:flex-start;margin-top:4px" data-act="w-add" data-v="' + i + '">' + line("plus") + "Add source</div>";
  }
  // a remote that learns IR / RF codes (Broadlink, Tuya Local, LocalTuya...)
  learns(e) { const s = this.st(e); return domain(e || "") === "remote" && (this.plat(e) === "broadlink" || !!(s && Number(s.attributes.supported_features) & 1)); }
  // made in AR Smart IR Builder: its media player stands for the learned device
  built(e) { return this.plat(e) === "ar_smart_ir_builder"; }
  // a remote whose buttons are chosen one by one, or come from a device: everything
  // except an Apple TV / Android TV / Roku remote and an ADB player
  irKind(e) { const d = domain(e || ""); return !!e && (this.learns(e) || this.built(e) || (d === "media_player" && this.plat(e) !== "androidtv") || (d !== "remote" && d !== "media_player")); }
  // the devices the remote can be: [{d, name, group, n, e}] from Home Assistant's list
  // what a button of a source's remote (or its volume) sends
  setKey(sc, k, o) {
    const vol = VOL_KEYS.some((x) => x[0] === k), rem = vol ? (sc.volir = this.volRem(sc)) : sc.remote; if (!rem) return;
    (rem.keys = rem.keys || {})[k] = o.d ? this.codeKey(o, rem) : o.c;
    if (vol || this.irKind(rem.e)) rem.kind = "ir"; // an Android TV remote stays one: only this button is another device's
  }
  // the name of what a button sends, with its device when it's another one
  codeName(c, dev, opts) {
    const hit = opts.filter((o) => o.d === dev && o.c === c)[0]; if (hit) return hit.cl || hit.c;
    const o = opts.concat(this.stepOpts("manual.all", "ir").opts).filter((x) => x.c === c || (/^arir:/.test(c) && x.v === c))[0];
    if (o) return (o.dl && !this.isEnt(c) ? o.dl + " \u00b7 " : "") + (this.isEnt(c) ? this.name(c) : o.cl || o.c);
    if (this.isEnt(c)) return this.name(c);
    if (/^b64:/.test(c)) return "IR code";
    if (/^ir:/.test(c)) { const p = c.split("|"); return (p[1] ? p[1] : this.name(p[0].slice(3))) + " \u00b7 " + p.slice(2).join("|"); }
    return /^(arir|sir|mp):/.test(c) ? c.split("|").pop() : c;
  }
  // Android TV, Apple TV and Roku: their buttons work by themselves, and any of them can be another device's
  ownKeysHtml(rem, key, atv) {
    const open = this.btnsOpen === key, keys = rem.keys || {}, n = IR_KEYS.concat(PAD_KEYS).filter((k) => keys[k[0]]).length;
    let h = '<div class="wfix" style="border-top:0" data-act="w-btns" data-v="' + key + '"><div><b>Buttons and numbers</b><small>' + (n ? n + (n === 1 ? " button sends" : " buttons send") + " something else" : "All its own. Any of them can control another device") + "</small></div>" + line(open ? "up" : "down") + "</div>";
    if (open) IR_KEYS.concat(PAD_KEYS).forEach((k) => {
      const c = keys[k[0]], w = ' data-act="s-pick" data-w="w:' + key + ":k" + k[0] + '"', none = PAD_KEYS.indexOf(k) >= 0 && (atv || (MORE_KEYS.indexOf(k) >= 0 && k[0] !== "info"));
      h += '<div class="stp"><span style="flex:0 0 96px;font-size:14px">' + k[1] + "</span>" + (c ? '<div class="chip cd"' + w + ">" + esc(this.codeName(c, null, [])) + '</div><div class="chip" data-act="ir-clr" data-v="' + key + '" data-k="' + k[0] + '">' + line("x") + "</div>" : '<div class="chip" style="border-style:dashed"' + w + ">" + (none ? line("plus") + "Choose" : "Its own") + "</div>") + "</div>";
    });
    return h;
  }
  irDevs(opts) {
    const m = {}, out = [];
    opts.forEach((o) => { if (!m[o.d]) out.push((m[o.d] = { d: o.d, name: o.dl || o.d, group: o.g || "", n: 0, e: o.e || "" })); m[o.d].n++; });
    return out;
  }
  isEnt(x) { return /^(button|input_button|script|scene|switch|input_boolean)\.[a-z0-9_]+$/.test(x || ""); }
  // which device the remote's buttons come from, and what each one sends, all from
  // lists: devices made in AR Smart IR Builder, codes learned on the remote, pre-built
  // code sets, any Home Assistant device with buttons, or any button / script / scene.
  // What isn't chosen is worked out by name when a button is pressed (watch.py), and
  // shown here as Automatic.
  // IR or the device's own volume: chosen in Setup, else IR when the remote is IR and
  // nothing picked for this source can change its volume
  volBy(s) {
    if (s.volBy) return s.volBy;
    const re = s.remote && s.remote.e, d = s.volume || s.player, st = d && this.st(d);
    const ir = !!re && (s.remote.kind === "ir" || this.irKind(re));
    return ir && !(st && Number(st.attributes.supported_features) & (4 | 1024)) ? "ir" : "device";
  }
  // the IR device for volume: its own, else the same one as the remote
  volRem(s) {
    if (s.volir) return s.volir;
    const r = s.remote, out = { e: (r && r.e) || "manual." + String(s.id).toLowerCase().replace(/[^a-z0-9_]/g, "_"), kind: "ir" };
    if (r && r.dev) out.dev = r.dev;
    if (r && r.name) out.name = r.name;
    if (!r) out.name = "Picked by hand";
    return out;
  }
  padHtml(key) {
    const off = this.srcAt(key).keypad === false, b = (on, k, l) => '<div class="' + (on ? "on" : "") + '" data-act="w-pad" data-v="' + key + '" data-k="' + k + '">' + l + "</div>";
    return '<div class="lbl" style="padding-top:8px">Number keypad</div><div class="segf">' + b(!off, "on", "On the remote") + b(off, "off", "Hidden") + "</div>";
  }
  irHtml(rem, key, list) {
    const hint = (x) => '<div class="hint" style="text-align:left;padding:0">' + x + "</div>", nm = esc(rem.name || this.name(rem.e));
    const r = this.stepOpts(rem.e, "ir"), opts = r.opts.filter((o) => o.d && o.c), T = this._irType || (this._irType = {}), keys = rem.keys || {};
    if (r.loading) return hint("Reading your devices and learned buttons…");
    const at = (inKey, label, extra) => ' aria-label="' + esc(label) + '" data-in="' + inKey + '" data-v="' + key + '"' + (extra || "");
    const opt = (v, l, cur) => '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(l) + "</option>";
    const devs = this.irDevs(opts), dev = rem.dev || r.auto || "", an = devs.filter((x) => x.d === r.auto)[0], cur = rem.dev || "";
    const groups = devs.map((x) => x.group).filter((x, n, a) => a.indexOf(x) === n), rowL = (l) => '<span style="flex:0 0 96px;font-size:14px">' + l + "</span>";
    let h = '<div class="lbl">Which device?</div><div class="stp">';
    const typing = !!T[key];
    if (typing) h += '<input class="inp"' + at("irdev", "Which device") + ' value="' + esc(cur) + '" placeholder="Device name, e.g. TV" autocapitalize="off" autocomplete="off" spellcheck="false">';
    else h += '<select class="inp sel opts"' + at("irdev", "Which device") + ">" + opt("", an ? "Automatic: " + an.name : "None: pick each button below", cur) +
      (cur && !devs.some((x) => x.d === cur) ? opt(cur, (rem.name || cur) + " (not in the list now)", cur) : "") +
      groups.map((g) => '<optgroup label="' + esc(g) + '">' + devs.filter((x) => x.group === g).map((x) => opt(x.d, x.name + " · " + x.n + (x.n === 1 ? " button" : " buttons"), cur)).join("") + "</optgroup>").join("") + "</select>";
    h += '</div><div class="wrapc" style="justify-content:flex-start"><div class="chip" data-act="ir-again" data-v="' + esc(rem.e) + '">Read again</div>' +
      (domain(rem.e) === "remote" ? '<div class="chip" data-act="ir-type" data-v="' + key + '">' + (typing ? "Back to the lists" : "Type names instead") + "</div>" : "") + "</div>";
    const mine = opts.filter((o) => o.d === dev), auto = irMatch(mine.map((o) => [o.c, o.cl || o.c]), list);
    const cl = (c) => this.codeName(c, dev, opts);
    h += '<div class="lbl">What each button sends</div>' + (typing ? "" : hint("These don\u2019t have to be the same device: for any of them choose \u201cFrom another device\u201d and take any IR code, button, script or media player in Home Assistant."));
    const row = (k) => {
      const c = keys[k[0]] || "", w = "w:" + key.split(":").slice(0, 2).join(":") + ":k" + k[0], lab = ' data-k="' + k[0] + '"';
      h += '<div class="stp">' + rowL(k[1]);
      if (typing) h += '<input class="inp"' + at("irkey", k[1], lab) + ' value="' + esc(c) + '" placeholder="Command name" autocapitalize="off" autocomplete="off" spellcheck="false">';
      else if (mine.length) h += '<select class="inp sel opts"' + at("irkey", k[1], lab) + ">" + opt("", auto[k[0]] ? "Automatic: " + cl(auto[k[0]]) : "Choose…", c) +
        (c && !mine.some((o) => o.c === c) ? opt(c, cl(c), c) : "") + mine.map((o) => opt(o.c, o.cl || o.c, c)).join("") + '<option value="__pick">From another device\u2026</option></select>';
      else h += c ? '<div class="chip cd" data-act="s-pick" data-w="' + w + '">' + esc(cl(c)) + '</div><div class="chip" data-act="ir-clr" data-v="' + key + '"' + lab + ">" + line("x") + "</div>" : '<div class="chip" style="border-style:dashed" data-act="s-pick" data-w="' + w + '">' + line("plus") + "Choose</div>";
      h += "</div>";
    };
    (list || IR_KEYS).forEach(row);
    if (!list) {
      h += this.padHtml(key);
      if (this.srcAt(key).keypad !== false) {
        Object.assign(auto, irMatch(mine.map((o) => [o.c, o.cl || o.c]), PAD_KEYS));
        const open = this.padsOpen === key, got = (l) => l.filter((k) => keys[k[0]] || auto[k[0]]).length, n = got(NUM_KEYS), ch = got(CH_KEYS), has = (k) => keys[k[0]] || auto[k[0]], no = MORE_KEYS.filter((k) => !has(k)).map((k) => k[1]);
        // a remote with no list of codes takes the usual names (watch.py)
        const own = !dev && domain(rem.e) === "remote" && !this.learns(rem.e) && !opts.some((o) => /^(Learned on the remote|AR Smart IR Builder)$/.test(o.g));
        h += '<div class="wfix" style="border-top:0" data-act="w-pads" data-v="' + key + '"><div><b>Numbers, channels, Info, Record\u2026</b><small>' + (own && n < 10 ? "Sent by name (1, 2, 3\u2026), unless you choose one" : n ? (n === 10 ? "All 10 numbers" : n + " of 10 numbers") + (ch === 2 ? ", channel up and down" : "") + (no.length === MORE_KEYS.length ? "" : ", " + MORE_KEYS.filter(has).map((k) => k[1]).join(", ")) + (no.length ? ". No code yet: " + no.join(", ") : "") : "No codes yet. 123 shows on the remote once a number has one") + "</small></div>" + line(open ? "up" : "down") + "</div>";
        if (open) PAD_KEYS.forEach(row);
      }
    }
    return h;
  }
  stepHtml(st, key) {
    const T = [["on", "Turn on"], ["input", "Switch input"], ["app", "Open app"], ["cmd", "Remote command"], ["vol", "Volume"], ["scene", "Run scene / script"], ["wait", "Wait"], ["press", "Press button"]];
    const sel = (inKey, list, cur, extra) => '<select class="inp sel' + (extra || "") + '" data-in="' + inKey + '" data-v="' + key + '">' + list.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? " selected" : "") + ">" + esc(o[1]) + "</option>").join("") + "</select>";
    let h = '<div class="stp">' + sel("stt", T.some((o) => o[0] === st.t) ? T : T.concat([[st.t, st.t]]), st.t);
    if (st.t === "wait") {
      const W = [1, 2, 3, 4, 5, 8, 10, 15, 20, 30], cur = st.s == null ? 2 : Number(st.s);
      return h + sel("sts", (W.indexOf(cur) < 0 ? W.concat([cur]).sort((x, y) => x - y) : W).map((n) => [n, n + (n === 1 ? " second" : " seconds")]), cur) + this.stepTail(key);
    }
    h += st.e ? '<div class="chip" data-act="s-pick" data-w="w:' + key + '">' + esc(this.name(st.e)) + "</div>" : '<div class="chip" style="border-style:dashed" data-act="s-pick" data-w="w:' + key + '">' + line("plus") + (st.t === "vol" ? "Media player" : "Device") + "</div>";
    if (st.t === "vol") {
      const m = st.m || "set";
      h += sel("stm", [["set", "Set to"], ["up", "Up by"], ["down", "Down by"], ["mute", "Mute"], ["unmute", "Unmute"]], m);
      if (m === "set") { const P = []; for (let n = 0; n <= 100; n += 5) P.push([n, n + "%"]); const c = st.n == null ? 30 : Math.round(st.n / 5) * 5; h += sel("stn", P, c, " opts"); }
      else if (m === "up" || m === "down") { const P = []; for (let n = 1; n <= 10; n++) P.push([n, n + (n === 1 ? " step" : " steps")]); h += sel("stn", P, st.n == null ? 1 : Math.min(10, Math.max(1, st.n)), " opts"); }
      return h + this.stepTail(key);
    }
    if (st.t === "input" || st.t === "app" || st.t === "source" || st.t === "cmd" || (st.t === "on" && this.learns(st.e))) {
      const kind = st.t === "cmd" || st.t === "on" ? "cmd" : st.t === "app" ? "app" : "input";
      const what = st.t === "on" ? "power button" : kind === "cmd" ? "command" : kind === "app" ? "app" : "input";
      const r = st.e ? this.stepOpts(st.e, kind) : null;
      const opts = (r && r.opts) || [];
      if (!st.e) h += '<div class="hint" style="flex:1;text-align:left;padding:0 4px">Pick the device first</div>';
      else if (r && r.loading) h += '<div class="hint" style="flex:1;text-align:left;padding:0 4px">Reading ' + esc(this.name(st.e)) + "’s " + what + "s…</div>";
      else if (opts.length && !st._typed) {
        const cur = st.v || "", known = opts.some((o) => o.v === cur);
        h += '<select class="inp sel opts" data-in="stv" data-v="' + key + '"><option value=""' + (cur ? "" : " selected") + ">Choose " + what + "…</option>" +
          (cur && !known ? '<option selected value="' + esc(cur) + '">' + esc(st.label || cur) + " (not in the list now)</option>" : "") +
          opts.map((o) => '<option value="' + esc(o.v) + '"' + (o.v === cur ? " selected" : "") + ">" + esc(o.l || o.v) + "</option>").join("") +
          '<option value="__type">Something else (type it)…</option></select>';
      } else {
        h += '<input class="inp" data-in="stv" data-v="' + key + '" value="' + esc(st.v || "") + '" placeholder="' + (kind === "cmd" ? "Command" : kind === "app" ? "App" : "Input") + '">';
        if (opts.length) h += '<div class="chip" data-act="st-list" data-v="' + key + '">' + line("chevl") + "List</div>";
      }
      if (r && r.note) h += '<div class="hint" style="flex-basis:100%;text-align:left;padding:0 4px">' + esc(r.note) + "</div>";
    }
    return h + this.stepTail(key);
  }
  // a leaving "Press button" step: when it's sent. Default: TV off only, since a
  // button like Power would switch the TV off when only the source changes.
  // a starting step that sends a power toggle (a button, an IR / RF power command):
  // sent from TV off only by default, since while the TV is on it switches it off
  startPow(st) {
    if (st.t === "press") { const w = this.stepWords(st); return this.powery(w) || !w.some((x) => /^(hdmi|input|source|aux|optical|av)\d*$/.test(x)); }
    return st.t === "on" && this.powerBtn(st);
  }
  startOn(st, k) { return st.when && typeof st.when[k] === "boolean" ? st.when[k] : !this.startPow(st) || k === "tv"; }
  startWhenHtml(st, key) {
    let h = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;padding:2px 0 10px 4px;font-size:12.5px"><span style="color:var(--muted)">Send on</span>';
    [["tv", "From TV off"], ["sw", "Change source"]].forEach((o) => (h += '<span style="display:inline-flex;align-items:center;gap:8px"><div class="sw' + (this.startOn(st, o[0]) ? " on" : "") + '" data-act="st-when" data-v="' + key + '" data-k="' + o[0] + '"></div>' + o[1] + "</span>"));
    if (this.startPow(st) || st.chk) {
      const ck = "w:" + key.replace(/:(\d+)$/, ":c$1");
      h += '<div style="flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px"><span style="color:var(--muted)">Check first (optional): skip if this says the TV is on</span>' +
        (st.chk ? '<div class="chip" data-act="s-pick" data-w="' + ck + '">' + esc(this.name(st.chk)) + '</div><div class="chip" data-act="st-chk-clr" data-v="' + key + '">' + line("x") + "</div>" : '<div class="chip" style="border-style:dashed" data-act="s-pick" data-w="' + ck + '">' + line("plus") + "TV, plug or sensor</div>") + "</div>";
      if (st.chk) h += '<div class="hint" style="flex-basis:100%;text-align:left;padding:0">Checks first: sent only if the TV is off, whichever way you came in. A power sensor counts as on above 15 W.</div>';
      else if (this.startOn(st, "sw")) h += '<div class="hint" style="flex-basis:100%;text-align:left;padding:0;color:#f0b35a">A power toggle sent on a source change switches the TV off. Leave Change source off, or pick a Check first.</div>';
    }
    return h + "</div>";
  }
  // ---- is the TV on, and whose power button is it (the same rules as tv.py) ----
  // a media player made by AR Smart IR, its Builder or SmartIR: its on / off is only what was last sent
  irPlayer(e) {
    if (domain(e || "") !== "media_player") return false;
    const a = (this.st(e) || {}).attributes || {};
    return "stored_commands" in a || "commands_encoding" in a || IR_PLATFORMS.indexOf(this.plat(e)) >= 0;
  }
  irSensor(e) { return ((this.wst || {}).sensors || {})[e] || null; }
  ownSteps(sc) {
    const out = [], on = {};
    (sc.steps || []).forEach((st) => {
      if (["input", "source", "app"].indexOf(st.t) >= 0 && !on[st.e] && this.irPlayer(st.e)) { out.push({ t: "on", e: st.e }); on[st.e] = 1; }
      if (st.t === "on") on[st.e] = 1;
      out.push(st);
    });
    return out;
  }
  isTv(e) { const x = this.st(e); return !!x && !this.irPlayer(e) && x.attributes.device_class === "tv" && BOX_PLATFORMS.indexOf(this.plat(e)) < 0; }
  // the room's smart TV(s): media players that are the TV itself
  tvScreens(rm, sense) {
    const out = sense && domain(sense) === "media_player" ? [sense] : [];
    (rm.sources || []).forEach((sc) => (sc.steps || []).map((x) => x.e).concat([sc.player, sc.volume]).forEach((e) => { if (e && out.indexOf(e) < 0 && domain(e) === "media_player" && this.isTv(e)) out.push(e); }));
    return out;
  }
  asPower(st) { const o = { t: "on", tv: true }; ["e", "v", "label", "offE", "offV", "keepOn"].forEach((k) => { if (st[k]) o[k] = st[k]; }); return o; }
  // TV off has to switch the TV off: with nothing chosen it's the same button, unless it's
  // set to stay on or the source has leaving steps of its own
  offToo(sc, st) {
    if (st.offE || st.offV || st.keepOn || (sc.exit || []).length || this.irPlayer(st.e)) return st;
    if (isBtn(st.e)) return Object.assign({}, st, { offE: st.e });
    return domain(st.e || "") === "remote" && st.v ? Object.assign({}, st, { offV: st.v }) : st;
  }
  // [the step that switches the room's TV on by its button, was it set for the room]
  roomPower(rm, sense) {
    if (rm.tvPower && this.powerBtn(Object.assign({}, rm.tvPower, { t: "on" }))) return [this.asPower(rm.tvPower), true];
    const f = {};
    (rm.sources || []).forEach((sc) => {
      const own = this.ownSteps(sc), r = this.tvRoles(sc, own, sense);
      own.forEach((st, i) => {
        if (r[i] !== "tv" || st.t !== "on" || this.stepWords(st).indexOf("projector") >= 0) return;
        const k = st.e + "|" + (st.v || "");
        if (!f[k] || !(f[k].offE || f[k].offV)) f[k] = this.asPower(st);
      });
    });
    const k = Object.keys(f);
    return [k.length === 1 ? f[k[0]] : null, false];
  }
  // everything a source does when it's picked: its own steps, with the TV switched on by the
  // room's button, once, and never over the network as well (starts in tv.py)
  startSteps(sc, rm) {
    const own = this.ownSteps(sc);
    if (!rm) return own;
    const sense = this.tvSense(rm)[0], who = this.tvRoles(sc, own, sense), mine = own.map((x, i) => i).filter((i) => who[i] === "tv"), tvs = this.tvScreens(rm, sense);
    let [power, fixed] = this.roomPower(rm, sense);
    if (sc.noTv || mine.some((i) => this.stepWords(own[i]).indexOf("projector") >= 0)) power = null;
    else if (power && !fixed) {
      const uses = own.some((st, i) => ["input", "source", "app"].indexOf(st.t) >= 0 && !who[i] && (tvs.indexOf(st.e) >= 0 || ((isBtn(st.e) || domain(st.e || "") === "remote") && this.namedTv(this.stepWords(st)))));
      if (mine.length || !uses) power = null;
    }
    if (power) power = this.offToo(sc, power);
    if (!power && !mine.length) return own;
    const drop = own.map((x, i) => i).filter((i) => (own[i].t === "on" && tvs.indexOf(own[i].e) >= 0) || (power && who[i] === "tv")), at = drop.length ? drop[0] : 0, out = [];
    own.forEach((st, i) => { if (power && i === at) out.push(power); if (drop.indexOf(i) < 0) out.push(who[i] === "tv" ? this.offToo(sc, st) : st); });
    return out.length ? out : power ? [power] : [];
  }
  namedTv(w) { return w.some((x) => TV_WORDS.has(x) || (/tv$/.test(x) && !NOT_TV.has(x))); }
  stepWords(st) {
    let v = typeof st.v === "string" && st.v.indexOf("b64:") !== 0 ? st.v : "";
    if (v.indexOf("arir:") === 0 && v.indexOf("|") > 0) v = v.slice(v.indexOf("|") + 1);
    const p = [st.label || "", v];
    const ir = this.irPlayer(st.e), a = (this.st(st.e || "") || {}).attributes || {};
    if (isBtn(st.e) || ir) p.push(a.friendly_name || "", st.e.split(".")[1]);
    if (ir) p.push(a.profile_type || "", a.device_class || "");
    return p.join(" ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  }
  powery(w) { return w.some((x) => x.indexOf("power") === 0 || POWER_WORDS.has(x)); }
  powerBtn(st) {
    if (st.t === "on") return isBtn(st.e) || (domain(st.e || "") === "remote" && !!st.v) || this.irPlayer(st.e);
    return (st.t === "press" || st.t === "cmd") && this.powery(this.stepWords(st));
  }
  setOff(st, o) {
    delete st.offE; delete st.offV; delete st.keepOn;
    if (!o) st.keepOn = true;
    else if (!o[1]) st.offE = o[0];
    else { st.offV = o[1]; if (o[0] !== st.e || isBtn(st.e)) st.offE = o[0]; }
  }
  // [the entity that says whether the room's TV is on, how it was found]
  tvSense(rm) {
    if (rm.tvSense === "none") return [null, "none"];
    if (rm.tvSense) { const e = this.irPlayer(rm.tvSense) ? this.irSensor(rm.tvSense) : rm.tvSense; return [e, e ? "set" : ""]; }
    const chk = [], tvs = [], add = (l, e) => { if (e && l.indexOf(e) < 0) l.push(e); }, mp = (e) => domain(e || "") === "media_player";
    (rm.sources || []).forEach((sc) => {
      (sc.steps || []).forEach((st) => {
        if (st.tv !== false && !this.stepWords(st).some((x) => BOX_WORDS.has(x))) add(chk, st.chk);
        if (["on", "input", "source", "app"].indexOf(st.t) >= 0 && mp(st.e)) {
          const ps = this.irPlayer(st.e) && !this.stepWords({ e: st.e }).some((x) => BOX_WORDS.has(x)) && this.irSensor(st.e);
          if (ps) add(chk, ps); else add(tvs, st.e);
        }
      });
      add(tvs, sc.player);
    });
    if (chk.length === 1) return [chk[0], "chk"];
    list(rm.watch).forEach((e) => mp(e) && add(tvs, e));
    const t = tvs.filter((e) => this.isTv(e));
    return t.length === 1 ? [t[0], "auto"] : [null, ""];
  }
  // is it on? null: it can't say
  senseOn(e, rm) {
    if (e && this.irPlayer(e)) e = this.irSensor(e);
    const x = e && this.st(e);
    if (rm && rm.tvOffline !== false && x && x.state === "unavailable" && domain(e) === "media_player") return Date.now() - new Date(x.last_changed || 0) >= 60000 ? false : null;
    if (!x || ["unavailable", "unknown", ""].indexOf(x.state) >= 0) return null;
    if (domain(e) === "sensor") return isNaN(Number(x.state)) ? ["off", "standby", "idle"].indexOf(x.state.toLowerCase()) < 0 : Number(x.state) * ({ kW: 1000, mW: 0.001 }[(x.attributes || {}).unit_of_measurement] || 1) > ((rm && rm.tvWatts) || 15);
    return ["off", "standby"].indexOf(x.state) < 0;
  }
  // {step number: "tv" or "box"} for a source's step list
  tvRoles(sc, lst, sense) {
    const out = {}, rest = [];
    lst.forEach((st, i) => {
      if (!this.powerBtn(st)) return;
      const w = this.stepWords(st);
      if (typeof st.tv === "boolean") out[i] = st.tv ? "tv" : "box";
      else if (sense && st.chk === sense) out[i] = "tv";
      else if (st.chk || w.some((x) => BOX_WORDS.has(x))) out[i] = "box";
      else if (this.namedTv(w)) out[i] = "tv";
      else rest.push(i);
    });
    const direct = !!sense && (sc.steps || []).some((st) => st.t === "on" && st.e === sense);
    if (rest.length && (direct || Object.keys(out).some((k) => out[k] === "tv"))) rest.forEach((i) => (out[i] = "box"));
    else if (rest.length === 1) out[rest[0]] = "tv";
    else rest.forEach((i) => { if (this.irPlayer(lst[i].e)) out[i] = "box"; });
    return out;
  }
  // [is this starting step sent, why]. on: the TV; when: "tv" from off, "sw" changing source;
  // sent: the dash already switched this device on; chk: what its own "check first" says
  tvVerdict(st, role, on, when, sent, chk, safe) {
    if (st.chk && (this.startPow(st) || isBtn(st.e)) && chk !== null) return [!chk, "chk"];
    if (role === "tv" && on !== null) return [!on, "tv"];
    if (role === "box" && sent && when === "tv") return [false, "box"];
    if (st.when && typeof st.when[when] === "boolean") return [st.when[when], "when"];
    if (role === "tv" && safe) return [true, "sent"];
    if (role) return [!sent, role === "box" ? "box" : "sent"];
    return [when === "tv" || !this.startPow(st), "when"];
  }
  // Setup: the room's TV, once for every source: what switches it on and off, and what
  // tells the dash that it's on
  senseHtml(rm, i) {
    const [e, how] = this.tvSense(rm), on = this.senseOn(e, rm), s = e && this.st(e), num = s && domain(e) === "sensor" && !isNaN(Number(s.state)), unit = (s && s.attributes.unit_of_measurement) || "W", tvs = (this.wst || {}).tv || {}, fresh = Object.keys(tvs).some((k) => tvs[k].e === e && tvs[k].new), stuck = Object.keys(tvs).some((k) => tvs[k].e === e && tvs[k].stuck);
    const chip = (act, attrs, l, dash) => '<div class="chip"' + (dash ? ' style="border-style:dashed"' : "") + ' data-act="' + act + '" ' + attrs + ">" + l + "</div>", hint = (x) => '<div class="hint" style="text-align:left;padding:0">' + x + "</div>";
    const sel = (k, L, cur) => '<select class="inp sel opts" data-in="' + k + '" data-v="' + i + '">' + L.map((o) => '<option value="' + o[0] + '"' + (o[0] === cur ? " selected" : "") + ">" + esc(o[1]) + "</option>").join("") + "</select>";
    const key = i + ":tv:0", pw = rm.tvPower, found = pw ? null : this.roomPower(rm, e)[0], nm = (st) => { const [d, c] = this.irName(st); return isBtn(st.e) || !st.v ? this.name(st.e) : (d ? d + " \u00b7 " : "") + c; };
    let h = '<div class="tvc"><div class="lbl">The TV in this room</div>';
    // 1. on and off
    h += '<div class="r"><span>Switched on by</span>';
    if (pw) {
      h += chip("s-pick", 'data-w="w:' + key + '"', pw.e ? esc(this.name(pw.e)) : line("plus") + "Choose any device\u2019s button", !pw.e) + chip("tv-pow", 'data-v="' + i + '" data-k=""', line("x"));
      if (pw.e && domain(pw.e) === "remote") {
        const r = this.stepOpts(pw.e, "cmd"), o = r.opts || [], cur = pw.v || "";
        h += o.length ? '<select class="inp sel opts" data-in="stv" data-v="' + key + '"><option value="">Choose its power button\u2026</option>' + (cur && !o.some((x) => x.v === cur) ? '<option selected value="' + esc(cur) + '">' + esc(pw.label || cur) + "</option>" : "") + o.map((x) => '<option value="' + esc(x.v) + '"' + (x.v === cur ? " selected" : "") + ">" + esc(x.l || x.v) + "</option>").join("") + "</select>"
          : r.loading ? hint("Reading its buttons\u2026") : '<input class="inp" data-in="stv" data-v="' + key + '" value="' + esc(cur) + '" placeholder="Power command, e.g. TV/Power">';
      }
    } else if (found) h += "<b>" + esc(nm(found)) + "</b>" + chip("tv-pow", 'data-v="' + i + '" data-k="found"', "Use for every source");
    else h += chip("tv-pow", 'data-v="' + i + '" data-k="new"', line("plus") + "Choose any device\u2019s button", true);
    h += "</div>";
    const st = pw || found, ok = st && this.powerBtn(Object.assign({}, st, { t: "on" }));
    if (pw && ok && !this.irPlayer(pw.e)) h += '<div class="r"><span>Switched off by</span>' + this.offSel(pw, key, true) + "</div>";
    if (ok) {
      h += '<div class="r w"><span>Its remote has</span><div class="seg">' + [["", "One power button"], ["1", "Separate On / Off"]].map((o) => '<div class="' + (!!rm.tvDiscrete === !!o[0] ? "on" : "") + '" data-act="tv-disc" data-v="' + i + '" data-k="' + o[0] + '">' + o[1] + "</div>").join("") + "</div></div>";
      const W = [0, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30], cur = typeof rm.tvWarm === "number" ? rm.tvWarm : 6;
      h += '<div class="r"><span>Ready after</span>' + sel("tvwarm", (W.indexOf(cur) < 0 ? W.concat([cur]).sort((a, b) => a - b) : W).map((n) => [n, n + " seconds"]), cur) + "</div>";
    }
    // 2. is it on
    const kind = !e ? "none" : domain(e) === "media_player" ? "tv" : "plug";
    h += '<div class="r w"><span>How the dash knows it\u2019s on</span><div class="seg">' + [["plug", "Smart plug"], ["tv", "Smart TV"], ["none", "Nothing"]].map((o) => '<div class="' + (kind === o[0] ? "on" : "") + '" data-act="tv-kind" data-v="' + i + '" data-k="' + o[0] + '">' + o[1] + "</div>").join("") + "</div></div>";
    if (e) {
      h += '<div class="r">' + chip("s-pick", 'data-w="t:' + i + ":" + kind + '"', esc(this.name(e))) + this.wDot(on ? "on" : "", on === null ? "can\u2019t say right now" : (on ? "On now" : "Off now") + (num ? ", " + Math.round(Number(s.state) * 100) / 100 + " " + unit : "")) + "</div>";
      if (domain(e) === "sensor") { const P = [5, 10, 15, 20, 25, 30, 40, 50, 60, 80], c = rm.tvWatts || 15; h += '<div class="r"><span>Counts as on</span>' + sel("tvwatts", (P.indexOf(c) < 0 ? P.concat([c]).sort((a, b) => a - b) : P).map((n) => [n, "above " + n + " W"]), c) + "</div>"; }
      if (kind === "tv") h += '<div class="r w"><span>When it\u2019s offline in Home Assistant</span><div class="seg">' + [["", "It\u2019s off"], ["1", "Can\u2019t say"]].map((o) => '<div class="' + ((rm.tvOffline === false) === !!o[0] ? "on" : "") + '" data-act="tv-offl" data-v="' + i + '" data-k="' + o[0] + '">' + o[1] + "</div>").join("") + "</div></div>";
      if (stuck) h += '<div class="warnt">This kept saying the TV is on after it was switched off, so the dash doesn\u2019t use it. ' + (kind === "plug" ? "Raise \u201cCounts as on\u201d above what the TV uses when it\u2019s off, or pick another one." : "Use a smart plug, or Nothing.") + "</div>";
      else if (fresh) h += '<div class="warnt">Not proven yet: the dash has to see this go on <b>and</b> off with the TV. Switch the TV off and on once and check that this follows' + (kind === "plug" ? ". If it doesn\u2019t, change \u201cCounts as on\u201d" : "") + ".</div>";
      if (num && ["W", "kW", "mW"].indexOf(unit) < 0) h += '<div class="warnt">This reads ' + esc(unit) + ". Pick the plug\u2019s power in W or kW.</div>";
      if (domain(e) === "switch") h += '<div class="warnt">A plug\u2019s switch only says the plug has power, not that the TV is on. Pick its power sensor (W).</div>';
      h += hint(ok ? (kind === "tv" ? "Its media player is only watched, and picks inputs. It\u2019s never used to switch the TV on or off." : "The power button is only sent when the TV needs it, and sent again if the TV didn\u2019t react.") : "The room goes off by itself when someone switches the TV off with its own remote.");
    } else if (ok) h += hint(how === "none" || !e ? (rm.tvDiscrete ? "On is sent with every source, so the TV is always on. The dash can\u2019t see it being switched off by hand." : "Nothing can be checked: the dash goes by what it last sent. If the TV misses a press they get out of step, and the phone asks: \u201cNo picture?\u201d after switching on, \u201cIs the TV off?\u201d after TV off. A smart plug that reads watts prevents it.") : "");
    return h + "</div>";
  }
  // what switches a power button's device off again
  // the button that switches a step's device off (off_btn in tv.py): [entity, code], maybe on another device
  offOf(st) {
    if (st.offE && !isBtn(st.offE)) return st.offV ? [st.offE, st.offV] : null;
    return st.offE ? [st.offE, ""] : st.offV && st.e ? [st.e, st.offV] : null;
  }
  offName(o) { if (!o[1]) return this.name(o[0]); const [d, c] = this.irName({ v: o[1] }); return (d ? d + " \u00b7 " : "") + (c.indexOf("sir:") === 0 ? this.name(o[0]) + " \u00b7 " + c.split("|").pop() : c); }
  offSel(st, key, tv) {
    const own = isBtn(st.e) ? [st.e, ""] : [st.e, st.v || ""], o = this.offOf(st) || (tv && !st.keepOn && (isBtn(st.e) || st.v) ? own : null);
    const same = o && o[0] === own[0] && o[1] === own[1], codes = isBtn(st.e) || !st.e ? [] : ((this.stepOpts(st.e, "cmd") || {}).opts || []).filter((x) => x.v !== st.v);
    const here = o && !same && o[0] === st.e && codes.some((x) => x.v === o[1]), opt = (v, l, on) => '<option value="' + esc(v) + '"' + (on ? " selected" : "") + ">" + esc(l) + "</option>";
    return '<select class="inp sel opts" data-in="stoff" data-v="' + key + '">' + opt("", "Nothing: it stays on", !o) + opt("__same", "The same button (on / off)", same) + (o && !same && !here ? opt("__other", this.offName(o), true) : "") + codes.map((x) => opt(x.v, x.l || x.v, here && x.v === o[1])).join("") + opt("__pick", "From another device\u2026") + "</select>";
  }
  // Setup: under a power button step: whose it is, when it's sent, what switches it off
  powerBtnHtml(rm, sc, k, key) {
    const st = sc.steps[k], [sense] = this.tvSense(rm), role = this.tvRoles(sc, sc.steps, sense)[k], ir = this.irPlayer(st.e), off = ir ? st.e : this.offOf(st);
    const seg = (r, l) => '<div class="' + (role === r ? "on" : "") + '" data-act="st-tv" data-v="' + key + '" data-k="' + r + '">' + l + "</div>";
    const left = (sc.exit || []).some((x, n) => (this.tvRoles(sc, sc.exit, sense)[n] === role && role === "tv") || (x.e === st.e && (x.v || "") === (st.v || "")));
    if (rm.tvPower && role === "tv" && this.roomPower(rm, sense)[1]) return '<div class="pwb"><div>Not needed any more: this room\u2019s TV is switched on by its own setting above, for every source.</div></div>';
    let h = '<div class="pwb"><div class="r"><span>Power button of</span><div class="seg">' + seg("tv", "The TV") + seg("box", "Another device") + "</div></div>";
    if (st.when) h += this.startWhenHtml(st, key) + '<div class="r"><div class="chip" data-act="st-auto" data-v="' + key + '">Let the dash decide when</div></div>';
    else if (!role) h += '<div class="warnt">Choose whose button this is, so it\u2019s sent at the right time.</div>';
    else h += "<div>" + (st.chk ? "Sent only if " + esc(this.name(st.chk)) + " says it\u2019s off." : role === "box" ? "Sent once. Not again until the dash has switched it off." : sense ? "Sent only when " + esc(this.name(sense)) + " says the TV is off." : "Sent once, when the room comes on. Not again until TV off.") + "</div>";
    if (st.chk) h += '<div class="r"><span>Checks</span><div class="chip" data-act="st-chk-clr" data-v="' + key + '">' + esc(this.name(st.chk)) + line("x") + "</div></div>";
    else if (role === "box" && !st.when) h += '<div class="r"><span>Check first</span><div class="chip" style="border-style:dashed" data-act="s-pick" data-w="w:' + key.replace(/:(\d+)$/, ":c$1") + '">' + line("plus") + "Its own plug or sensor</div></div>";
    if (ir) return h + '<div class="hint" style="text-align:left;padding:0">' + esc(this.name(st.e)) + " only sends IR, so its own on / off in Home Assistant is a guess. TV off sends its Off code, if it\u2019s on under Power below.</div></div>";
    if (left) return h + '<div class="r"><span>Switched off by</span>the leaving step below</div></div>';
    h += '<div class="r"><span>Switched off by</span>' + this.offSel(st, key, role === "tv" && !(sc.exit || []).length) + "</div>";
    if (!off && role === "tv" && (st.keepOn || (sc.exit || []).length)) h += '<div class="warnt">TV off won\u2019t switch this TV off yet: choose what does.</div>';
    return h + "</div>";
  }
  // Setup: what tapping this source (or TV off) really does, before anyone tries it
  flowHtml(rm, sc, key) {
    const steps = this.startSteps(sc, rm), [sense] = this.tvSense(rm), live = this.senseOn(sense, rm), tvs = this.tvScreens(rm, sense), F = this._flow || (this._flow = {});
    const m = F[key] || (live ? "sw" : "tv"), nm = esc(sc.name || "this source"), T = [["tv", "From off"], ["sw", "Already on"], ["end", "Power off"]];
    let h = '<div class="lbl">Flow preview</div><div class="flow"><div class="seg">' + T.map((x) => '<div class="' + (m === x[0] ? "on" : "") + '" data-act="w-flow" data-v="' + key + '" data-k="' + x[0] + '">' + x[1] + "</div>").join("") + "</div>";
    const row = (go, text, why, n) => '<div class="flr' + (go ? "" : " no") + '"><i>' + (go ? n : "\u2013") + "</i><span>" + esc(text) + "</span>" + (why ? "<small>" + esc(why) + "</small>" : "") + "</div>";
    let n = 0;
    if (m !== "end") {
      h += '<div class="hint" style="text-align:left;padding:0 2px 4px">Someone taps ' + nm + (m === "tv" ? " with the TV off." : " with the TV on, on another source.") + "</div>";
      const roles = this.tvRoles(sc, steps, sense);
      let moved = false, waived = false;
      steps.forEach((st, i) => {
        const r = roles[i], x = this.stepText(st), [go, why] = this.tvVerdict(st, r, sense ? m === "sw" : null, m, m === "sw" && r === "tv", st.chk ? (r === "tv" || st.chk === sense ? m === "sw" : this.senseOn(st.chk)) : null, rm.tvDiscrete);
        if (st.t === "wait") { const idle = waived && !moved; moved = waived = false; if (idle) { h += row(false, x[0], "nothing to wait for", 0); return; } } else if (go) moved = true; else waived = true;
        const smart = st.t === "on" && !this.powerBtn(st);
        h += row(go, x[0], go ? (smart ? "if it\u2019s off" : x[1]) : { tv: "TV is on", sent: "already sent", box: "already on", chk: "already on", when: "from TV off only" }[why], go ? ++n : 0);
      });
      if (!steps.length) h += '<div class="hint">No steps yet.</div>';
      if (steps.length && !sc.noTv && !Object.keys(roles).some((k) => roles[k] === "tv") && !steps.some((x) => x.t === "on" && tvs.indexOf(x.e) >= 0)) h += '<div class="warnt" style="padding:6px 2px 0">Nothing here switches the TV on. Set \u201cSwitched on by\u201d for the TV in this room, above.</div>';
      return h + "</div>";
    }
    h += '<div class="hint" style="text-align:left;padding:0 2px 4px">Someone taps the power button while watching ' + nm + ".</div>";
    const ex = sc.exit || [], exr = this.tvRoles(sc, ex, sense), roles = this.tvRoles(sc, steps, sense);
    let tvOff = false;
    const byIr = steps.some((st, i) => roles[i] === "tv" && (st.offE || st.offV || this.irPlayer(st.e))) || Object.keys(exr).some((k) => exr[k] === "tv");
    ex.forEach((st, i) => { const go = st.t !== "press" || this.exitOn(st, "tv"); if (go && exr[i] === "tv") tvOff = true; h += row(go, this.stepText(st)[0], go ? "leaving step" : "changing source only", go ? ++n : 0); });
    const seen = [], dev = (e) => this.powerDevs({ sources: [sc] }).filter((x) => x.e === e)[0] || { e, keep: false };
    steps.forEach((st, i) => {
      const off = isBtn(st.e) || domain(st.e || "") === "remote" ? this.offOf(st) : null, id = off ? "b" + off.join("|") : st.e;
      if (!st.e || seen.indexOf(id) >= 0 || /^(scene|script)\./.test(st.e) || ["on", "input", "source", "app", "press", "cmd"].indexOf(st.t) < 0) return;
      if (!off && (isBtn(st.e) || domain(st.e) === "remote")) return;
      seen.push(id);
      if (!off && ["press", "cmd"].indexOf(st.t) >= 0) return;
      if (!off && byIr && tvs.indexOf(st.e) >= 0) return; // the TV goes off by its button, not over the network
      const go = this.powerOn(rm, dev(st.e), "tv", sc);
      if (go && (roles[i] === "tv" || st.e === sense)) tvOff = true;
      h += row(go, off ? "Sending " + this.offName(off) : "Turning off " + this.name(st.e), go ? (roles[i] === "tv" && sense ? "if the TV is on" : "") : "stays on", go ? ++n : 0);
    });
    [sc.player, sc.volume].forEach((e) => { if (!e || seen.indexOf(e) >= 0 || (byIr && tvs.indexOf(e) >= 0)) return; seen.push(e); const go = this.powerOn(rm, dev(e), "tv", sc); if (go && e === sense) tvOff = true; h += row(go, "Turning off " + this.name(e), go ? "" : "stays on", go ? ++n : 0); });
    if (!tvOff && Object.keys(roles).some((k) => roles[k] === "tv")) h += '<div class="warnt" style="padding:6px 2px 0">Nothing here switches the TV itself off. Set its \u201cSwitched off by\u201d.</div>';
    return h + "</div>";
  }
  exitOn(st, k) { return st.when && typeof st.when[k] === "boolean" ? st.when[k] : k === "tv"; }
  exitWhenHtml(st, key) {
    let h = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;padding:2px 0 10px 4px;font-size:12.5px"><span style="color:var(--muted)">Send on</span>';
    [["tv", "TV off"], ["sw", "Change source"]].forEach((o) => (h += '<span style="display:inline-flex;align-items:center;gap:8px"><div class="sw' + (this.exitOn(st, o[0]) ? " on" : "") + '" data-act="x-when" data-v="' + key + '" data-k="' + o[0] + '"></div>' + o[1] + "</span>"));
    if (this.exitOn(st, "sw")) h += '<div class="hint" style="flex-basis:100%;text-align:left;padding:0;color:#f0b35a">Also sent when you pick another source: if this button turns the TV off, the next source starts on a dark screen.</div>';
    return h + "</div>";
  }
  stepTail(key) { return '<div class="ib sm" data-act="st-up" data-v="' + key + '">' + line("up") + '</div><div class="ib sm" data-act="st-rm" data-v="' + key + '">' + line("x") + "</div></div>"; }
  // what the picked device offers for a step (Home Assistant reads it: inputs,
  // the device's input selector, apps, remote / ADB keys, Broadlink codes),
  // asked once per device and kind while Setup is open
  stepOpts(e, kind) {
    const c = this._sopt || (this._sopt = {}), k = kind + "|" + e;
    if (c[k]) return c[k];
    c[k] = { loading: true, opts: [] };
    this._hass.callWS({ type: "ar_4c_dash/step_options", entity_id: e, kind })
      .then((r) => { c[k] = { opts: (r && r.opts) || [], note: (r && r.note) || "", auto: (r && r.auto) || "" }; })
      .catch(() => { c[k] = { opts: [], note: "Couldn’t read " + this.name(e) + ": type it." }; })
      .then(() => { if (!this.typing()) this._render(true); else this._later = true; });
    return c[k];
  }
  setupDirty() {
    this.dirty = true;
    const sv = this.shadowRoot.querySelector('[data-act="s-save"]');
    if (sv) { sv.textContent = "Save for everyone"; sv.style.cssText = "justify-content:center;background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent"; }
  }
  srcAt(key) {
    const k = key.split(":"), rm = this.draft.rooms[Number(k[0])];
    return k[1] === "tv" ? { id: "tv", steps: [rm.tvPower || (rm.tvPower = { t: "on" })] } : rm.sources[Number(k[1])];
  }
  // a source's step list: f = "3" a start-up step, "x3" a leaving step
  stepList(sk, f) { const sc = this.srcAt(sk); return String(f).charAt(0) === "x" ? (sc.exit = sc.exit || []) : (sc.steps = sc.steps || []); }
  stepAt(key) { const k = String(key).split(":"); return this.stepList(k[0] + ":" + k[1], k[2])[Number(String(k[2]).replace("x", ""))]; }
  // Devices and power: every device the room's sources switch on, and what switches it off
  powerDevs(rm) {
    const devs = [], add = (e, by, keep) => { let d = devs.filter((x) => x.e === e)[0]; if (!d) devs.push((d = { e, by: [], keep: false })); if (by && d.by.indexOf(by) < 0) d.by.push(by); if (keep) d.keep = true; };
    (rm.sources || []).forEach((sc) => {
      const nm = sc.name || "Source";
      (sc.steps || []).forEach((st) => {
        if (!st || !st.e || (["on", "input", "source", "app"].indexOf(st.t) < 0 && !st.offE && !st.offV) || /^(scene|script)\./.test(st.e)) return;
        if (/^(input_)?button\./.test(st.e) && !st.offE) return;
        if (/^remote\./.test(st.e) && st.t !== "on" && !this.offOf(st)) return;
        add(st.e, nm, st.off === false);
      });
      [sc.player, sc.volume].forEach((e) => e && add(e, nm, false));
    });
    return devs;
  }
  // a source's own setting, else the room's older one, else on
  powerOn(rm, d, k, sc) {
    const sp = sc && sc.power && sc.power[d.e], rp = (rm.watchPower || {})[d.e];
    return sp && typeof sp[k] === "boolean" ? sp[k] : rp && typeof rp[k] === "boolean" ? rp[k] : !d.keep;
  }
  // Power for one source: what TV off and leaving this source switch off
  powerHtml(rm, sc, key) {
    const devs = this.powerDevs({ sources: [sc] }), nm = esc(sc.name || "this source");
    const G = "display:grid;grid-template-columns:minmax(0,1fr) 58px 58px;gap:6px;align-items:center";
    let h = '<div class="lbl">Power for ' + nm + '</div><div class="hint" style="text-align:left;padding:0">TV off: what goes off when you press TV off on ' + nm + '. Change source: what goes off when you leave ' + nm + ' for a source that doesn\u2019t use it; left on, its playback is stopped. What the next source also uses stays on.</div>';
    if (!devs.length) return h + '<div class="hint" style="text-align:left;padding:0">Add a Turn on (or Switch input / Open app) step, a Player or a Volume device and it shows here.</div>';
    h += '<div style="' + G + ';font-size:11.5px;color:var(--muted)"><span>Device</span><span style="text-align:center">TV off</span><span style="text-align:center">Change source</span></div>';
    devs.forEach((d) => {
      h += '<div style="' + G + ';padding:8px 0;border-top:1px solid rgba(255,255,255,.08)"><b style="font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(this.name(d.e)) + "</b>";
      ["tv", "sw"].forEach((k) => (h += '<div style="display:flex;justify-content:center"><div class="sw' + (this.powerOn(rm, d, k, sc) ? " on" : "") + '" data-act="w-pow" data-v="' + key + '" data-e="' + esc(d.e) + '" data-k="' + k + '"></div></div>'));
      h += "</div>";
    });
    return h;
  }


  logoPickHtml() {
    const sc = this.srcAt(this.logoPick), cur = (sc.logo || {}).src || "";
    if (this.logoUp) return '<div class="pick">' + this.upHtml() + "</div>";
    return this.logoGrid(cur);
  }
  upHtml() {
    const up = this.logoUp;
    {
      // the uploaded picture as it will be saved, on the dash's own background
      return '<div class="shh"><b>' + (up.kind === "icon" ? "Upload icon" : up.kind === "brand" ? "Your logo" : "Upload logo") + '</b><div class="ib" data-act="lu-x">' + line("x") + '</div></div><div class="shb" style="padding:0 16px 16px;display:flex;flex-direction:column;gap:12px"><div class="lup"><img data-lu alt="" src="' + up.url + '"></div>' +
        (up.info.hasAlpha ? '<div class="hint" style="padding:0">This picture already has a see-through background.</div>' :
          '<div class="wrapc" style="justify-content:flex-start"><div class="chip' + (up.rm ? " on" : "") + '" data-act="lu-rm" data-v="1">Remove background</div><div class="chip' + (up.rm ? "" : " on") + '" data-act="lu-rm" data-v="0">Keep background</div></div>' +
          (up.rm ? '<div class="lbl">How much to remove</div><input type="range" class="rng" data-in="lutol" min="15" max="140" value="' + up.tol + '"><div class="wrapc" style="justify-content:flex-start"><div class="chip' + (up.holes ? " on" : "") + '" data-act="lu-holes">Inside gaps too</div></div>' : "")) +
        '<div class="pill" data-act="lu-ok" style="justify-content:center;background:rgba(var(--accrgb),.92);color:#2a2116;border-color:transparent">' + (up.busy ? "Saving\u2026" : up.kind === "icon" ? "Use this icon" : "Use this logo") + "</div></div>";
    }
  }
  logoGrid(cur) {
    let g = '<div class="ig">';
    const tile = (v, html, l, del) => (g += '<div class="tile' + (cur === v ? " on" : "") + '" data-act="logo-set" data-v="' + esc(v) + '"><i>' + html + "</i><span>" + esc(l) + "</span>" + (del ? '<b class="tdel" data-act="logo-del" data-v="' + esc(v) + '">' + line("x") + "</b>" : "") + "</div>");
    g += '<label class="tile up"><i>' + line("plus") + '</i><span>Upload</span><input type="file" accept="image/*" data-in="logofile" hidden></label>';
    tile("", line("watch"), "None");
    (this.logos || []).forEach((u) => tile(u, '<img alt="" src="' + esc(u) + '">', "Yours", true));
    this.media.icons.forEach((m) => tile("media:" + m.id, '<img alt="" src="' + esc(m.url) + '">', m.name || "Uploaded"));
    Object.keys(LIB || {}).forEach((n) => tile("lib:" + n, '<img alt="" src="' + esc(libSrc(n)) + '">', LIB[n].n || n));
    return '<div class="pick"><div class="shh"><b>Logo</b><div class="ib" data-act="logo-x">' + line("x") + '</div></div><div class="hint" style="text-align:left">Upload a logo: a plain background is taken off so only the logo shows. Your logos show first, then icons from AR Lighting Scenes.</div><div class="shb">' + g + "</div></div></div>";
  }
  logoFile(f) {
    if (!f) return;
    const img = new Image(), u = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      const info = logoCutout(c, { remove: false, tol: 60, size: 8 }).info;
      this.logoUp = Object.assign({ c, info, rm: !info.hasAlpha, tol: 60, holes: false }, this._upFor || { kind: "logo" });
      this.logoCut(); this._render(true);
    };
    img.onerror = () => { URL.revokeObjectURL(u); this._toast("That picture can't be opened"); };
    img.src = u;
  }
  logoCut() {
    const up = this.logoUp; if (!up) return;
    const src = document.createElement("canvas");
    src.width = up.c.width; src.height = up.c.height;
    src.getContext("2d", { willReadFrequently: true }).drawImage(up.c, 0, 0);
    up.out = logoCutout(src, { remove: up.rm, tol: up.tol, holes: up.holes, size: 512, info: up.info }).canvas;
    up.url = up.out.toDataURL("image/png");
    const im = this.shadowRoot.querySelector("img[data-lu]"); if (im) im.src = up.url;
  }
  logoList() {
    return this._hass.callWS({ type: "ar_4c_dash/logo", op: "list" }).then((r) => { this.logos = (r && r.logos) || []; this._render(true); }).catch(() => {});
  }
  pickHtml() {
    return '<div class="pick"><div class="shh"><b>' + (this.codeFor() ? "Choose a button" : "Add") + '</b><div class="ib" data-act="p-done">' + line("x") + '</div></div><div style="padding:0 12px 8px"><input class="inp" data-in="q" placeholder="Search" value="' + esc(this.pickQ || "") + '"></div><div class="shb pres">' + this.pickList() + "</div></div>";
  }
  // what the open picker is for: "k" a remote / keypad / volume button, "on" / "off" a power
  // button, "cmd" a step that sends a code, or "" (it picks an entity)
  codeFor() {
    const w = (this.pick || "").split(":"), f = w[3] || "";
    if (w[0] !== "w") return "";
    if (/^k/.test(f)) return "k";
    if (/^o\d+$/.test(f)) return "off";
    if (w[2] === "tv") return f === "0" ? "on" : "";
    if (!/^\d+$/.test(f)) return "";
    const st = this.stepAt(w[1] + ":" + w[2] + ":" + f) || {};
    return st.t === "on" ? "on" : ["cmd", "press", "input"].indexOf(st.t) >= 0 ? "cmd" : "";
  }
  // a code as a step has it: [remote, code], or null: it can't be used for this
  codeStep(o, kind) {
    if (isBtn(o.c)) return [o.c, ""];
    if (o.r && o.v) return [o.r, o.v];
    return kind !== "on" && /^sir:/.test(o.c) ? [o.e, o.c] : null;
  }
  // a code as a remote's button has it: it says by itself what to do, whichever device the remote is
  codeKey(o, rem) {
    if (rem && rem.dev && o.d === rem.dev) return o.c;
    if (/^arir:/.test(o.d)) return o.v;
    return o.g === "Learned on the remote" ? "ir:" + o.r + "|" + o.d + "|" + o.c : o.c;
  }
  codeList(kind, q, seen) {
    const r = this.stepOpts("manual.all", "ir"), all = r.opts.map((o, i) => [o, i]).filter((x) => x[0].d && x[0].c && (kind === "k" || this.codeStep(x[0], kind)));
    if (r.loading) return '<div class="hint" style="text-align:left">Reading your devices and learned buttons\u2026</div>';
    all.forEach((x) => seen.push(x[0].c));
    const sec = (x) => '<div class="lbl" style="padding:12px 4px 4px">' + esc(x) + "</div>", chip = (x, l) => '<div class="chip" data-act="p-code" data-v="' + x[1] + '">' + esc(l) + "</div>";
    if (q) {
      // every word, in the device's or the button's name: "dstv up"
      const ws = q.split(/\s+/).filter(Boolean), hit = all.filter((x) => { const n = (x[0].dl + " " + x[0].cl + " " + x[0].g).toLowerCase(); return ws.every((y) => n.indexOf(y) >= 0); });
      const rank = (x) => { const c = x[0].cl.toLowerCase(); return ws.some((y, n) => c === ws.slice(n).join(" ")) ? 0 : ws.some((y) => c.indexOf(y) === 0) ? 1 : 2; };
      hit.sort((x, y) => rank(x) - rank(y)); // the button of that very name first
      return hit.slice(0, 120).map((x) => '<div class="rm" data-act="p-code" data-v="' + x[1] + '"><b>' + esc(x[0].cl) + "</b><small>" + esc(x[0].dl) + "</small></div>").join("");
    }
    const devs = this.irDevs(all.map((x) => x[0]));
    return devs.map((d) => d.group).filter((g, n, a) => a.indexOf(g) === n).map((g) => sec(g) + devs.filter((d) => d.group === g).map((d) => {
      const open = this.pickDev === d.d;
      return '<div class="rm" data-act="p-open" data-v="' + esc(d.d) + '" aria-expanded="' + open + '"><b>' + esc(d.name) + "</b><small>" + d.n + (d.n === 1 ? " button" : " buttons") + "</small></div>" + (open ? '<div class="pkb wrapc" style="justify-content:flex-start">' + all.filter((x) => x[0].d === d.d).map((x) => chip(x, x[0].cl)).join("") + "</div>" : "");
    }).join("")).join("");
  }
  pickList() {
    const w = this.pick.split(":"), k = w[1];
    let doms = PICK_DOM[k] || [];
    if (this.pick === "h:solar:grid_online") doms = ["binary_sensor", "sensor", "input_boolean", "switch"];
    let have = w[0] === "w" || w[0] === "t" ? [] : this.pickArr() || [];
    if (w[0] === "t") doms = w[2] === "tv" ? ["media_player"] : ["sensor", "binary_sensor", "switch", "input_boolean"]; // is the TV on?
    if (w[0] === "w") {
      const f = w[3];
      if (w[2] === "tv" && f === "0") doms = ["remote", "button", "input_button", "media_player"]; // what switches the TV on
      else if (f === "remote") doms = ["remote", "media_player"];
      else if (/^o\d+$/.test(f)) doms = ["button", "input_button"]; // a power button's off button
      else if (/^c\d+$/.test(f)) doms = ["media_player", "binary_sensor", "sensor", "switch", "input_boolean", "remote"]; // a power step's "check first"
      else if (f === "player" || f === "volume") doms = ["media_player"];
      else if (f.charAt(0) === "k") doms = ["button", "input_button", "script", "scene", "switch", "input_boolean"]; // what a remote button sends
      else {
        const t = (this.stepAt(w[1] + ":" + w[2] + ":" + f) || {}).t;
        doms = { on: ["media_player", "remote", "switch", "button", "input_button", "light", "fan"], input: ["media_player", "remote", "button", "input_button"], app: ["media_player", "remote", "button"], source: ["media_player", "remote", "button"], scene: ["scene", "script"], cmd: ["remote", "media_player"], vol: ["media_player"], press: ["button", "input_button"] }[t] || ["media_player", "remote", "switch", "button"];
      }
    }
    const cSw = k === "climate" && w[0] !== "w" && w[0] !== "h";
    if (cSw && this.pickSw) doms = ["switch", "fan", "input_boolean"];
    const q = (this.pickQ || "").toLowerCase();
    const ids = Object.keys(this._hass.states).filter((e) => doms.indexOf(domain(e)) >= 0 && have.indexOf(e) < 0 && (!q || e.toLowerCase().indexOf(q) >= 0 || this.name(e).toLowerCase().indexOf(q) >= 0));
    ids.sort((a, b) => this.name(a).localeCompare(this.name(b)));
    if (w[0] === "w" && w[2] === "tv" && w[3] === "0") {
      const pw = (e) => (domain(e) === "remote" ? (this.learns(e) ? 0 : 2) : this.irPlayer(e) ? 1 : isBtn(e) && this.powery(this.stepWords({ e })) ? 1 : 3);
      const keep = ids.filter((e) => domain(e) !== "media_player" || this.irPlayer(e)); ids.length = 0; ids.push(...keep.sort((a, b) => pw(a) - pw(b)));
    }
    if (w[0] === "t") for (let n = ids.length - 1; n >= 0; n--) if (this.irPlayer(ids[n])) ids.splice(n, 1); // only sends IR: it can't say
    if (w[0] === "t") { // the likely ones first: TVs, then power sensors
      const rank = (e) => { const c = (this.st(e).attributes || {}).device_class; return c === "tv" ? 0 : c === "power" ? 1 : 2; };
      const keep = ids.filter((e) => domain(e) !== "sensor" || rank(e) === 1 || q); ids.length = 0; ids.push(...keep.sort((a, b) => rank(a) - rank(b)));
    }
    const irB = w[0] === "w" && (w[3] === "remote" || w[3] === "player" || w[3] === "volume" || /^x?\d+$/.test(w[3])) ? (e) => this.built(e) : () => false;
    const rem = w[0] === "w" && w[3] === "remote";
    let h = cSw && this.pickSw ? '<div class="pmode"><div class="chip" data-act="p-sw" data-v="0">' + line("chevl") + 'Aircons</div><span class="hint">Switches &amp; fans for Comfort</span></div>' : "";
    if (rem) {
      // a remote can be any device with buttons, not only a remote / media player entity
      const r = this.stepOpts("manual.all", "ir"), devs = this.irDevs(r.opts), used = devs.filter((x) => NOT_REMOTE.indexOf(x.group) < 0).map((x) => x.e), row = (d, n, s) => '<div class="rm" data-act="p-dev" data-v="' + esc(d) + '"><b>' + esc(n) + "</b><small>" + esc(s) + "</small></div>";
      const sec = (x) => '<div class="lbl" style="padding:12px 4px 4px">' + esc(x) + "</div>"; let hit = devs.filter((x) => !q || x.name.toLowerCase().indexOf(q) >= 0);
      if (!q) h += row("", "Pick each button myself", "Any button, script, scene or switch");
      if (r.loading) h += '<div class="hint" style="text-align:left">Reading your devices\u2026</div>';
      hit = hit.filter((x) => NOT_REMOTE.indexOf(x.group) < 0);
      hit.map((x) => x.group).filter((x, n, a) => a.indexOf(x) === n).forEach((g) => (h += sec(g) + hit.filter((x) => x.group === g).map((x) => row(x.d, x.name, x.n + (x.n === 1 ? " button" : " buttons"))).join("")));
      for (let n = ids.length - 1; n >= 0; n--) if (domain(ids[n]) === "media_player" && used.indexOf(ids[n]) >= 0) ids.splice(n, 1); // already listed as a device
      ids.sort((a, b) => (domain(b) === "remote") - (domain(a) === "remote"));
      if (ids.length) h += sec("Remotes and media players");
      if (!ids.length && (hit.length || !q)) return h;
    }
    const cf = this.codeFor();
    if (cf) {
      // any code of any device first, then what isn't listed under a device
      const seen = [], c = this.codeList(cf, q.trim(), seen); h += c;
      for (let n = ids.length - 1; n >= 0; n--) if (seen.indexOf(ids[n]) >= 0) ids.splice(n, 1);
      if (c && !ids.length) return h;
      if (ids.length) h += '<div class="lbl" style="padding:12px 4px 4px">' + (cf === "k" ? "Buttons, scripts and scenes" : cf === "off" ? "Buttons" : "Devices") + "</div>";
    }
    ids.slice(0, 200).forEach((e) => (h += '<div class="rm" data-act="p-add" data-e="' + esc(e) + '"><b>' + esc(this.name(e)) + "</b><small>" + (irB(e) ? "Learned in IR Builder \u00b7 " : "") + esc(e) + "</small></div>"));
    if (!ids.length) h += '<div class="empty">Nothing ' + (q ? "matches" : "left to add") + ".</div>";
    if (cSw && !this.pickSw) h += '<div class="pmore" data-act="p-sw" data-v="1">' + line("fan") + "<div><b>Show switches &amp; fans</b><small>For a fan or heater that\u2019s just a switch</small></div>" + line("chevr") + "</div>";
    return h;
  }
  pickArr(create) {
    const w = this.pick.split(":"), d = this.draft;
    if (w[0] === "h") {
      if (w[1] === "weather") return d.weather ? [d.weather] : [];
      if (w[1] === "solar") { const v = ((d.solar || {}).e || {})[w[2]]; return v ? [v] : []; }
      if (w[1] === "ptemp") { const v = (d.status || {}).temp; return v ? [v] : []; }
      if (w[1] === "gset" || w[1] === "gtemp") { const v = ((d.geysers || {})[w.slice(2).join(":")] || {})[w[1].slice(1)]; return v ? [v] : []; }
      if (w[1] === "gsensor") { const v = (d.garageSensors || {})[w.slice(2).join(":")]; return v ? [v] : []; }
      if (w[1] === "people") { d.people = d.people || { on: true, list: [] }; if (!Array.isArray(d.people.list)) d.people.list = []; return d.people.list; }
      if (create && !Array.isArray(d[w[1]])) d[w[1]] = [];
      return d[w[1]];
    }
    const rm = d.rooms[Number(w[0])];
    if (create && !Array.isArray(rm[w[1]])) rm[w[1]] = [];
    return rm[w[1]];
  }
  importPanel(id) {
    this._hass.callWS({ type: "ar_nspanel_pro/get_config", device_id: id }).then((c) => {
      const dv = (c && c.device) || {}, el = dv.elegant || {}, rs = dv.residence || {};
      const L = (v) => (Array.isArray(v) ? v : []).filter((e) => typeof e === "string" && e.indexOf("rtsp:") !== 0);
      const rooms = (Array.isArray(el.rooms) && el.rooms.length ? el.rooms : [Object.assign({ name: el.title || "Home" }, el)]).map((r, i) => {
        const o = { name: r.name || "Room " + (i + 1) };
        ROOM_KEYS.forEach((k) => (o[k] = L(r[k])));
        if (r.rsImage) o.image = r.rsImage;
        if (Array.isArray(r.rsWatch) && r.rsWatch.length) o.sources = JSON.parse(JSON.stringify(r.rsWatch));
        if (r.rsWatchPower && typeof r.rsWatchPower === "object") o.watchPower = JSON.parse(JSON.stringify(r.rsWatchPower));
        return o;
      });
      if (el.wholeHouse) rooms.unshift({ whole: true, name: "Whole House" });
      const rtsp = (Array.isArray(el.rtsp) ? el.rtsp : []).filter((x) => x && typeof x.url === "string" && x.url).map((x, i) => ({ name: x.name || "Camera " + (i + 1), url: x.url }));
      this.draft = { rooms, cameras: L(el.cameras), rtsp, security: L(el.security), utilities: el.utilitiesOn ? L(el.utilities) : [], utilGroups: el.utilitiesOn && el.utilGroups && typeof el.utilGroups === "object" ? el.utilGroups : undefined, utilPage: ["slider", "glass", "icons"].indexOf(rs.utilPage) >= 0 ? rs.utilPage : undefined, utilRooms: this.draft && this.draft.utilRooms, lightTypes: rs.lightTypes || {}, lightTone: rs.lightTone, houseImage: rs.houseImage, weather: this.draft && this.draft.weather };
      this.dirty = true;
      this.sOpen = 0;
      this._toast("Copied " + rooms.length + (rooms.length === 1 ? " room" : " rooms") + ": check it, then Save");
      this._render(true);
    }).catch(() => this._toast("Couldn't read that panel"));
  }
  // Names: the dash's own name for any device on it (lights, aircons, speakers, TVs...)
  namesHtml(d) {
    const groups = [];
    const add = (label, arr) => { const es = (arr || []).filter((e) => typeof e === "string" && e.indexOf("rtsp:") !== 0); if (!es.length) return; const g = groups.filter((x) => x[0] === label)[0]; if (g) es.forEach((e) => g[1].indexOf(e) < 0 && g[1].push(e)); else groups.push([label, es.slice()]); };
    (d.rooms || []).forEach((rm) => SETUP_CATS.forEach((c) => add(c[1], rm[c[0]])));
    HOUSE_CATS.forEach((c) => add(c[1], d[c[0]]));
    const n = groups.reduce((a, g) => a + g[1].length, 0);
    let h = '<div class="it' + (this.namesOpen ? " open" : "") + '" style="margin-top:14px"><div class="ih" data-act="s-names"><span class="now">' + line("pencil") + "</span><b>Names</b><small>" + n + " devices</small></div>";
    if (this.namesOpen) {
      h += '<div class="sbody"><div class="hint" style="text-align:left;padding:0">The name every phone shows for each device. Leave it empty to use the Home Assistant name.</div>';
      groups.forEach((g) => {
        h += '<div class="lbl">' + esc(g[0]) + "</div>";
        g[1].forEach((e) => { const v = this.nameDraft && e in this.nameDraft ? this.nameDraft[e] : (this.conf.names || {})[e] || ""; h += '<input class="inp" data-in="nm" data-e="' + esc(e) + '" value="' + esc(v) + '" placeholder="' + esc(this.haName(e)) + '" maxlength="40">'; });
      });
      h += "</div>";
    }
    return h + "</div>";
  }
  saveSetup() {
    const nd = this.nameDraft; this.nameDraft = null;
    // names first (they're kept on their own), then the rest of the setup
    const names = nd && Object.keys(nd).length ? this._hass.callWS({ type: "ar_4c_dash/set_names", names: nd }).catch((er) => this._toast(er && er.message ? er.message : "Couldn't save the names")) : Promise.resolve();
    const want = this.draft.utilPage, wantS = this.draft.solar && this.draft.solar.mode !== "off" && this.draft.solar.mode;
    names.then(() => this._hass.callWS({ type: "ar_4c_dash/save", config: this.draft, home: this.homeId() })).then((res) => {
      if (res && res.config) { this.all = res.config; this.pickHome(); } else this.conf = this.draft;
      this.draft = JSON.parse(JSON.stringify(this.conf));
      this.dirty = false;
      this._setup();
      // an older version still running in Home Assistant drops what it doesn't know
      this._toast((want && this.conf.utilPage !== want) || (wantS && (this.conf.solar || {}).mode !== wantS) ? "Not everything was saved: Home Assistant still runs an older 4C Dash" : "Saved: every phone shows it now");
      this._render(true);
    }).catch((e) => this._toast(e && e.message ? e.message : "Couldn't save"));
  }

  // ---- the installer's logo (admins set it in Look; every phone shows it) -----------
  brand() { const b = (this.conf && this.conf.brand) || {}; return b; }
  brandHtml() {
    const b = this.brand();
    return b.on && b.src ? '<img class="brand ' + (b.size || "s") + (b.tone === "white" ? " wh" : "") + '" alt="" src="' + esc(b.src) + '">' : "";
  }
  setBrand(b) {
    if (!b) return;
    this.conf.brand = b;
    if (this.all) (this.all.homes || []).forEach((h) => { if (h.conf) h.conf.brand = b; });
  }
  brandSetupHtml() {
    const b = this.brand(), on = !!(b.on && b.src);
    let h = '<div class="lbl" style="padding:6px 4px">Your logo</div><div class="card" style="gap:12px;margin-bottom:14px">' +
      '<div class="row"><div style="flex:1"><div style="font-size:15px">Show your logo</div><div class="hint" style="text-align:left;padding:2px 0 0">Bottom right of the home screen, on every phone and in every home.</div></div><div class="sw' + (on ? " on" : "") + '" data-act="r-brand-on"></div></div>' +
      '<input type="file" accept="image/*" data-in="brandfile" hidden>';
    if (b.src) {
      h += '<div class="bprev"><img alt="" src="' + esc(b.src) + '" class="brand ' + (b.size || "s") + (b.tone === "white" ? " wh" : "") + '"></div>' +
        '<div class="segf">' + [["as", "As uploaded"], ["white", "White"]].map((x) => '<div class="' + ((b.tone || "as") === x[0] ? "on" : "") + '" data-act="r-brand-tone" data-v="' + x[0] + '">' + x[1] + "</div>").join("") + "</div>" +
        '<div class="segf">' + [["s", "Small"], ["m", "Medium"], ["l", "Large"]].map((x) => '<div class="' + ((b.size || "s") === x[0] ? "on" : "") + '" data-act="r-brand-size" data-v="' + x[0] + '">' + x[1] + "</div>").join("") + "</div>" +
        '<div class="wrapc" style="justify-content:flex-start"><div class="chip" data-act="r-brand-up">' + line("plus") + 'Change logo</div><div class="chip" data-act="r-brand-del" style="color:#ff9a8a">' + line("x") + "Remove</div></div>";
    } else if (this._brandAsk) {
      h += '<div class="addb" data-act="r-brand-up" style="margin-top:0">' + line("plus") + "Upload your logo</div>";
    }
    return h + "</div>";
  }
  brandOp(msg, txt) {
    this._hass.callWS(Object.assign({ type: "ar_4c_dash/set_brand" }, msg)).then((r) => { this.setBrand(r && r.brand); if (txt) this._toast(txt); this._render(true); }).catch((er) => this._toast(er && er.message ? er.message : "Couldn't save"));
  }

  // ---- homes: several homes on one Home Assistant ----------------------------------
  // the config from Home Assistant has the homes this person may use; the dash
  // shows one at a time (this.conf), so everything else works as before
  pickHome() {
    const hs = (this.all && this.all.homes) || [];
    this.homes = hs;
    const h = hs.filter((x) => x.id === this.P.home)[0] || hs[0];
    this.hm = h || null;
    this.noHome = !h;
    this.conf = h ? Object.assign({}, h.conf) : { rooms: [] };
  }
  homeId() { return this.hm ? this.hm.id : "h1"; }
  multiHome() { return (this.homes || []).length > 1; }
  wkey(room) { return this.homeId() === "h1" ? String(room) : this.homeId() + ":" + room; }
  homeImg(h) {
    const c = (h && h.conf) || {};
    return this.url(c.houseImage) || this.url(((c.rooms || []).filter((r) => r.image)[0] || {}).image) || BASE + "/backgrounds/thumbs/villa.jpg?v=" + VERSION;
  }
  setHome(id) {
    if (this.homeId() === id) return;
    this.P.home = id; this.P.room = 0; this._save();
    devRoomPut(this._uid(), { home: id, room: 0 });
    this.pickHome(); this._setup(); this._seen = null;
    // Setup stays open on the other home, with a fresh draft (never the last home's)
    const keep = this.sheet === "settings";
    this.draft = null; this.dirty = false; this.pick = null;
    this.page = "home"; this.sheet = keep ? "settings" : null; this.wv = null; this.tdraft = null; this.sdraft = null;
    this.rt = {}; this.rtLoad();
  }
  roomsSheet() {
    let h = "";
    if (this.multiHome()) {
      h += '<div class="ghd">Home</div>';
      this.homes.forEach((hm) => {
        const on = hm.id === this.homeId(), n = ((hm.conf && hm.conf.rooms) || []).filter((r) => !r.whole && !r.hid).length;
        h += '<div class="hcard' + (on ? " on" : "") + '" data-act="r-home" data-v="' + esc(hm.id) + '" style="background-image:url(&quot;' + esc(this.homeImg(hm)) + '&quot;)"><div class="av">' + line("home") + "</div><div><b>" + esc(hm.name) + "</b><small>" + n + (n === 1 ? " room" : " rooms") + "</small></div>" + (on ? '<div class="ck">' + line("chevr") + "</div>" : "") + "</div>";
      });
      h += '<div class="ghd">Rooms in ' + esc(this.hm.name) + "</div>";
    }
    this.rooms.forEach((r, i) => {
      if (r.hid) return;
      const n = r.lights.filter((e) => this.isOn(e)).length;
      h += '<div class="rm' + (i === this.ri ? " on" : "") + '" data-act="room" data-v="' + i + '"><b>' + esc(r.name) + "</b><small>" + (r.lights.length ? (n ? n + " on" : "Lights off") : "") + "</small></div>";
    });
    return '<div class="sheet"><div class="shh"><b>' + (this.multiHome() ? "Homes &amp; rooms" : "Rooms") + '</b><div class="ib" data-act="close">' + line("x") + '</div></div><div class="shb">' + h + "</div></div>";
  }
  // Setup: the homes (admins). Changes here save straight away.
  homesSetupHtml() {
    const hs = this.homes || [];
    const users = this.haUsers;
    if (!users && !this._usersAsked) {
      this._usersAsked = true;
      this._hass.callWS({ type: "ar_4c_dash/users" }).then((u) => { this.haUsers = u || []; this._render(true); }).catch(() => { this.haUsers = []; });
    }
    let h = '<div class="lbl" style="padding:10px 4px 2px">Homes</div><div class="hint" style="text-align:left;padding:2px 4px 4px">More than one home on this Home Assistant (e.g. a main house and a cottage). Each home has its own rooms, cameras, alarm, timers and scenes. Setup below is for <b style="color:var(--fg);font-weight:500">' + esc(this.hm ? this.hm.name : "Home") + "</b>; switch homes with the room name at the top.</div>";
    hs.forEach((hm, i) => {
      const open = this.hOpen === hm.id;
      const who = hm.users && hm.users.length ? hm.users.length + (hm.users.length === 1 ? " person" : " people") : "Everyone";
      h += '<div class="it' + (open ? " open" : "") + '"><div class="ih" data-act="r-hopen" data-v="' + esc(hm.id) + '"><span class="now">' + line("home") + "</span><b>" + esc(hm.name) + (hm.id === this.homeId() ? ' <small style="color:var(--acc)">\u00b7 open</small>' : "") + "</b><small>" + esc(who) + "</small></div>";
      if (open) {
        h += '<div class="sbody"><div class="row"><input class="inp" data-in="r-hname" data-v="' + esc(hm.id) + '" value="' + esc(hm.name) + '" maxlength="40" placeholder="Home name"><div class="chip" data-act="r-hrename" data-v="' + esc(hm.id) + '">Rename</div></div>';
        h += '<div class="lbl">Who can use it</div><div class="hint" style="text-align:left;padding:0">None ticked: everyone. Admins always can.</div><div class="wrapc" style="justify-content:flex-start">';
        (users || []).filter((u) => !u.admin).forEach((u) => {
          const on = (hm.users || []).indexOf(u.id) >= 0;
          h += '<div class="chip' + (on ? " on" : "") + '" data-act="r-huser" data-v="' + esc(hm.id) + '" data-e="' + esc(u.id) + '">' + esc(u.name) + "</div>";
        });
        if (users && !users.filter((u) => !u.admin).length) h += '<div class="hint" style="padding:0">No non-admin logins yet (Settings \u203a People).</div>';
        h += "</div>";
        if (hm.id !== this.homeId()) h += '<div class="chip" data-act="r-home" data-v="' + esc(hm.id) + '" style="align-self:flex-start">' + line("chevr") + "Open this home to set it up</div>";
        if (i > 0) h += '<div class="chip" data-act="r-hdel" data-v="' + esc(hm.id) + '" style="align-self:flex-start;color:#ff9a8a">' + line("x") + (this.hDel === hm.id ? "Tap again: remove " + esc(hm.name) + ", its rooms, timers and scenes" : "Remove this home") + "</div>";
        h += "</div>";
      }
      h += "</div>";
    });
    h += '<div class="chip" style="border-style:dashed;margin-top:10px;align-self:flex-start" data-act="r-hadd">' + line("plus") + "Add a home</div>";
    return h;
  }
  // Setup: who sees what (admins always see everything): pick a person, then the
  // rooms and pages they see. Saves straight away.
  accPages() {
    const c = this.conf || {};
    return [["timers", "Timers"], ["scenes", "Scenes"], ["cameras", "Cameras"], ["security", "Security"], ["garage", "Garage"], ["utilities", "Utilities"]]
      .filter((k) => HOUSE_KEYS.indexOf(k[0]) < 0 || list(c[k[0]]).length || (k[0] === "cameras" && (c.rtsp || []).length) || (k[0] === "utilities" && this.solarCfg()));
  }
  // the ids of the only rooms someone sees in this home, or null: all of them
  accOnly(uid) { const o = ((this.all && this.all.onlyRooms) || {})[uid]; return (o && o[this.homeId()]) || null; }
  // in the drop-down: "2 of 6 rooms, no Scenes"
  accSees(u) {
    const hf = (this.all && this.all.hideFrom) || {}, only = this.accOnly(u.id), rs = (this.conf && this.conf.rooms) || [], a = [];
    if (only) {
      const on = rs.filter((r) => only.indexOf(r.id) >= 0);
      a.push(!on.length ? "no rooms" : on.length === 1 ? on[0].name + " only" : on.filter((r) => !r.whole).length + " of " + rs.filter((r) => !r.whole).length + " rooms");
    }
    const no = this.accPages().filter((k) => list(hf[k[0]]).indexOf(u.id) >= 0).map((k) => k[1]);
    if (no.length) a.push(no.length > 2 ? no.length + " pages hidden" : "no " + no.join(" or "));
    return a.join(", ") || "sees everything";
  }
  accessHtml() {
    const all = this.haUsers, hf = (this.all && this.all.hideFrom) || {}, hint = (x) => '<div class="hint" style="text-align:left;padding:6px 4px 0">' + x + "</div>";
    let h = '<div class="lbl" style="padding:18px 4px 2px">Who sees what</div><div class="hint" style="text-align:left;padding:2px 4px 6px">Everyone sees everything, until you change it for someone (the kids, a guest). Choose a person, then their rooms and pages. Saves straight away.</div>';
    if (!all) return h + hint("Reading the people who log in\u2026");
    if (!all.length) return h + hint("Couldn\u2019t read the people who log in. Close Setup and open it again.");
    const us = all.filter((u) => !u.admin), ad = all.filter((u) => u.admin), me = us.filter((u) => u.id === this.accU)[0];
    h += '<select class="inp sel" style="width:100%" aria-label="Choose a person" data-in="accu"><option value="">Choose a person\u2026</option>' +
      us.map((u) => '<option value="' + esc(u.id) + '"' + (u === me ? " selected" : "") + ">" + esc(u.name) + " \u00b7 " + esc(this.accSees(u)) + "</option>").join("") +
      (ad.length ? '<optgroup label="Admins always see everything">' + ad.map((u) => "<option disabled>" + esc(u.name) + "</option>").join("") + "</optgroup>" : "") + "</select>";
    if (!us.length) return h + hint("Everyone who logs in is an admin, and admins always see everything. Give each kid their own login that isn\u2019t an administrator (Home Assistant \u203a Settings \u203a People), then choose them here.");
    if (!me) return h;
    const rs = ((this.conf && this.conf.rooms) || []).filter((r) => r.id), only = this.accOnly(me.id), pend = !only && this.accPend === me.id, some = !!only || pend;
    const whole = rs.filter((r) => r.whole)[0], noWhole = !!only && !!whole && only.indexOf(whole.id) < 0;
    const chip = (no, act, v, name) => '<div class="chip' + (no ? " no" : " on") + '" data-act="' + act + '" data-v="' + esc(v) + '" data-e="' + esc(me.id) + '">' + line(no ? "x" : "check") + esc(name) + "</div>";
    h += '<div class="card" style="background:transparent;padding:14px 12px;gap:10px;margin-top:8px">';
    if (rs.length) {
      h += '<div class="lbl" style="padding:0">Rooms' + (this.multiHome() ? " in " + esc(this.hm.name) : "") + "</div>" +
        '<div class="segf"><div class="' + (some ? "" : "on") + '" data-act="r-accr" data-v="all" data-e="' + esc(me.id) + '">All rooms</div><div class="' + (some ? "on" : "") + '" data-act="r-accr" data-v="some" data-e="' + esc(me.id) + '">Only chosen rooms</div></div>';
      if (some) {
        h += '<div class="wrapc accp" style="justify-content:flex-start">' + rs.map((r) => chip(!(only && only.indexOf(r.id) >= 0), "r-accroom", r.id, r.name)).join("") + "</div>" +
          '<div class="hint" style="text-align:left;padding:0">' + (pend ? "Tap the rooms " + esc(me.name) + " may see. Nothing changes until you choose the first one."
            : (!whole ? "" : noWhole ? "Without Whole House, " + esc(me.name) + " has no whole-house scenes" + ((this.conf || {}).utilRooms ? " or garage" : ", garage or utilities") + ". " : "Whole House only has the rooms chosen here. ") + "A room you add later stays hidden until you choose it.") + "</div>";
      }
    }
    // garage and utilities are on Whole House: without it there is nothing to choose
    const pages = this.accPages().filter((k) => !(noWhole && (k[0] === "garage" || (k[0] === "utilities" && !(this.conf || {}).utilRooms))));
    return h + '<div class="lbl" style="padding:' + (rs.length ? "6px" : "0") + ' 0 0">Pages</div><div class="wrapc accp" style="justify-content:flex-start">' + pages.map((k) => chip(list(hf[k[0]]).indexOf(me.id) >= 0, "r-acc", k[0], k[1])).join("") + "</div></div>";
  }
  homesOp(msg, done) {
    this._hass.callWS(Object.assign({ type: "ar_4c_dash/homes" }, msg)).then((res) => {
      if (res && res.config) { this.all = res.config; this.pickHome(); }
      if (done) done(res);
      this._render(true);
    }).catch((er) => this._toast(er && er.message ? er.message : "Couldn't save"));
  }

  // ---- timers and the household's own scenes (made on the dash) ---------------------
  // the devices a timer or scene may use: this home's lights, aircons, curtains,
  // speakers and simple utilities (Home Assistant checks the same list)
  rtDevs() {
    const c = this.conf || {}, out = [], seen = {};
    const add = (e, room) => { if (typeof e === "string" && TIMER_SVC[domain(e)] && !seen[e]) { seen[e] = 1; out.push({ e, room }); } };
    (c.rooms || []).forEach((r) => { if (!r.whole) ["lights", "climate", "shades", "music"].forEach((k) => list(r[k]).forEach((e) => add(e, r.name || "Room"))); });
    list(c.utilities).forEach((e) => add(e, "Utilities"));
    return out;
  }
  rtLoad(kind) {
    const hid = this.homeId();
    (kind ? [kind] : ["timer", "scene"]).forEach((k) => {
      if (this.kept(k + "s")) { (this.rt = this.rt || {})[k] = []; return; } // not for this person
      this._hass.callWS({ type: "ar_4c_dash/routines", op: "list", kind: k, home: hid }).then((items) => {
        if (this.homeId() !== hid) return;
        this.rt = this.rt || {};
        this.rt[k] = (items || []).sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
        this._watch = null;
        this._render(true);
      }).catch(() => { this.rt = this.rt || {}; this.rt[k] = []; });
    });
  }
  rtEnts() {
    const r = this.rt || {}, out = [];
    ["timer", "scene"].forEach((k) => (r[k] || []).forEach((x) => { const e = this.rtEntity(k, x); if (e) out.push(e); }));
    return out;
  }
  rtEntity(kind, x) {
    if (x.entity_id && this.st(x.entity_id)) return x.entity_id;
    const d = kind === "timer" ? "automation." : "scene.";
    return Object.keys(this._hass.states).filter((e) => e.indexOf(d) === 0 && this._hass.states[e].attributes.id === x.id)[0] || x.entity_id || null;
  }
  onOff(devs) {
    const ds = {}; (devs || []).forEach((e) => (ds[domain(e)] = 1));
    const k = Object.keys(ds);
    if (k.length && k.every((d) => d === "cover")) return { on: "Open", off: "Close", s: ["Open", "Close"] };
    if (ds.cover) return { on: "On / open", off: "Off / close", s: ["On", "Off"] };
    return { on: "Turn on", off: "Turn off", s: ["On", "Off"] };
  }
  whenTxt(ev) {
    if (ev.w === "time") return "at " + ev.at;
    return ev.off ? Math.abs(ev.off) + " min " + (ev.off < 0 ? "before " : "after ") + ev.w : "at " + ev.w;
  }
  daysTxt(d) {
    if (!d || !d.length || d.length === 7) return "";
    if (d.length === 5 && d.indexOf("sat") < 0 && d.indexOf("sun") < 0) return "Weekdays";
    if (d.length === 2 && d.indexOf("sat") >= 0 && d.indexOf("sun") >= 0) return "Weekends";
    return DAYS.filter((x) => d.indexOf(x[0]) >= 0).map((x) => x[2]).join(", ");
  }

  pTimers() {
    const items = (this.rt || {}).timer;
    if (!items) { this.rtLoad("timer"); return '<div class="scroll"><div class="empty">Loading\u2026</div></div>'; }
    let h = "";
    items.forEach((x, i) => {
      let m = null; try { m = parseTimer(x.config); } catch (er) { m = null; }
      const e = this.rtEntity("timer", x), s = e && this.st(e), on = !!s && s.state === "on";
      if (!m) {
        h += '<div class="card"><div class="rt off"><div class="av">' + line("timers") + '</div><div class="tx"><b>' + esc(x.name || "Timer") + "</b><small>" + esc(x.reason || "Made somewhere else: change it in Home Assistant") + "</small></div></div></div>";
        return;
      }
      const lab = this.onOff(m.devs);
      const evs = m.ev.map((ev) => "<em>" + (ev.o === "on" ? lab.s[0] : lab.s[1]) + "</em> " + esc(this.whenTxt(ev).replace(/^at /, "")) + (this.daysTxt(ev.days) ? " \u00b7 " + this.daysTxt(ev.days) : "")).join("<br>");
      const chips = m.devs.slice(0, 6).map((d) => "<span>" + line(this.devCat(d)) + esc(this.name(d)) + "</span>").join("") + (m.devs.length > 6 ? "<span>+" + (m.devs.length - 6) + "</span>" : "");
      h += '<div class="card"><div class="rt' + (on ? "" : " off") + '"><div class="av" data-act="r-tedit" data-v="' + i + '">' + line("timers") + '</div><div class="tx" data-act="r-tedit" data-v="' + i + '"><b>' + esc(x.name || "Timer") + "</b><small>" + evs + '</small><div class="devs">' + chips + '</div></div><div class="sw' + (on ? " on" : "") + '" data-act="r-ttog" data-e="' + esc(e || "") + '"></div></div></div>';
    });
    if (!h) h = '<div class="empty">' + (this.rtDevs().length ? "No timers yet.<br><br>Switch lights, curtains, plugs and more on and off by themselves: at a time, at sunrise or at sunset." : "Nothing to put on a timer yet: lights, curtains and plugs are added in Setup.") + "</div>";
    const n = items.filter((x) => { const e = this.rtEntity("timer", x), s = e && this.st(e); return s && s.state === "on"; }).length;
    return '<div class="scroll">' + h + '</div><div class="bot">' + (this.rtDevs().length ? '<div class="pill gold" data-act="r-tnew">' + line("plus") + "New timer</div>" : "<span></span>") + '<span class="lbl">' + (items.length ? n + " of " + items.length + " on" : "") + "</span></div>";
  }
  devCat(e) {
    const d = domain(e);
    return d === "cover" ? "shades" : d === "climate" ? "climate" : d === "media_player" ? "music" : d === "light" ? "lights" : "power";
  }
  // choose devices: this home's devices by room, tap to tick
  devPicker(sel, act) {
    const rooms = this.sRooms(), open = this.tdraft.open || (this.tdraft.open = { [this.room().name || ""]: true });
    let h = "";
    rooms.forEach((rm, ri) => {
      const n = rm.devs.filter((e) => sel.indexOf(e) >= 0).length, op = !!open[rm.name];
      h += '<div class="serm' + (op ? " open" : "") + '"><div class="sermh" data-act="r-tfold" data-v="' + ri + '"><b>' + esc(rm.name) + '</b><span class="cnt' + (n ? " has" : "") + '">' + (n ? n + " chosen" : rm.devs.length + (rm.devs.length === 1 ? " device" : " devices")) + '</span><span class="chev">' + line("down") + "</span></div>";
      if (op) h += '<div class="tmrl">' + rm.devs.map((e) => {
        const on = sel.indexOf(e) >= 0;
        return '<div class="pkr' + (on ? " on" : "") + '" data-act="' + act + '" data-e="' + esc(e) + '">' + line(this.devCat(e)) + "<span>" + esc(this.name(e)) + '</span><i class="tick">' + (on ? line("check") : "") + "</i></div>";
      }).join("") + "</div>";
      h += "</div>";
    });
    return h ? '<div class="tmr">' + h + "</div>" : '<div class="hint">No devices in this home yet.</div>';
  }
  timerSheet() {
    const t = this.tdraft, lab = this.onOff(t.devs);
    let h = '<div class="lbl" style="padding:6px 4px">Name</div><input class="inp" data-in="r-tname" value="' + esc(t.name) + '" placeholder="e.g. Garden lights" maxlength="60">';
    h += '<div class="lbl" style="padding:18px 4px 6px">Devices</div>';
    if (t.pick) h += this.devPicker(t.devs, "r-tdev") + '<div class="pill gold" data-act="r-tpick" style="justify-content:center;margin-top:10px">Done</div>';
    else {
      h += t.devs.length ? '<div class="card" style="padding:4px 14px;gap:0">' + t.devs.map((e) => '<div class="row urow"><span class="tsv">' + line(this.devCat(e)) + '</span><span style="flex:1">' + esc(this.name(e)) + '</span><span class="tsx" data-act="r-tdev" data-e="' + esc(e) + '">' + line("x") + "</span></div>").join("") + "</div>" : "";
      h += '<div class="addb" data-act="r-tpick">' + line("plus") + (t.devs.length ? "Add or remove devices" : "Choose lights, curtains or plugs") + "</div>";
      if (t.devs.length) h += '<div class="wrapc" style="margin-top:10px;flex-wrap:nowrap"><div class="pill" style="flex:1;justify-content:center" data-act="r-tnow" data-v="on">' + line("power") + esc(lab.on) + ' now</div><div class="pill" style="flex:1;justify-content:center" data-act="r-tnow" data-v="off">' + line("power") + esc(lab.off) + " now</div></div>";
    }
    h += '<div class="lbl" style="padding:20px 4px 6px">Times</div>';
    t.ev.forEach((ev, i) => {
      h += '<div class="card ev' + (ev.o === "on" ? "" : " of") + '" style="margin-top:10px"><div class="evh">' + line(ev.w === "time" ? "timers" : ev.w === "sunrise" ? "sunup" : "sundn") + "<b>" + esc((ev.o === "on" ? lab.on : lab.off) + " " + this.whenTxt(ev)) + '</b><span class="tsx" data-act="r-tdel-ev" data-v="' + i + '">' + line("x") + "</span></div>" +
        '<div class="segf">' + [["on", lab.on], ["off", lab.off]].map((o) => '<div class="' + (ev.o === o[0] ? "on" : "") + '" data-act="r-tset" data-v="' + i + ":o:" + o[0] + '">' + esc(o[1]) + "</div>").join("") + "</div>" +
        '<div class="segf">' + [["time", "Time"], ["sunrise", "Sunrise"], ["sunset", "Sunset"]].map((w) => '<div class="' + (ev.w === w[0] ? "on" : "") + '" data-act="r-tset" data-v="' + i + ":w:" + w[0] + '">' + w[1] + "</div>").join("") + "</div>" +
        (ev.w === "time"
          ? '<input class="inp tin" type="time" data-in="r-tat" data-v="' + i + '" value="' + esc(ev.at) + '">'
          : '<div class="row" style="justify-content:space-between"><div class="ib" data-act="r-toff" data-v="' + i + ':-15">' + line("minus") + '</div><div class="tbig">' + (ev.off ? Math.abs(ev.off) + " min " + (ev.off < 0 ? "before" : "after") : "Exactly at " + ev.w) + '</div><div class="ib" data-act="r-toff" data-v="' + i + ':15">' + line("plus") + "</div></div>") +
        '<div class="dch">' + DAYS.map((d) => '<div class="' + (ev.days.indexOf(d[0]) >= 0 ? "on" : "") + '" data-act="r-tday" data-v="' + i + ":" + d[0] + '">' + d[1] + "</div>").join("") + '</div><div class="hint" style="text-align:left;padding:0 2px">' + (this.daysTxt(ev.days) || "Every day") + "</div></div>";
    });
    h += '<div class="addb" data-act="r-tadd">' + line("plus") + "Add a time</div>";
    h += '<div class="pill gold" data-act="r-tsave" style="justify-content:center;margin-top:16px;height:48px">' + (this.busy ? "Saving\u2026" : "Save timer") + "</div>";
    if (t.id) h += '<div class="pill" data-act="r-tdelete" style="justify-content:center;margin-top:10px;color:#ff9a8a">' + line("x") + (this.delAsk ? "Tap again to delete" : "Delete timer") + "</div>";
    return '<div class="sheet"><div class="shh"><b>' + (t.id ? "Edit timer" : "New timer") + '</b><div class="ib" data-act="close">' + line("x") + '</div></div><div class="shb">' + h + "</div></div>";
  }

  // Scenes: the room's scenes as set up, then the household's own; each one a picture
  scenePic(key, name, icon) {
    const v = ((this.conf && this.conf.scenePics) || {})[key];
    if (v) return v;
    const n = String(name || "").toLowerCase(), g = SCENE_GUESS.filter((x) => x[0].test(n))[0];
    if (g) return "pic:" + g[2];
    if (icon && ICON_PIC[icon] && icon !== "sparkle") return "pic:" + ICON_PIC[icon];
    let k = 0; for (let i = 0; i < n.length; i++) k = (k * 31 + n.charCodeAt(i)) >>> 0;
    return "pic:" + SCENE_NEW[k % SCENE_NEW.length][0];
  }
  sceneTile(o) {
    return '<div class="scn" data-act="' + o.act + '" data-e="' + esc(o.e || "") + '" style="--c:' + scenePicCol(o.pic) + ";background-image:url(&quot;" + esc(scenePicSrc(o.pic)) + '&quot;)"><span class="si">' + line(LINE[o.icon] ? o.icon : "sparkle") + '</span><div><span class="sct">' + esc(o.name) + "</span>" + (o.sub ? "<small>" + esc(o.sub) + "</small>" : "") + "</div>" +
      (o.edit != null ? '<b class="sed" data-act="r-sedit" data-v="' + o.edit + '">' + line("pencil") + "</b>" : "") + '<span class="sok">' + line("check") + "On</span></div>";
  }
  roomScenes() {
    let h = "";
    this.room().scenes.forEach((e) => {
      const n = this.name(e), g = SCENE_GUESS.filter((x) => x[0].test(n.toLowerCase()))[0];
      h += this.sceneTile({ act: "scene", e, name: n, icon: g ? g[1] : "sparkle", pic: this.scenePic(e, n) });
    });
    return h;
  }
  ownScenes(edit) {
    let o = "";
    ((this.rt || {}).scene || []).forEach((x, i) => {
      const e = this.rtEntity("scene", x);
      const ic = String((x.config && x.config.icon) || "line:sparkle").replace(/^line:/, "");
      const n = Object.keys((x.config && x.config.entities) || {}).length;
      o += this.sceneTile({ act: "r-srun", e, name: x.name || "Scene", sub: n ? n + (n === 1 ? " device" : " devices") : "", icon: ic, pic: this.scenePic(x.id, x.name, ic), edit: !edit || x.reason ? null : i });
    });
    return o;
  }
  pScenes() {
    if (!(this.rt || {}).scene) this.rtLoad("scene");
    const h = this.roomScenes();
    let o = this.ownScenes(true);
    const can = this.rtDevs().length;
    if (can) o += '<div class="scn add" data-act="r-snew">' + line("plus") + "<span>New scene</span></div>";
    return '<div class="scroll">' + (h ? '<div class="sgrid">' + h + "</div>" : "") + (o ? '<div class="ghd" style="padding:' + (h ? "14px" : "2px") + ' 4px 0">Your scenes</div><div class="sgrid">' + o + "</div>" : "") + (!h && !o ? '<div class="empty">No scenes in this room.</div>' : "") + "</div>";
  }
  // a device in a scene: its icon, and the choices it has
  sIcon(e) {
    const d = domain(e), n = this.name(e).toLowerCase();
    if (d === "light") return /lamp/.test(n) ? "lamp" : "lights";
    if (d === "cover") return /curtain|drape/.test(n) ? "curtain" : "shades";
    if (d === "climate") return "acunit";
    if (d === "media_player") return "speaker";
    if (d === "fan" || /fan/.test(n)) return "fan";
    if (/pool|pump/.test(n)) return "pool";
    return "plug";
  }
  sOpts(e) {
    const d = domain(e);
    if (d === "cover") return [["open", "Open"], ["closed", "Closed"]];
    if (d === "climate") {
      const hm = (this.st(e) || { attributes: {} }).attributes.hvac_modes;
      const has = (m) => !hm || hm.indexOf(m) >= 0;
      const ms = [["cool", "Cool"], ["heat", "Heat"]].filter((m) => has(m[0]));
      if (ms.length < 2 && has("auto")) ms.push(["auto", "Auto"]);
      return [["off", "Off"]].concat(ms);
    }
    return [["on", "On"], ["off", "Off"]];
  }
  sTxt(r) {
    if (!r) return "Not in this scene";
    const d = domain(r.e);
    if (d === "light") return r.state === "on" ? (this.dimmable(r.e) ? "On · " + (r.bri || 100) + "%" : "On") : "Off";
    if (d === "cover") return r.state === "open" ? "Open · " + (r.pos == null ? 100 : r.pos) + "%" : "Closed";
    if (d === "climate") return r.state === "off" ? "Off" : (MODE[r.state] || r.state) + " to " + (r.temp || 22) + "°";
    return r.state === "on" ? "On" : "Off";
  }
  sSum(rows) {
    const out = [], L = (f) => rows.filter(f).length;
    const on = L((r) => domain(r.e) === "light" && r.state === "on"), off = L((r) => domain(r.e) === "light" && r.state !== "on");
    if (on) out.push(["lights", on + (on === 1 ? " light on" : " lights on")]);
    if (off) out.push(["power", off + (off === 1 ? " light off" : " lights off")]);
    const cv = rows.filter((r) => domain(r.e) === "cover");
    if (cv.length) { const cl = cv.filter((r) => r.state === "closed").length; out.push(["curtain", cl === cv.length ? (cv.length === 1 ? this.name(cv[0].e) + " closed" : "Curtains closed") : cl ? "Curtains mixed" : cv.length === 1 ? this.name(cv[0].e) + " open" : "Curtains open"]); }
    rows.filter((r) => domain(r.e) === "climate").forEach((r) => out.push(["acunit", r.state === "off" ? this.name(r.e) + " off" : this.name(r.e) + " " + (r.temp || 22) + "°"]));
    const ot = L((r) => ["light", "cover", "climate"].indexOf(domain(r.e)) < 0);
    if (ot) out.push(["plug", ot + (ot === 1 ? " other" : " others")]);
    return out;
  }
  sRooms() {
    const out = [], by = {};
    this.rtDevs().forEach((x) => { if (!by[x.room]) { by[x.room] = { name: x.room, devs: [] }; out.push(by[x.room]); } by[x.room].devs.push(x.e); });
    return out;
  }
  sceneSheet() {
    const s = this.sdraft, rows = s.rows, n = rows.length, c = scenePicCol(s.pic), row = (e) => rows.filter((r) => r.e === e)[0];
    let h = '<div class="sehero" style="background-image:url(&quot;' + esc(scenePicSrc(s.pic)) + '&quot;)"><div class="hi" data-act="r-slook">' + line(LINE[s.icon] ? s.icon : "sparkle") + '<u>' + line("pencil") + '</u></div><div class="chg" data-act="r-slook">' + line(s.look ? "check" : "pencil") + (s.look ? "Done" : "Change picture") + "</div></div>";
    const sm = this.sSum(rows);
    h += '<div class="sesum">' + (sm.length ? sm.map((x) => "<div>" + line(x[0]) + esc(x[1]) + "</div>").join("") : '<div class="em">Nothing set yet</div>') + "</div>";
    if (!s.id && !s.name.trim() && !n) h += '<div class="seidea">' + SCENE_IDEAS.map((x, i) => '<div data-act="r-sidea" data-v="' + i + '"><i style="background-image:url(&quot;' + esc(scenePicSrc("pic:" + x[2])) + '&quot;)">' + line(x[1]) + "</i>" + x[0] + "</div>").join("") + "</div>";
    if (s.look) {
      h += '<div class="selook"><div class="lh">Picture</div><div class="sepg"><label>' + (s.up ? "Uploading…" : line("plus") + "Your own photo") + '<input type="file" accept="image/*" data-in="r-sfile" hidden></label>';
      if (s.pic && s.pic.indexOf("pic:") !== 0) h += '<div class="on" style="background-image:url(&quot;' + esc(s.pic) + '&quot;)"><i>' + line("check") + "</i><span>Your photo</span></div>";
      const tile = (x) => { const on = s.pic === "pic:" + x[0]; return '<div class="' + (on ? "on" : "") + '" data-act="r-spic" data-v="' + x[0] + '" style="background-image:url(&quot;' + esc(scenePicSrc("pic:" + x[0])) + '&quot;)">' + (on ? "<i>" + line("check") + "</i>" : "") + "<span>" + x[1] + "</span></div>"; };
      h += SCENE_NEW.map(tile).join("") + '</div><div class="lh">Classic</div><div class="sepg">' + SCENE_PICS.map(tile).join("") + "</div>";
      h += '<div class="lh">Icon</div><div class="seig">' + SCENE_ICONS.map((k) => '<div class="' + (s.icon === k ? "on" : "") + '" data-act="r-sicon" data-v="' + k + '">' + line(k) + "</div>").join("") + "</div></div>";
    }
    h += '<div class="selbl"><span>What it sets</span>' + (n ? '<em data-act="r-sclr">Clear all</em>' : "") + "</div>";
    h += '<div class="seqs"><div data-act="r-snow">' + line("eye") + 'Copy how it is now</div><div data-act="r-soff">' + line("moon") + "Everything off</div></div>";
    const rooms = this.sRooms();
    if (!rooms.length) h += '<div class="hint">No devices in this home yet.</div>';
    rooms.forEach((rm, ri) => {
      const cnt = rm.devs.filter(row).length, open = !!s.open[rm.name];
      h += '<div class="serm' + (open ? " open" : "") + '"><div class="sermh" data-act="r-sfold" data-v="' + ri + '"><b>' + esc(rm.name) + '</b><span class="cnt' + (cnt ? " has" : "") + '">' + (cnt ? cnt + " of " + rm.devs.length : rm.devs.length + (rm.devs.length === 1 ? " device" : " devices")) + '</span><span class="dots">' + rm.devs.map((e) => '<i class="' + (row(e) ? "on" : "") + '"></i>').join("") + '</span><span class="chev">' + line("down") + "</span></div>";
      if (open) {
        h += '<div class="sermq"><div data-act="r-sroom" data-v="' + ri + ':on">All on</div><div data-act="r-sroom" data-v="' + ri + ':off">All off</div>' + (cnt ? '<div data-act="r-sroom" data-v="' + ri + ':skip">Leave out</div>' : "") + "</div>";
        rm.devs.forEach((e) => {
          const r = row(e), d = domain(e), i = rows.indexOf(r);
          let cls = "sedv" + (r ? " in" : ""), g = 0;
          if (r) {
            if (d === "light" && r.state === "on") { cls += " lit"; g = this.dimmable(e) ? (r.bri || 100) / 100 : 1; }
            else if (d === "climate" && r.state !== "off") cls += " " + r.state;
            else if (d === "cover" && r.state === "open") cls += " open";
            else if (d !== "light" && d !== "cover" && d !== "climate" && r.state === "on") { cls += " lit"; g = 0.8; }
          }
          h += '<div class="' + cls + '"><div class="sedvr"><span class="sedvi" style="--g:' + g.toFixed(2) + '">' + line(this.sIcon(e)) + '</span><div class="sedvn"><b>' + esc(this.name(e)) + "</b><small>" + esc(this.sTxt(r)) + '</small></div><div class="setri"><div class="' + (r ? "" : "on") + '" data-act="r-sst" data-e="' + esc(e) + '" data-v="skip">–</div>' +
            this.sOpts(e).map((o) => '<div class="' + (r && r.state === o[0] ? "on" + (o[0] !== "off" && o[0] !== "closed" ? " go" : "") : "") + '" data-act="r-sst" data-e="' + esc(e) + '" data-v="' + o[0] + '">' + o[1] + "</div>").join("") + "</div></div>";
          if (r && d === "light" && r.state === "on" && this.dimmable(e)) h += this.rng(i, "bri", r.bri || 100, 1, 100, "%", "Brightness");
          if (r && d === "cover" && r.state === "open") h += this.rng(i, "pos", r.pos == null ? 100 : r.pos, 0, 100, "%", "Open");
          if (r && d === "climate" && r.state !== "off") h += '<div class="seext"><span>Set to</span><div class="sestp"><div data-act="r-stmp" data-v="' + i + ':-1">' + line("minus") + "</div><b>" + (r.temp || 22) + '°</b><div data-act="r-stmp" data-v="' + i + ':1">' + line("plus") + "</div></div></div>";
          h += "</div>";
        });
      }
      h += "</div>";
    });
    if (s.id) h += '<div class="sedel" data-act="r-sdelete">' + line("x") + (this.delAsk ? "Tap again to delete" : "Delete scene") + "</div>";
    const need = n ? "" : '<div class="seneed">Set at least one device to save</div>';
    // Save scene: a pop-up near the top, clear of the keyboard, asks for the name
    const ask = !s.ask ? "" : '<div class="seshade" data-act="r-sask"></div><div class="seask" role="dialog" aria-label="Name your scene"><div class="seaskh"><i style="background-image:url(&quot;' + esc(scenePicSrc(s.pic)) + '&quot;)">' + line(LINE[s.icon] ? s.icon : "sparkle") + '</i><div><b>Name your scene</b><small>' + n + (n === 1 ? " device" : " devices") + '</small></div></div><input data-in="r-snm" value="' + esc(s.name) + '" placeholder="Scene name" maxlength="60" autocomplete="off" enterkeyhint="done"><div class="seaskb"><div data-act="r-sask">Cancel</div><div class="go' + (s.name.trim() ? "" : " dis") + '" data-act="r-ssave">' + (this.busy ? "Saving…" : "Save") + "</div></div></div>";
    return '<div class="sheet sesh" style="--c:' + c + '"><div class="shh"><b>' + (s.id ? "Edit scene" : "New scene") + '</b><div class="ib" data-act="close">' + line("x") + '</div></div><div class="shb">' + h + "</div>" + need +
      '<div class="sefoot"><div class="try' + (n ? "" : " dis") + '" data-act="r-stry">' + line("sparkle") + 'Try it</div><div class="save' + (n ? "" : " dis") + '" data-act="r-ssave">' + line("check") + (this.busy ? "Saving…" : "Save scene") + "</div></div>" + ask + "</div>";
  }
  rng(i, k, v, min, max, unit, label) {
    return '<div class="seext"><span>' + label + '</span><input type="range" class="serng" min="' + min + '" max="' + max + '" value="' + v + '" data-in="r-srng" data-v="' + i + ":" + k + '" style="--p:' + Math.round(((v - min) / (max - min)) * 100) + '%"><b data-out="' + i + ":" + k + '">' + v + unit + "</b></div>";
  }
  rowNow(e) {
    const s = this.st(e), d = domain(e), r = { e, state: d === "cover" ? "open" : "on" };
    if (!s) return r;
    if (d === "climate") { r.state = s.state === "unavailable" ? "off" : s.state; if (s.attributes.temperature) r.temp = s.attributes.temperature; return r; }
    if (d === "cover") { r.state = s.state === "closed" ? "closed" : "open"; if (s.attributes.current_position != null) r.pos = s.attributes.current_position; return r; }
    r.state = s.state === "off" ? "off" : "on";
    if (d === "light" && s.attributes.brightness) r.bri = Math.max(1, Math.round(s.attributes.brightness / 2.55));
    return r;
  }

  sceneFile(f) {
    if (!f || !this.sdraft) return;
    const img = new Image(), u = URL.createObjectURL(f), d = this.sdraft;
    img.onload = () => {
      // shrunk for phones, sent as JPEG
      const k = Math.min(1, 1080 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      d.up = true; this._render(true);
      this._hass.callWS({ type: "ar_4c_dash/logo", op: "upload", kind: "scene", data: c.toDataURL("image/jpeg", 0.84) }).then((r) => {
        d.up = false; d.pic = r.url; this._render(true); this._toast("Your photo is on this scene");
      }).catch((er) => { d.up = false; this._render(true); this._toast(er && er.message ? er.message : "Couldn't upload the photo"); });
    };
    img.onerror = () => { URL.revokeObjectURL(u); this._toast("That picture can't be opened"); };
    img.src = u;
  }
  // how a device is set for a scene idea or "everything off"
  sRow(e, how) {
    const d = domain(e);
    if (how === "off") return { e, state: d === "cover" ? "closed" : "off" };
    if (how === "open") return { e, state: "open", pos: 100 };
    if (how === "closed") return { e, state: "closed" };
    if (d === "light") return this.dimmable(e) ? { e, state: "on", bri: how } : { e, state: how >= 40 ? "on" : "off" };
    return null;
  }
  sIdea(kind) {
    const all = this.rtDevs().map((x) => x.e), here = this.sRooms().filter((r) => r.name === (this.room().name || ""))[0];
    const room = here ? here.devs : all;
    const pick = (es, f) => es.map((e) => f(e, domain(e))).filter(Boolean);
    if (kind === "night") return pick(all, (e) => this.sRow(e, "off"));
    if (kind === "away") return pick(all, (e, d) => (d === "cover" ? null : this.sRow(e, "off")));
    if (kind === "morning") return pick(all, (e, d) => (d === "cover" ? this.sRow(e, "open") : null));
    const lv = { movie: 15, dinner: 60, romantic: 20 }[kind];
    return pick(room, (e, d) => (d === "light" ? this.sRow(e, lv) : d === "cover" && kind !== "dinner" ? this.sRow(e, "closed") : null));
  }
  rtInput(k, t) {
    const v = t.getAttribute("data-v");
    if (k === "r-tname" && this.tdraft) this.tdraft.name = t.value;
    else if (k === "r-tat" && this.tdraft) { const ev = this.tdraft.ev[Number(v)]; if (ev && /^\d\d:\d\d/.test(t.value)) ev.at = t.value.slice(0, 5); }
    else if (k === "r-snm" && this.sdraft) { this.sdraft.name = t.value; this._render(true); }
    else if (k === "r-sfile" && this.sdraft) { this.sceneFile(t.files && t.files[0]); t.value = ""; }
    else if (k === "r-hname") (this.hName = this.hName || {})[v] = t.value;
    else if (k === "r-srng" && this.sdraft) {
      const [i, f] = v.split(":"), r = this.sdraft.rows[Number(i)];
      if (r) {
        r[f] = Number(t.value);
        const o = this.shadowRoot.querySelector('[data-out="' + v + '"]'); if (o) o.textContent = t.value + (f === "temp" ? "\u00b0" : "%");
        t.style.setProperty("--p", Math.round(((t.value - t.min) / (t.max - t.min)) * 100) + "%");
        const dv = t.closest(".sedv");
        if (dv) { const sm = dv.querySelector(".sedvn small"); if (sm) sm.textContent = this.sTxt(r); const di = dv.querySelector(".sedvi"); if (di && f === "bri") di.style.setProperty("--g", (r.bri / 100).toFixed(2)); }
        clearTimeout(this._srT); this._srT = setTimeout(() => this._render(true), 400);
      }
    }
  }
  rtClick(act, t, v, e) {
    const ok = (txt) => this._toast(txt);
    const err = (er) => { this.busy = false; this._toast(er && er.message ? er.message : "That didn't work"); this._render(true); };
    if (act !== "r-tdelete" && act !== "r-sdelete") this.delAsk = false;
    if (act !== "r-hdel") this.hDel = null;
    switch (act) {
      // the installer's logo
      case "r-brand-on": {
        const b = this.brand();
        if (b.on && b.src) { this.brandOp({ on: false }, "Logo hidden"); return; }
        if (b.src) { this.brandOp({ on: true }, "Your logo shows on every phone"); return; }
        // no logo yet: ask for one straight away
        // (no redraw here: it would swap the file box before the picture arrives)
        this._brandAsk = true;
        const f = this.shadowRoot.querySelector('input[data-in="brandfile"]'); if (f) f.click();
        return;
      }
      case "r-brand-up": { const f = this.shadowRoot.querySelector('input[data-in="brandfile"]'); if (f) f.click(); return; }
      case "r-brand-size": this.setBrand(Object.assign({}, this.brand(), { size: v })); this.brandOp({ size: v }); break;
      case "r-brand-tone": this.setBrand(Object.assign({}, this.brand(), { tone: v === "white" ? "white" : undefined })); this.brandOp({ tone: v }); break;
      case "r-brand-del": this._brandAsk = false; this.brandOp({ src: null }, "Logo removed"); return;
      // homes
      case "r-home": this.setHome(v); break;
      case "r-hopen": this.hOpen = this.hOpen === v ? null : v; break;
      case "r-hadd": this.homesOp({ op: "add", name: "New home" }, (res) => { if (res && res.home) this.hOpen = res.home; }); return;
      case "r-hrename": this.homesOp({ op: "rename", home: v, name: ((this.hName || {})[v] || "").trim() || undefined }, () => ok("Renamed")); return;
      case "r-huser": {
        const hm = this.homes.filter((x) => x.id === v)[0]; if (!hm) return;
        const us = (hm.users || []).slice(), j = us.indexOf(e);
        if (j >= 0) us.splice(j, 1); else us.push(e);
        this.homesOp({ op: "users", home: v, users: us }); return;
      }
      case "r-acc": case "r-accr": case "r-accroom": {
        const u = (this.haUsers || []).filter((x) => x.id === e)[0], who = u ? u.name : "They", only = this.accOnly(e);
        let msg, say;
        if (act === "r-acc") {
          const no = list(((this.all && this.all.hideFrom) || {})[v]).indexOf(e) >= 0;
          msg = { what: v, show: no };
          say = who + (no ? " sees " : " doesn\u2019t see ") + TITLES[v] + (no ? " again" : " any more");
        } else if (act === "r-accr") {
          if (v === "some") { if (!only) this.accPend = e; break; }
          this.accPend = null;
          if (!only) break;
          msg = { what: "rooms", home: this.homeId(), rooms: null }; say = who + " sees all rooms";
        } else {
          const on = !!only && only.indexOf(v) >= 0, next = on ? only.filter((x) => x !== v) : (only || []).concat(v), rm = (this.conf.rooms || []).filter((r) => r.id === v)[0];
          if (!next.length) { this._toast("Leave at least one room on, or choose All rooms"); return; }
          msg = { what: "rooms", home: this.homeId(), rooms: next }; say = who + (on ? " doesn\u2019t see " : " sees ") + (rm ? rm.name : "that room") + (on ? " any more" : "");
        }
        this._hass.callWS(Object.assign({ type: "ar_4c_dash/set_access", user: e }, msg)).then((res) => {
          if (res && res.config) { this.all = res.config; this.pickHome(); }
          this.accPend = null;
          ok(say);
          this._render(true);
        }).catch(err);
        return;
      }
      case "r-hdel":
        if (this.hDel !== v) { this.hDel = v; break; }
        this.hDel = null;
        if (this.homeId() === v) this.setHome("h1");
        this.homesOp({ op: "delete", home: v }, () => ok("Home removed")); return;
      // timers
      case "r-ttog": if (!e) return; this.call("automation", this.st(e) && this.st(e).state === "on" ? "turn_off" : "turn_on", { entity_id: e }); return;
      case "r-tnew": this.tdraft = { name: "", devs: [], pick: true, ev: [newEv("on", "sunset"), newEv("off", "time", "23:00")] }; this.sheet = "r-timer"; this._sheetIn = true; break;
      case "r-tedit": {
        const x = ((this.rt || {}).timer || [])[Number(v)]; if (!x) return;
        let m; try { m = parseTimer(x.config); } catch (er) { return; }
        if (x.reason) { ok("Made somewhere else: change it in Home Assistant"); return; }
        this.tdraft = Object.assign(m, { id: x.id, name: x.name || "" }); this.sheet = "r-timer"; this._sheetIn = true; break;
      }
      case "r-tfold": { const r = this.sRooms()[Number(v)], o = this.tdraft.open || (this.tdraft.open = {}); if (r) o[r.name] = !o[r.name]; break; }
      case "r-tpick": this.tdraft.pick = !this.tdraft.pick; break;
      case "r-tdev": { const d = this.tdraft.devs, j = d.indexOf(e); if (j >= 0) d.splice(j, 1); else d.push(e); break; }
      case "r-tset": { const [i, f, x] = v.split(":"), ev = this.tdraft.ev[Number(i)]; if (f === "o") ev.o = x; else ev.w = x; break; }
      case "r-toff": { const [i, n] = v.split(":"), ev = this.tdraft.ev[Number(i)]; ev.off = clamp((ev.off || 0) + Number(n), -180, 180); break; }
      case "r-tday": { const [i, d] = v.split(":"), ds = this.tdraft.ev[Number(i)].days, j = ds.indexOf(d); if (j >= 0) ds.splice(j, 1); else ds.push(d); break; }
      case "r-tadd": { const l = this.tdraft.ev[this.tdraft.ev.length - 1]; this.tdraft.ev.push(newEv(l && l.o === "on" ? "off" : "on", "time", l && l.w === "time" ? l.at : "07:00")); break; }
      case "r-tdel-ev": this.tdraft.ev.splice(Number(v), 1); break;
      case "r-tnow": {
        const by = {}; this.tdraft.devs.forEach((x) => (by[domain(x)] = by[domain(x)] || []).push(x));
        Object.keys(by).forEach((d) => this.call(d, TIMER_SVC[d][v === "on" ? 0 : 1], { entity_id: by[d] }));
        return;
      }
      case "r-tsave": {
        if (this.busy) return;
        const t0 = this.tdraft;
        const bad = !t0.name.trim() ? "Give the timer a name" : !t0.devs.length ? "Choose at least one device" : !t0.ev.length ? "Add at least one time" : "";
        if (bad) return ok(bad);
        this.busy = true;
        const m = { type: "ar_4c_dash/routines", op: "save", kind: "timer", home: this.homeId(), config: buildTimer(t0) };
        if (t0.id) m.item_id = t0.id;
        this._render(true);
        this._hass.callWS(m).then(() => { this.busy = false; this.sheet = null; this.tdraft = null; ok("Timer saved"); this.rtLoad("timer"); }).catch(err);
        return;
      }
      case "r-tdelete":
        if (!this.delAsk) { this.delAsk = true; break; }
        this.delAsk = false;
        this._hass.callWS({ type: "ar_4c_dash/routines", op: "delete", kind: "timer", home: this.homeId(), item_id: this.tdraft.id }).then(() => { this.sheet = null; this.tdraft = null; ok("Timer deleted"); this.rtLoad("timer"); }).catch(err);
        return;
      // scenes
      case "r-srun": if (!e) return; this.call("scene", "turn_on", { entity_id: e }); t.classList.add("hit"); setTimeout(() => t.classList.remove("hit"), 2200); this.sceneDone(); return;
      case "r-snew": { const o = {}; o[this.room().name || ""] = true; this.sdraft = { name: "", icon: "sparkle", pic: "pic:cove", rows: [], open: o }; this.sheet = "r-scene"; this._sheetIn = true; break; }
      case "r-sedit": {
        const x = ((this.rt || {}).scene || [])[Number(v)]; if (!x) return;
        const d = Object.assign(parseScene(x.config), { id: x.id }), o = {};
        d.pic = d.picStart = this.scenePic(x.id, d.name, d.icon);
        this.sRooms().forEach((r) => { if (r.devs.some((e) => d.rows.some((w) => w.e === e))) o[r.name] = true; });
        d.open = o; this.sdraft = d; this.sheet = "r-scene"; this._sheetIn = true; break;
      }
      case "r-sicon": this.sdraft.icon = v; break;
      case "r-sask": this.sdraft.ask = false; break;
      case "r-slook": this.sdraft.look = !this.sdraft.look; break;
      case "r-spic": this.sdraft.pic = "pic:" + v; break;
      case "r-sfold": { const r = this.sRooms()[Number(v)]; if (r) this.sdraft.open[r.name] = !this.sdraft.open[r.name]; break; }
      case "r-sst": {
        const rs = this.sdraft.rows, j = rs.findIndex((r) => r.e === e);
        if (v === "skip") { if (j >= 0) rs.splice(j, 1); break; }
        const r = j >= 0 ? rs[j] : this.rowNow(e);
        r.state = v;
        if (domain(e) === "light" && v === "on" && !r.bri) r.bri = 100;
        if (domain(e) === "climate" && v !== "off" && !r.temp) r.temp = 22;
        if (j < 0) rs.push(r);
        break;
      }
      case "r-sroom": {
        const [ri, how] = v.split(":"), rm = this.sRooms()[Number(ri)], rs = this.sdraft.rows; if (!rm) break;
        rm.devs.forEach((x) => {
          const j = rs.findIndex((r) => r.e === x);
          if (how === "skip") { if (j >= 0) rs.splice(j, 1); return; }
          const d = domain(x), r = j >= 0 ? rs[j] : this.rowNow(x);
          r.state = how === "on" ? (d === "cover" ? "open" : d === "climate" ? (this.sOpts(x)[1] || ["off"])[0] : "on") : d === "cover" ? "closed" : "off";
          if (d === "light" && r.state === "on" && !r.bri) r.bri = 100;
          if (d === "climate" && r.state !== "off" && !r.temp) r.temp = 22;
          if (j < 0) rs.push(r);
        });
        break;
      }
      case "r-stmp": { const [i, k] = v.split(":"), r = this.sdraft.rows[Number(i)]; if (r) r.temp = Math.max(16, Math.min(30, (Number(r.temp) || 22) + Number(k))); break; }
      case "r-snow": {
        const s = this.sdraft;
        if (s.rows.length) { s.rows = s.rows.map((r) => this.rowNow(r.e)); ok("Copied how they are right now"); break; }
        const here = this.sRooms().filter((r) => r.name === (this.room().name || ""))[0] || this.sRooms()[0];
        if (!here) break;
        s.rows = here.devs.map((x) => this.rowNow(x)); s.open[here.name] = true; ok("Copied how " + here.name + " is right now"); break;
      }
      case "r-soff": {
        const s = this.sdraft; s.rows = this.rtDevs().map((x) => this.sRow(x.e, "off"));
        this.sRooms().forEach((r) => (s.open[r.name] = true));
        if (!s.name.trim()) { s.name = "Good night"; s.icon = "moon"; s.pic = "pic:night-peak"; }
        ok("Everything set to off"); break;
      }
      case "r-sclr": this.sdraft.rows = []; break;
      case "r-sidea": {
        const x = SCENE_IDEAS[Number(v)], s = this.sdraft; if (!x) break;
        s.name = x[0]; s.icon = x[1]; s.pic = "pic:" + x[2]; s.rows = this.sIdea(x[3]);
        this.sRooms().forEach((r) => { if (r.devs.some((e) => s.rows.some((w) => w.e === e))) s.open[r.name] = true; });
        ok("A starting point: change anything you like"); break;
      }
      case "r-stry": this.call("scene", "apply", { entities: buildScene(this.sdraft).entities }); ok("Trying it on your devices"); return;
      case "r-ssave": {
        if (this.busy) return;
        const s0 = this.sdraft;
        if (!s0.rows.length) return ok("Choose at least one device");
        // the name is asked for here, and only here (filled in when there is one already)
        if (!s0.ask || !s0.name.trim()) {
          s0.ask = true; this._render(true);
          const inp = this.shadowRoot.querySelector(".seask input"); if (inp) { inp.focus(); inp.select(); }
          return;
        }
        this.busy = true;
        const m = { type: "ar_4c_dash/routines", op: "save", kind: "scene", home: this.homeId(), config: buildScene(s0) };
        if (s0.id) m.item_id = s0.id;
        this._render(true);
        this._hass.callWS(m).then((res) => {
          const id = (res && res.id) || s0.id;
          // the picture chosen is kept with the scene (a new scene, or a picture that changed)
          if (id && s0.pic && (!s0.id || s0.pic !== s0.picStart)) {
            this.conf.scenePics = Object.assign({}, this.conf.scenePics, { [id]: s0.pic });
            this._hass.callWS({ type: "ar_4c_dash/set_scene_pic", key: id, value: s0.pic }).catch(() => {});
          }
          this.busy = false; this.sheet = null; this.sdraft = null; ok("Scene saved"); this.rtLoad("scene");
        }).catch(err);
        return;
      }
      case "r-sdelete":
        if (!this.delAsk) { this.delAsk = true; break; }
        this.delAsk = false;
        { const id = this.sdraft.id;
          this._hass.callWS({ type: "ar_4c_dash/routines", op: "delete", kind: "scene", home: this.homeId(), item_id: id }).then(() => {
            if (((this.conf && this.conf.scenePics) || {})[id]) this._hass.callWS({ type: "ar_4c_dash/set_scene_pic", key: id, value: null }).catch(() => {});
            this.sheet = null; this.sdraft = null; ok("Scene deleted"); this.rtLoad("scene");
          }).catch(err); }
        return;
      default: return;
    }
    this._render(true);
  }

  // ---- taps -------------------------------------------------------------------------
  _click(ev) {
    if (this._swiped && Date.now() - this._swiped < 400) return;
    const t = ev.target.closest("[data-act]");
    if (!t) return;
    const act = t.getAttribute("data-act"), e = t.getAttribute("data-e"), v = t.getAttribute("data-v");
    if (act.indexOf("r-") === 0) return this.rtClick(act, t, v, e);
    const room = this.room();
    switch (act) {
      case "uback": this.usec = null; break;
      case "u-page": if (v !== "list") this.draft.utilPage = v; else delete this.draft.utilPage; this.dirty = true; break;
      case "u-rooms": if (this.draft.utilRooms) delete this.draft.utilRooms; else this.draft.utilRooms = true; this.dirty = true; break;
      case "u-look": if (v) this.P.util = v; else delete this.P.util; this._save(); break;
      case "u-go": this.u5Go(Math.round(this._u5 ? this._u5.goal : 0) + Number(v)); return;
      case "u-pick": this.u5Pick(ev); return;
      case "u-flip": {
        const st = this._u5; if (!st || !st.panes) return;
        const N = st.panes.length, x = Number(t.getAttribute("data-i")) - st.goal, k = Math.round(x - Math.round(x / N) * N);
        if (k) { this.u5Go(Math.round(st.goal) + k); return; }
        const g = this.uSecs()[this.uix]; this.uflp = g && this.uflp !== g.k ? g.k : null; break;
      }
      case "u-sec": {
        // nothing sorted yet: what the names say is kept, then this one is moved
        if (!this.draft.utilGroups || !Object.keys(this.draft.utilGroups).length) { this.draft.utilGroups = {}; this.draft.utilities.forEach((x) => { this.draft.utilGroups[x] = this.uSecOf(x); }); }
        this.draft.utilGroups[e] = v; this.dirty = true; break; }
      case "go": this.ren = false; this.renDraft = null; this.ordDraft = null; this.spAll = false; this.page = t.getAttribute("data-k"); if (this.page === "watch" && this.wv) this.wv.view = null; this.code = null; this.usec = null; this.uflp = null; if (this.page === "cameras") this._camLoop(); break;
      case "back": if (this.editing()) break; this.ren = false; this.renDraft = null; this.ordDraft = null; if (this.page === "utilities" && this.usec && v !== "home") { this.usec = null; break; } this.usec = null; if (this.sp) this.sp.stop(); this.libOpen = null; this.page = "home"; this.viewCam = null; this.code = null; this._stopLive(); break;
      case "rooms": if (this.editing()) break; this.sheet = this.sheet === "rooms" ? null : "rooms"; this._sheetIn = !!this.sheet; break;
      case "lscenes": clearTimeout(this._lsT); this.sheet = "lscenes"; this._sheetIn = true; break;
      case "stap": {
        // Icons and Setup stay hidden from guests: 12 quick taps just left of the close cross unlock them
        if (this.setOpen) return;
        const now = Date.now();
        this.sTaps = now - (this.sLast || 0) < 1500 ? (this.sTaps || 0) + 1 : 1;
        this.sLast = now;
        if (this.sTaps < 12) return;
        this.sTaps = 0; this.setOpen = true;
        break;
      }
      case "up-del": {
        ev.stopPropagation();
        const kind = t.getAttribute("data-kind");
        this.up[kind] = (this.up[kind] || []).filter((x) => x !== v);
        if (kind === "bg" && this.P.bg === v) { this.P.bg = null; this._save(); }
        if (kind === "icon") Object.keys(this.conf.icons || {}).forEach((k) => { if (this.conf.icons[k] === v) { delete this.conf.icons[k]; this._hass.callWS({ type: "ar_4c_dash/set_icon", key: k, value: null }).catch(() => {}); } });
        this._hass.callWS({ type: "ar_4c_dash/logo", op: "delete", kind, url: v }).catch(() => {});
        break;
      }
      case "settings": this.upList("icon"); this.upList("bg"); this.setOpen = false; this.sTaps = 0; this.setTab = "look"; this.sheet = "settings"; this._sheetIn = true; this.icOpen = this.icOpen || this.cats()[0]; break;
      case "wx": this.sheet = "weather"; this._sheetIn = true; this.wxStart(); break;
      case "close": if (this.sheet === "weather") this.wxStop(); if (this.dirty) this._toast("Setup not saved"); this.tdraft = null; this.sdraft = null; this.delAsk = false; this.sheet = null; this.draft = null; this.dirty = false; this.pick = null; break;
      case "room": this.ri = Number(v); this.P.room = this.ri; devRoomPut(this._uid(), { home: this.homeId(), room: this.ri }); this.sheet = null; this.cl = null; this._save(); this.libOpen = null; if (this.wv) this.wv.view = null; if (this.page !== "home" && this.cats().indexOf(this.page) < 0) this.page = "home"; break;
      case "roomoff": { const ok = room.lights.filter((x) => !this.lightNa(x)); ok.forEach((x) => this.setOpt(x, { on: false })); if (ok.length) this.call("homeassistant", "turn_off", { entity_id: ok }); } this._toast(room.name + ": lights off"); break;
      case "allon": case "alloff": {
        const w = this.allWait();
        if (w) { this._toast("Wait " + w + (w === 1 ? " second" : " seconds")); return; }
        const ok = room.lights.filter((x) => !this.lightNa(x)); if (!ok.length) break;
        if (act === "allon") { this.lightsOn(ok); this.allHold(); break; }
        ok.forEach((x) => this.setOpt(x, { on: false })); this.call("homeassistant", "turn_off", { entity_id: ok }); break;
      }
      case "scene": {
        this.call(domain(e) === "script" ? "script" : "scene", "turn_on", { entity_id: e });
        const tile = t.classList.contains("scn"); // a picture on the Scenes page glows a little longer, with "On"
        t.classList.add("hit"); setTimeout(() => t.classList.remove("hit"), tile ? 2200 : 600);
        if (!tile) this._toast(this.name(e));
        this.sceneDone();
        return;
      }
      case "toggle": ev.stopPropagation(); if (this._caught) return; this.toggle(e); return;
      case "c-x": if (this._cshGuard) return; this.csh = null; break;
      case "c-tab": this.cshTab = v; break;
      case "c-sw": {
        const x = CSWATCH[Number(v)], le = this.csh; if (!x || !le) break;
        const c = this.colNow(le);
        if (x[1] === "ct") { const k = clamp(x[2], c.kmin, c.kmax); this.setOpt(le + "#col", { mode: "ct", h: c.h, s: c.s, k }); this.call("light", "turn_on", { entity_id: le, color_temp_kelvin: k }); this.cshTab = "ct"; }
        else { this.setOpt(le + "#col", { mode: "rgb", h: x[2], s: x[3], k: c.k }); this.call("light", "turn_on", { entity_id: le, hs_color: [x[2], Math.round(x[3] * 100)] }); this.cshTab = "rgb"; }
        this.setOpt(le, { on: true });
        break;
      }
      case "grp": {
        ev.stopPropagation();
        if (this._caught) return;
        const g = room.groups && room.groups[Number(v)]; if (!g) return;
        const on = !g.lights.some((x) => this.isOn(x));
        const ok = g.lights.filter((x) => !this.lightNa(x));
        if (on) { this.lightsOn(ok); break; }
        ok.forEach((x) => this.setOpt(x, { on: false }));
        if (ok.length) this.call("homeassistant", "turn_off", { entity_id: ok });
        break;
      }
      case "ren": this.ren = true; this.renDraft = {}; this.ordDraft = null; break;
      case "ren-cancel": this.ren = false; this.renDraft = null; this.ordDraft = null; break;
      case "ren-done": {
        // names and places together: one save, every phone gets both at once
        const d = this.renDraft || {}, cr = (this.conf && this.conf.rooms) || [], order = [];
        Object.keys(this.ordDraft || {}).forEach((k) => {
          const rm = cr[Number(k)]; if (!rm) return;
          const l = this.lOrd(k, list(rm.lights));
          if (l.join() !== list(rm.lights).join()) order.push({ room: Number(k), lights: l });
        });
        this.ren = false; this.renDraft = null; this.ordDraft = null;
        const ks = Object.keys(d); if (!ks.length && !order.length) break;
        const names = Object.assign({}, this.conf.names), was = order.map((o) => list(cr[o.room].lights));
        ks.forEach((k) => { const x = d[k].trim(); if (x) names[k] = x; else delete names[k]; });
        this.conf.names = names;
        order.forEach((o) => (cr[o.room].lights = o.lights));
        if (order.length) this._setup();
        const msg = { type: "ar_4c_dash/set_names", names: d };
        if (order.length) { msg.order = order; msg.home = this.homeId(); }
        this._hass.callWS(msg).then(() => this._toast("Saved: every phone shows it")).catch((er) => {
          if (order.length) { order.forEach((o, i) => { if (cr[o.room].lights === o.lights) cr[o.room].lights = was[i]; }); this._setup(); this._render(true); }
          this._toast(er && er.message ? er.message : "Couldn't save");
        });
        break;
      }
      case "cl": this.cl = e; break;
      case "cloff": {
        const all = this.room().climate || [];
        const acs = all.filter((x) => domain(x) === "climate" && this.st(x) && this.st(x).state !== "off" && this.st(x).state !== "unavailable");
        const sw = all.filter((x) => domain(x) !== "climate" && this.isOn(x));
        acs.forEach((x) => this.acLast(x));
        if (acs.length) this.call("climate", "set_hvac_mode", { entity_id: acs, hvac_mode: "off" });
        sw.forEach((x) => this.setOpt(x, { on: false }));
        if (sw.length) this.call("homeassistant", "turn_off", { entity_id: sw });
        this._toast(acs.length || sw.length ? "Everything in " + (this.room().name || "this room") + " is off" : "Everything is already off");
        break;
      }
      case "fpct": this.call("fan", "set_percentage", { entity_id: e, percentage: Number(v) }); return;
      case "tmp": {
        const c = this.cl, s = this.st(c); if (!s) return;
        const step = s.attributes.target_temp_step || (s.attributes.temperature % 1 ? 0.5 : 1);
        const cur = this.opt[c + "#t"] && this.opt[c + "#t"].until > Date.now() ? this.opt[c + "#t"].v : s.attributes.temperature;
        if (cur == null) return;
        const nv = clamp(Math.round((cur + Number(v) * step) * 10) / 10, s.attributes.min_temp || 7, s.attributes.max_temp || 35);
        this.setOpt(c + "#t", { v: nv });
        clearTimeout(this._tT);
        this._tT = setTimeout(() => this.call("climate", "set_temperature", { entity_id: c, temperature: nv }), 700);
        break;
      }
      case "hvac": this.call("climate", "set_hvac_mode", { entity_id: this.cl, hvac_mode: v }); break;
      case "fan": this.call("climate", "set_fan_mode", { entity_id: this.cl, fan_mode: v }); break;
      case "cov": this.call("cover", v, { entity_id: e }); return;
      case "mp": this.call("media_player", v, { entity_id: e }); return;
      case "power": this.call("media_player", this.isOn(e) || (this.st(e) && this.st(e).state !== "off") ? "turn_off" : "turn_on", { entity_id: e }); return;
      case "src": this.call("media_player", "select_source", { entity_id: e, source: v }); return;
      case "arm": if (t.getAttribute("data-c") === "1") this.code = { e, svc: v, v: "", label: v === "alarm_disarm" ? "disarm" : v === "alarm_arm_home" ? "arm home" : "arm away" }; else this.call("alarm_control_panel", v, { entity_id: e }); break;
      case "key": {
        const c = this.code; if (!c) return;
        if (v === "x") { if (!c.v) this.code = null; else c.v = c.v.slice(0, -1); }
        else if (v === "ok") { this.call("alarm_control_panel", c.svc, { entity_id: c.e, code: c.v }); this.code = null; }
        else if (c.v.length < 8) c.v += v;
        break;
      }
      case "cam": this.viewCam = e; this._camLoop(); break;
      case "camx": this._stopView(); this.viewCam = null; this._camLoop(); break;
      case "camnext": this.camGo(Number(v)); return;
      case "lsrc": this.lsrc = v; this.P.lsrc = v; this._save(); this.libOpen = null; if (v !== "spotify" && this.sp) this.sp.stop(); break;
      case "ltab": this.libTab = v; this.libOpen = null; break;
      case "stab2": this.spTab = v; this.libOpen = null; break;
      case "lback": this.libOpen = null; break;
      case "mact": { const tg = this.maTarget(); if (tg) this.call("media_player", v === "play" ? "media_play_pause" : v === "next" ? "media_next_track" : "media_previous_track", { entity_id: tg }); return; }
      case "mpick": this.maT = e; break;
      case "mjoin": {
        ev.stopPropagation();
        const tg = this.maTarget(), inG = this.maMembers(tg).indexOf(e) >= 0;
        if (inG) this.call("media_player", "unjoin", { entity_id: e }); else this.call("media_player", "join", { entity_id: tg, group_members: [e] });
        this._toast(inG ? this.name(e) + " removed" : this.name(e) + " joins " + this.name(tg));
        return;
      }
      case "mitem": {
        const it = this.maFind(v), tg = this.maTarget();
        if (!it || !tg) return;
        if (it.media_type === "playlist" || it.media_type === "album" || it.media_type === "artist") this.openLib(it, tg, "ma");
        else { this.maPlay(tg, [it.uri], it.media_type); return; }
        break;
      }
      case "mtrack": {
        const lo = this.libOpen, tg = this.maTarget();
        if (!lo || !tg) return;
        if (v === "all") this.maPlay(tg, [lo.uri], lo.type);
        else if (lo.tracks && !lo.tracks.err) this.maPlay(tg, lo.tracks.slice(Number(v)).map((x) => x.uri).slice(0, 100), "track");
        return;
      }
      case "sact": {
        const sp = this.spot(), pl = sp.player || {};
        (v === "play" ? sp.api("PUT", "/me/player/" + (pl.is_playing ? "pause" : "play")) : sp.api("POST", "/me/player/" + (v === "next" ? "next" : "previous"))).catch((er) => this._toast("Spotify: " + er.message));
        if (v === "play" && sp.player) sp.player.is_playing = !pl.is_playing;
        sp.later(600);
        break;
      }
      case "spick": { const sp = this.spot(); sp.api("PUT", "/me/player", { device_ids: [v], play: true }).then(() => sp.later(900)).catch((er) => this._toast("Spotify: " + er.message)); sp.devices.forEach((d) => (d.is_active = d.id === v)); break; }
      case "sitem": {
        const it = this.spFind(v), sp = this.spot();
        if (!it) return;
        if (it.type === "playlist" || it.type === "artist") this.openLib(it, null, "sp");
        else { const pp = this.spPlayPath(); if (!pp) return; sp.api("PUT", pp, { uris: [it.uri] }).then(() => sp.later()).catch((er) => this._toast("Spotify: " + er.message)); this._toast("Playing " + it.name + (this.spRoomMode() ? " in " + this.room().name : "")); return; }
        break;
      }
      case "strack": {
        const lo = this.libOpen, sp = this.spot();
        if (!lo) return;
        const body = lo.type === "playlist" ? { context_uri: lo.uri, offset: v === "all" ? undefined : { position: Number(v) } } : { uris: (lo.tracks || []).slice(v === "all" ? 0 : Number(v)).map((x) => x.uri) };
        const pp = this.spPlayPath(); if (!pp) return;
        sp.api("PUT", pp, body).then(() => sp.later()).catch((er) => this._toast("Spotify: " + er.message));
        this._toast(this.spRoomMode() ? "Playing in " + this.room().name : "Playing");
        return;
      }
      case "spall": this.spAll = !this.spAll; this.spRen = false; break;
      case "sagain": this.spot().later(0); this._toast("Looking for it\u2026"); return;
      case "sall": {
        // every room's speaker that can, plays along with the one that's playing
        const lead = this.spLead(); if (!lead) { this._toast("Play something first"); return; }
        const mem = this.maMembers(lead), add = this.musicAll().filter((x) => x !== lead && mem.indexOf(x) < 0 && this.canGroup(x) && this.plat(x) === this.plat(lead));
        if (!add.length) { this._toast("Every room that can is already playing"); return; }
        this.call("media_player", "join", { entity_id: lead, group_members: add });
        this._toast("Playing in all rooms"); return;
      }
      case "sjoin": {
        const lead = this.spLead(), inG = this.maMembers(lead).indexOf(e) >= 0;
        if (inG) this.call("media_player", "unjoin", { entity_id: e }); else this.call("media_player", "join", { entity_id: lead, group_members: [e] });
        this._toast(inG ? this.name(e) + " removed" : this.name(e) + " plays along");
        return;
      }
      case "wgo": case "wretry": {
        const wv = this.wv, id = act === "wretry" ? wv.src : v, tg = this.wTarget(id), tv = this.wTv(tg.room);
        wv.help = wv.open = false;
        if (act === "wgo" && this.wOn(tg.room) === tg.src && tv !== false) { wv.src = id; wv.view = "remote"; wv.wait = false; break; } // already on in its room: its remote
        const pr = this.wRun(tg.room);
        wv.prevRun = (pr && pr.id) || null;
        wv.t0 = Date.now(); wv.src = id; wv.view = "remote"; wv.wait = true;
        (this.wLast || (this.wLast = {}))[this.ri] = id;
        this._hass.callWS({ type: "ar_4c_dash/watch", action: "start", room: tg.room, src: tg.src, home: this.homeId() }).catch((er) => { wv.t0 = 0; this._toast(er && er.message ? er.message : "That didn't work"); this._render(true); });
        clearTimeout(wv.timer);
        wv.timer = setTimeout(() => { if (wv.wait) this._render(true); }, 9000);
        break;
      }
      case "wstill": {
        // "Still on": the TV's off button once more; the room stays off
        const o = this.wOffd; if (!o) break;
        this._hass.callWS({ type: "ar_4c_dash/watch", action: "fix", k: "off", room: o.room, src: o.src, home: this.homeId() }).then(() => this._toast("Sent again")).catch((er) => this._toast((er && er.message) || "That didn't work"));
        o.t = Date.now(); break;
      }
      case "wopen": this.wv.open = !this.wv.open; break;
      case "whelp": this.wv.help = true; setTimeout(() => { const s = this.shadowRoot.querySelector(".pg > .scroll"); if (s) s.scrollTop = s.scrollHeight; }, 30); break;
      case "wchange": this.wv.view = "pick"; this.wv.src = null; break;
      case "wfix": {
        // "No picture?": the TV's power button, or the input, once more
        const wv = this.wv, tg = this.wTarget(wv.src), pr = this.wRun(tg.room);
        wv.prevRun = (pr && pr.id) || null; wv.help = false;
        this._hass.callWS({ type: "ar_4c_dash/watch", action: "fix", k: v, room: tg.room, src: tg.src, home: this.homeId() }).catch((er) => this._toast((er && er.message) || "That didn't work"));
        break;
      }
      case "woff": {
        // from the remote: this source's room, then home; with a room (home screen, Whole House): stay here
        const here = v != null, wv = this.wv || {}, tg = here ? { room: Number(v) } : this.wTarget(wv.src), sid = this.wOn(tg.room) || this.wLeft(tg.room) || tg.src;
        const s0 = ((this.rooms[tg.room] || {}).sources || []).filter((x) => x.id === sid)[0], m = { type: "ar_4c_dash/watch", action: "off", room: tg.room, home: this.homeId() };
        if (sid) m.src = sid;
        if (t.getAttribute("data-k")) m.k = t.getAttribute("data-k");
        this._hass.callWS(m).catch((er) => this._toast((er && er.message) || "That didn't work"));
        ["cur", "active", "left"].forEach((k) => { if (this.wst && this.wst[k]) { this.wst[k] = Object.assign({}, this.wst[k]); delete this.wst[k][this.wkey(tg.room)]; } });
        this.wOffd = m.k ? null : { key: this.wkey(tg.room), room: tg.room, src: sid, name: (s0 && s0.name) || "Watch", t: Date.now() };
        clearTimeout(this._offT2); this._offT2 = setTimeout(() => this._render(true), 8200);
        clearTimeout(this._offT); this._offT = setTimeout(() => this._render(true), 120500);
        this.wv = null; this._toast(((s0 && s0.name) || "TV") + " off");
        if (!here) this.page = "home";
        break;
      }
      case "wkey": this.watchCmd("key", v); return;
      case "wnum": this.numKey(v); return;
      case "wpad": this.npad = this.npad === v ? null : v; this.nk = ""; break;
      case "w-pad": { const sc = this.srcAt(v); if (t.getAttribute("data-k") === "off") sc.keypad = false; else delete sc.keypad; this.dirty = true; break; }
      case "w-btns": this.btnsOpen = this.btnsOpen === v ? null : v; break;
      case "w-pads": this.padsOpen = this.padsOpen === v ? null : v; break;
      case "wmute": this._hass.callWS({ type: "ar_4c_dash/watch", action: "mute", room: this.wTarget(this.wv && this.wv.src).room, src: this.wTarget(this.wv && this.wv.src).src || undefined, home: this.homeId() }).then(() => this._toast("Mute")).catch((er) => this._toast((er && er.message) || "That didn't work")); return;
      case "stab": this.setTab = v; if (v === "setup") { this._sopt = null; this.haUsers = null; this._usersAsked = false; this.draftStart(); } break;
      case "ir-again": if (this._sopt) { delete this._sopt["ir|" + v]; delete this._sopt["cmd|" + v]; } break;
      case "ir-type": { const T = this._irType || (this._irType = {}); T[v] = !T[v]; break; }
      case "w-volby": this.srcAt(v).volBy = t.getAttribute("data-k"); this.dirty = true; break;
      case "ir-clr": { const s1 = this.srcAt(v), rm = v.split(":")[2] === "v" ? s1.volir : s1.remote; if (rm && rm.keys) delete rm.keys[t.getAttribute("data-k")]; this.dirty = true; break; }
      case "p-open": this.pickDev = this.pickDev === v ? null : v; break;
      case "p-code": {
        const w = this.pick.split(":"), kind = this.codeFor(), o = this.stepOpts("manual.all", "ir").opts[Number(v)], f = w[3]; if (!o) break;
        if (kind === "k") this.setKey(this.srcAt(w[1] + ":" + w[2]), f.slice(1), o);
        else {
          const st = this.stepAt(w[1] + ":" + w[2] + ":" + f.replace(/^o/, "")), c = this.codeStep(o, kind); if (!c) break;
          if (kind === "off") this.setOff(st, c);
          else {
            const same = !st.keepOn && (!this.offOf(st) || (st.offE || "") === (isBtn(st.e) ? st.e : "") && (!st.offV || st.offV === st.v)); // off was the same button, or not chosen
            if (st.e !== c[0] || (st.v || "") !== c[1]) ["v", "via", "label", "_typed"].concat(same || w[2] !== "tv" ? ["offE", "offV"] : [], w[2] === "tv" ? [] : ["tv"]).forEach((x) => delete st[x]);
            // an off button on its own remote stays that one's
            if (w[2] === "tv" && !same && st.offV && !st.offE && st.e !== c[0]) st.offE = st.e;
            st.e = c[0];
            if (c[1]) { st.v = c[1]; const l = o.l || (o.dl ? o.dl + " \u00b7 " + o.cl : o.cl); if (l !== o.v) st.label = l; if (st.t === "press") st.t = "cmd"; }
            else if (st.t === "cmd") st.t = "press";
            if (w[2] === "tv" && same) this.setOff(st, c);
          }
        }
        this.pick = null; this.dirty = true; break;
      }
      case "p-dev": {
        // the remote is a device (or "": every button picked by hand)
        const w = this.pick.split(":"), sc = this.srcAt(w[1] + ":" + w[2]), o = this.stepOpts("manual.all", "ir").opts.filter((x) => x.d === v)[0];
        const own = "manual." + String(sc.id).toLowerCase().replace(/[^a-z0-9_]/g, "_");
        sc.remote = v && o ? { e: (o.rd ? o.r : o.e) || own, kind: "ir", dev: o.rd || v, name: o.dl || o.d } : { e: own, kind: "ir", name: "Picked by hand" };
        this.pick = null; this.dirty = true; break;
      }
      case "menu": this._haMenu(); return;
      case "setup": this._sopt = null; this.haUsers = null; this._usersAsked = false; this.sheet = "settings"; this._sheetIn = true; this.setOpen = true; this.setTab = "setup"; this.draftStart(); break;
      case "s-open": this.sOpen = this.sOpen === Number(v) ? null : Number(v); this.delArm = null; break;
      case "s-add": this.draft.rooms.push({ name: "Room " + (this.draft.rooms.length + 1), lights: [], climate: [], music: [], watch: [], shades: [], scenes: [] }); this.sOpen = this.draft.rooms.length - 1; this.dirty = true; break;
      case "s-del": { const i = Number(v); if (this.delArm !== i) { this.delArm = i; break; } this.draft.rooms.splice(i, 1); this.delArm = null; this.sOpen = null; this.dirty = true; break; }
      case "s-mv": { const i = Number(v), j = i + Number(t.getAttribute("data-d")); const a = this.draft.rooms; [a[i], a[j]] = [a[j], a[i]]; this.sOpen = j; this.dirty = true; break; }
      case "s-rm": { this.pick = t.getAttribute("data-w"); const w = this.pick.split(":"); if (w[1] === "weather") delete this.draft.weather; else this.pickArr(true).splice(Number(v), 1); this.pick = null; this.dirty = true; break; }
      case "s-pick": this.pick = t.getAttribute("data-w"); this.pickDev = null; this.pickQ = ""; this.pickSw = false; break;
      case "p-sw": this.pickSw = v === "1"; this.pickQ = ""; break;
      case "p-add": if (this.pick.indexOf("t:") === 0) { 
        // a plug's switch only says the plug has power: its power sensor is what's wanted
        const reg = this._hass.entities || {}, dv = domain(e) === "switch" && reg[e] && reg[e].device_id;
        const ps = dv && Object.keys(reg).filter((x) => reg[x].device_id === dv && domain(x) === "sensor" && ((this.st(x) || {}).attributes || {}).device_class === "power")[0];
        if (ps) this._toast("Using the plug\u2019s power reading (W)");
        this.draft.rooms[Number(this.pick.split(":")[1])].tvSense = ps || e; this.pick = null; this.dirty = true; break;
      }
      if (this.pick.indexOf("w:") === 0) {
        const w = this.pick.split(":"), sc = this.srcAt(w[1] + ":" + w[2]), f = w[3];
        if (f === "remote") sc.remote = { e, kind: this.irKind(e) ? "ir" : (sc.remote && sc.remote.kind) || "appletv" };
        else if (f === "player" || f === "volume") sc[f] = e;
        else if (f.charAt(0) === "k") this.setKey(sc, f.slice(1), { c: e });
        else if (/^o\d+$/.test(f)) { const st = this.stepAt(w[1] + ":" + w[2] + ":" + f.slice(1)); if (st) this.setOff(st, [e, ""]); }
        else if (/^c\d+$/.test(f)) { const st = this.stepAt(w[1] + ":" + w[2] + ":" + f.slice(1)); if (st) st.chk = e; }
        else { const st = this.stepAt(w[1] + ":" + w[2] + ":" + f); if (st.e !== e) { ["v", "via", "label", "_typed", "offE", "offV", "tv"].forEach((x) => delete st[x]); if (w[2] === "tv" && isBtn(e)) st.offE = e; } st.e = e; }
        this.pick = null; this.dirty = true; break;
      } else { const w = this.pick.split(":"); if (w[1] === "ptemp") { (this.draft.status = this.draft.status || {}).temp = e; this.pick = null; this.dirty = true; break; } if (w[1] === "gset" || w[1] === "gtemp") { const gs = (this.draft.geysers = this.draft.geysers || {}), k = w.slice(2).join(":"); gs[k] = gs[k] || {}; gs[k][w[1].slice(1)] = e; this.pick = null; this.dirty = true; break; } if (w[1] === "gsensor") { (this.draft.garageSensors = this.draft.garageSensors || {})[w.slice(2).join(":")] = e; this.pick = null; this.dirty = true; break; } if (w[1] === "solar") { const so = (this.draft.solar = this.draft.solar || { mode: "simple" }); so.e = so.e || {}; so.e[w[2]] = e; this.pick = null; this.dirty = true; break; } if (w[1] === "weather") { this.draft.weather = e; this.pick = null; } else this.pickArr(true).push(e); this.dirty = true; break; }
      case "p-done": this.pick = null; break;
      case "s-whole": this.draft.rooms.unshift({ whole: true, name: "Whole House" }); this.sOpen = 0; this.dirty = true; break;
      case "s-lstart": this.draft.listenStart = v; this.dirty = true; break;
      case "w-open": this.wsOpen = this.wsOpen === v ? null : v; this.wDelArm = null; break;
      case "w-add": { const rm = this.draft.rooms[Number(v)]; (rm.sources = rm.sources || []).push({ id: "src" + Date.now().toString(36), name: "New source", steps: [] }); this.wsOpen = v + ":" + (rm.sources.length - 1); this.dirty = true; break; }
      case "w-del": { if (this.wDelArm !== v) { this.wDelArm = v; break; } const k = v.split(":").map(Number); this.draft.rooms[k[0]].sources.splice(k[1], 1); this.wDelArm = null; this.wsOpen = null; this.dirty = true; break; }
      case "w-clr": { const k = v.split(":"); const sc = this.srcAt(k[0] + ":" + k[1]); delete sc[k[2]]; this.dirty = true; break; }
      case "st-add": { const sc = this.srcAt(v); (sc.steps = sc.steps || []).push({ t: (sc.steps || []).length ? "input" : "on" }); this.dirty = true; break; }
      case "st-addx": { this.stepList(v, "x").push({ t: "scene" }); this.dirty = true; break; }
      case "st-rm": { const k = v.split(":"); this.stepList(k[0] + ":" + k[1], k[2]).splice(Number(k[2].replace("x", "")), 1); this.dirty = true; break; }
      case "st-list": { delete this.stepAt(v)._typed; break; }
      case "st-up": { const k = v.split(":"), a = this.stepList(k[0] + ":" + k[1], k[2]), n = Number(k[2].replace("x", "")); if (n > 0) { [a[n - 1], a[n]] = [a[n], a[n - 1]]; this.dirty = true; } break; }
      case "st-when": { const st = this.stepAt(v), kk = t.getAttribute("data-k"); if (!st) break; st.when = { tv: this.startOn(st, "tv"), sw: this.startOn(st, "sw"), [kk]: !this.startOn(st, kk) }; this.dirty = true; break; }
      case "tv-pow": {
        // the button that switches the room's TV on: found in a source, picked here, or none
        const rm = this.draft.rooms[Number(v)], k = t.getAttribute("data-k");
        if (!k) delete rm.tvPower;
        else if (k === "found") { const f = this.roomPower(rm, this.tvSense(rm)[0])[0]; if (f) { delete f.tv; rm.tvPower = f; if (!f.offE && !f.offV && !this.irPlayer(f.e) && !(rm.sources || []).some((sc) => { const r = this.tvRoles(sc, sc.exit || [], null); return Object.keys(r).some((x) => r[x] === "tv"); })) { if (isBtn(f.e)) f.offE = f.e; else f.offV = f.v; } } }
        else { rm.tvPower = { t: "on" }; this.pick = "w:" + v + ":tv:0"; this.pickQ = ""; this.pickDev = null; }
        this.dirty = true; break;
      }
      case "tv-disc": { const rm = this.draft.rooms[Number(v)]; if (t.getAttribute("data-k")) rm.tvDiscrete = true; else delete rm.tvDiscrete; this.dirty = true; break; }
      case "tv-offl": { const rm = this.draft.rooms[Number(v)]; if (t.getAttribute("data-k")) rm.tvOffline = false; else delete rm.tvOffline; this.dirty = true; break; }
      case "tv-kind": {
        const k = t.getAttribute("data-k"), rm = this.draft.rooms[Number(v)];
        if (k === "none") { rm.tvSense = "none"; this.dirty = true; } else { this.pick = "t:" + v + ":" + k; this.pickQ = ""; }
        break;
      }
      case "st-tv": { const st = this.stepAt(v); if (st) st.tv = t.getAttribute("data-k") === "tv"; this.dirty = true; break; }
      case "st-auto": { const st = this.stepAt(v); if (st) delete st.when; this.dirty = true; break; }
      case "w-flow": this._flow[v] = t.getAttribute("data-k"); break;
      case "st-chk-clr": { const st = this.stepAt(v); if (st) delete st.chk; this.dirty = true; break; }
      case "x-when": { const st = this.stepAt(v), kk = t.getAttribute("data-k"); if (!st) break; st.when = { tv: this.exitOn(st, "tv"), sw: this.exitOn(st, "sw"), [kk]: !this.exitOn(st, kk) }; this.dirty = true; break; }
      case "w-pow": { const rm = this.draft.rooms[Number(v.split(":")[0])], sc = this.srcAt(v), kk = t.getAttribute("data-k"), d = this.powerDevs({ sources: [sc] }).filter((x) => x.e === e)[0]; if (!d) break; const p = (sc.power = sc.power || {}); p[e] = Object.assign({ tv: this.powerOn(rm, d, "tv", sc), sw: this.powerOn(rm, d, "sw", sc) }, { [kk]: !this.powerOn(rm, d, kk, sc) }); this.dirty = true; break; }
      case "s-logo": this.logoPick = v; this.logoUp = null; this.logoList(); break;
      case "logo-x": this.logoPick = null; this.logoUp = null; break;
      case "s-notv": { const sc = this.srcAt(v); if (t.getAttribute("data-h") === "1") sc.noTv = true; else delete sc.noTv; this.dirty = true; break; }
      case "s-hname": { const sc = this.srcAt(v); if (t.getAttribute("data-h") === "1") sc.hideName = true; else delete sc.hideName; this.dirty = true; break; }
      case "lu-x": this.logoUp = null; break;
      case "lu-rm": this.logoUp.rm = v === "1"; this.logoCut(); break;
      case "lu-holes": this.logoUp.holes = !this.logoUp.holes; this.logoCut(); break;
      case "lu-ok": {
        const up = this.logoUp; if (!up || up.busy) return;
        up.busy = true;
        if (up.kind === "brand") {
          // the installer's logo: shown bottom right on every phone straight away
          this._hass.callWS({ type: "ar_4c_dash/logo", op: "upload", kind: "logo", data: up.url })
            .then((r) => this._hass.callWS({ type: "ar_4c_dash/set_brand", on: true, src: r.url }))
            .then((r) => { this.setBrand(r && r.brand); this.logoUp = null; this._toast("Your logo shows on every phone"); this._render(true); })
            .catch((er) => { up.busy = false; this._toast(er && er.message ? er.message : "Couldn't save the logo"); this._render(true); });
          break;
        }
        if (up.kind === "icon") {
          // an uploaded icon goes straight on its home button, for every phone
          this._hass.callWS({ type: "ar_4c_dash/logo", op: "upload", kind: "icon", data: up.url }).then((r) => {
            this.conf.icons = Object.assign({}, this.conf.icons, { [up.k]: r.url });
            this.logoUp = null; this.upList("icon");
            return this._hass.callWS({ type: "ar_4c_dash/set_icon", key: up.k, value: r.url });
          }).then(() => this._toast("Icon set on every phone")).catch((er) => { up.busy = false; this._toast(er && er.message ? er.message : "Couldn't save the icon"); this._render(true); });
          break;
        }
        this._hass.callWS({ type: "ar_4c_dash/logo", op: "upload", data: up.url }).then((r) => {
          const sc = this.srcAt(this.logoPick); sc.logo = { src: r.url }; this.dirty = true;
          this.logoUp = null; this.logoPick = null; this.logoList(); this._toast("Logo added: Save to show it on every phone");
        }).catch((er) => { up.busy = false; this._toast(er && er.message ? er.message : "Couldn't save the logo"); this._render(true); });
        break;
      }
      case "logo-del": {
        ev.stopPropagation();
        this.logos = (this.logos || []).filter((x) => x !== v);
        this._hass.callWS({ type: "ar_4c_dash/logo", op: "delete", url: v }).then((r) => { this.logos = r.logos || []; this._render(true); }).catch(() => {});
        break;
      }
      case "logo-set": { const sc = this.srcAt(this.logoPick); if (v) sc.logo = { src: v }; else delete sc.logo; this.logoPick = null; this.dirty = true; break; }
      case "rtsp-add": (this.draft.rtsp = this.draft.rtsp || []).push({ name: "Camera " + (this.draft.rtsp.length + 1), url: "" }); this.dirty = true; break;
      case "rtsp-rm": this.draft.rtsp.splice(Number(v), 1); this.dirty = true; break;
      case "s-save": if (this.dirty) this.saveSetup(); return;
      case "spren": this.spRen = true; this.spDraft = {}; break;
      case "spren-done": {
        const d = this.spDraft || {}; this.spRen = false; this.spDraft = null;
        if (!Object.keys(d).length) break;
        this.conf.names = Object.assign({}, this.conf.names);
        Object.keys(d).forEach((k) => { const x = d[k].trim(); if (x) this.conf.names[k] = x; else delete this.conf.names[k]; });
        this._hass.callWS({ type: "ar_4c_dash/set_names", names: d }).then(() => this._toast("Speaker names saved: every phone shows them")).catch((er) => this._toast(er && er.message ? er.message : "Couldn't save the names"));
        break;
      }
      case "covg": { const g = (room.shadeGroups || [])[Number(t.getAttribute("data-g"))]; if (g) this.call("cover", v, { entity_id: g.shades }); return; }
      case "gt": { const g = this.uTh(e); if (g && g.ent) { this.setT(e, (g.set === null ? clamp(g.F ? 140 : 60, g.min, g.max) - Number(v) * g.step : g.set) + Number(v) * g.step); this._render(true); } return; }
      case "gt-clr": { const gs = this.draft.geysers || {}; if (gs[e]) { delete gs[e][v]; if (!Object.keys(gs[e]).length) delete gs[e]; } this.dirty = true; break; }
      case "gs-clr": delete this.draft.garageSensors[e]; this.dirty = true; break;
      case "s-stat": { const sc = (this.draft.status = this.draft.status || {}); sc[v] = t.getAttribute("data-on") === "1"; this.dirty = true; break; }
      case "s-names": this.namesOpen = !this.namesOpen; break;
      case "gdo": {
        // garage: open, close, stop; a relay or button just gets pressed
        const d = domain(e), nm = this.name(e);
        if (d === "cover") this.call("cover", v === "close" ? "close_cover" : "open_cover", { entity_id: e });
        else if (d === "lock") this.call("lock", v === "close" ? "lock" : "unlock", { entity_id: e });
        else if (d === "button" || d === "input_button") this.call(d, "press", { entity_id: e });
        else this.call("homeassistant", "turn_on", { entity_id: e });
        this._toast(v === "close" ? nm + ": closing" : v === "open" ? nm + ": opening" : nm);
        return;
      }
      case "utab": this.utab = v; break;
      case "s-spot": {
        const rm = this.draft.rooms[Number(v)], k = t.getAttribute("data-k");
        if (k === "auto") delete rm.spotify; else if (k === "none") rm.spotify = "none"; else rm.spotify = { id: k, name: t.getAttribute("data-n") || "" };
        this.dirty = true; break;
      }
      case "s-listen": { const rm = this.draft.rooms[Number(v)]; rm.listen = t.getAttribute("data-on") === "1"; this.dirty = true; break; }
      case "s-goto": {
        // open a Home Assistant page in the app (Settings > Devices & services)
        if (this.dirty) this._toast("Setup not saved");
        history.pushState(null, "", v);
        window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
        return;
      }
      case "s-ppl": { const pe = (this.draft.people = this.draft.people || { list: [] }); pe.on = v === "1"; if (!Array.isArray(pe.list)) pe.list = []; this.dirty = true; break; }
      case "so-look": if (v) this.P.solar = v; else delete this.P.solar; this._no3s = false; this._save(); break;
      case "s-solar": { const so = (this.draft.solar = this.draft.solar || {}); so.mode = v; so.e = so.e || {}; this.dirty = true; break; }
      case "so-clr": delete this.draft.solar.e[v]; this.dirty = true; break;
      case "so-inv": this.draft.solar[v] = !this.draft.solar[v]; if (!this.draft.solar[v]) delete this.draft.solar[v]; this.dirty = true; break;
      case "s-import": if (this.impArm !== v) { this.impArm = v; break; } this.impArm = null; this.importPanel(v); return;
      case "icopen": this.icOpen = this.icOpen === v ? null : v; this.icCat = null; break;
      case "iccat": this.icCat = v; break;
      case "icpick": {
        // one icon for the whole home: every phone shows it (and updates straight away)
        const k = t.getAttribute("data-k");
        this.conf.icons = Object.assign({}, this.conf.icons);
        if (v) this.conf.icons[k] = v; else delete this.conf.icons[k];
        this._hass.callWS({ type: "ar_4c_dash/set_icon", key: k, value: v || null }).catch((er) => this._toast(er && er.message ? er.message : "Couldn't save the icon"));
        break;
      }
      case "hamenu": {
        // the Home Assistant menu button: the same on every phone
        const on = v === "1";
        if (on) delete this.conf.haMenu; else this.conf.haMenu = false;
        this._hass.callWS({ type: "ar_4c_dash/set_look", menu: on }).catch((er) => this._toast(er && er.message ? er.message : "Couldn't save"));
        break;
      }
      case "look": {
        // Rings or Icons only: the same on every phone (only the background is each phone's own)
        this.conf.look = v === "bare" ? "bare" : "rings";
        this._hass.callWS({ type: "ar_4c_dash/set_look", look: this.conf.look }).catch((er) => this._toast(er && er.message ? er.message : "Couldn't save"));
        break;
      }
      case "bg": this.P.bg = v || null; this._save(); break;
      default: return;
    }
    this._render(act !== "go" && act !== "back");
  }
  _tick() { if (this.page === "home" && !this.sheet && this._ready && this.rooms) this._render(true); }
  _toast(txt) {
    const old = this.app && this.app.querySelector(".msg");
    if (old) old.remove();
    if (!this.app) return;
    const m = document.createElement("div");
    m.className = "msg";
    m.textContent = txt;
    this.app.appendChild(m);
    setTimeout(() => m.remove(), 2200);
  }
}

// ---- the sidebar panel: the same dash, full screen ----------------------------------------
class Ar4cDashPanel extends Ar4cDash {
  connectedCallback() {
    // full screen (set here: an element may not touch its attributes while being created)
    this.style.setProperty("--dash-h", "100dvh");
    this.style.setProperty("--dash-r", "0");
    this._safe();
    this.style.display = "block";
    super.connectedCallback();
    this._lock(true);
  }
  set narrow(v) {}
  set route(v) {}
  set panel(v) {}
}

// Home Assistant swaps in its own element registry while it starts; this file is
// loaded alongside Home Assistant's own scripts, so wait for Home Assistant before
// defining the card, or the card would land in the registry that gets replaced
const define = () => {
  if (!customElements.get("ar-4c-dash")) customElements.define("ar-4c-dash", Ar4cDash);
  if (!customElements.get("ar-4c-dash-panel")) customElements.define("ar-4c-dash-panel", Ar4cDashPanel);
};
if (!document.querySelector("home-assistant") || customElements.get("home-assistant")) define();
else {
  const t0 = Date.now();
  const wait = () => (customElements.get("home-assistant") || Date.now() - t0 > 30000 ? define() : setTimeout(wait, 50));
  wait();
}
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "ar-4c-dash")) window.customCards.push({ type: "ar-4c-dash", name: "AR 4C Dash", description: "The AR Smart Home Residence look as a phone dashboard (the same as the 4C Dash sidebar item).", preview: false });
})();
