"""Watch sources (Control4-style "What would you like to watch?") for the 4C Dash.

The same as AR NSPanel Pro's Residence Watch (and the same source format, so a
panel's sources can be copied over): each room has ``sources``::

    {"id": "netflix", "name": "Netflix", "logo": {"src": "lib:netflix"},
     "steps": [{"t": "on", "e": "media_player.lounge_tv"},
               {"t": "input", "e": "media_player.lounge_tv", "v": "HDMI 1"},
               {"t": "app", "e": "media_player.apple_tv", "v": "Netflix"},
               {"t": "wait", "s": 3}, ...],
     "remote": {"e": "remote.apple_tv", "kind": "appletv"},
     "player": "media_player.apple_tv", "volume": "media_player.denon"}

Tapping a source on a phone runs its steps here, one after the other, for real
(each call is waited for), and every phone with the dash open sees each step
tick off. A step that is already done is skipped. Power works like Control4 /
Savant: each source's ``power`` ({device: {"tv": bool, "sw": bool}}, both true
unless set; a room's older ``watchPower`` still counts) says what TV off switches off, and what changing to a source that
doesn't use it switches off (untick: it stays on, its playback stopped). Each
source's ``exit`` steps run when it is left. Phones send a room number and a source id, never
entities or services.
"""

from __future__ import annotations

import asyncio
import logging
import re
import time
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send

from . import pro_sync, step_options
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)
_DATA = f"{DOMAIN}_watch"
SIGNAL_WATCH = f"{DOMAIN}_watch_changed"
STEP_TYPES = ("on", "press", "input", "source", "app", "scene", "wait", "cmd", "action", "vol")
VOL_MODES = ("set", "up", "down", "mute", "unmute")
STEP_TIMEOUT = 20.0
#: after switching a TV / box on, wait up to this long for it to report "on"
#: before the next step (inputs can't be changed on a TV that is still booting)
BOOT_WAIT = 10.0
MAX_WAIT_STEP = 30.0
OFF_STATES = ("off", "standby", "unavailable", "unknown")

#: remote keys per remote type (remote.send_command)
KEYS: dict[str, dict[str, str]] = {
    "appletv": {"up": "up", "down": "down", "left": "left", "right": "right", "ok": "select", "back": "menu", "home": "home", "menu": "top_menu", "rew": "skip_backward", "ff": "skip_forward", "play": "play_pause"},
    "androidtv": {"up": "DPAD_UP", "down": "DPAD_DOWN", "left": "DPAD_LEFT", "right": "DPAD_RIGHT", "ok": "DPAD_CENTER", "back": "BACK", "home": "HOME", "menu": "MENU", "rew": "MEDIA_REWIND", "ff": "MEDIA_FAST_FORWARD", "play": "MEDIA_PLAY_PAUSE"},
    "roku": {"up": "up", "down": "down", "left": "left", "right": "right", "ok": "select", "back": "back", "home": "home", "menu": "info", "rew": "reverse", "ff": "forward", "play": "play"},
    "ir": {"up": "up", "down": "down", "left": "left", "right": "right", "ok": "ok", "back": "back", "home": "home", "menu": "menu", "rew": "rewind", "ff": "fast_forward", "play": "play_pause", "vup": "volume_up", "vdn": "volume_down", "mute": "mute"},
}

#: the volume buttons of an IR / RF device (VOL_KEYS in ar-4c-dash.js)
VOL_KEYS = ("vup", "vdn", "mute")

#: the remote's own integration decides its key names (a remote picked with the
#: type left on the Apple TV default must still get Android keys, etc.)
REMOTE_PLATFORM_KIND: dict[str, str] = {"androidtv_remote": "androidtv", "apple_tv": "appletv", "roku": "roku"}

#: what a key is called on the phone, for "no code chosen"
KEY_NAMES: dict[str, str] = {"up": "Up", "down": "Down", "left": "Left", "right": "Right", "ok": "OK", "back": "Back", "home": "Home", "menu": "Menu", "rew": "Rewind", "ff": "Fast forward", "play": "Play / pause", "vup": "Volume up", "vdn": "Volume down", "mute": "Mute"}

#: ADB (the Android Debug Bridge integration, media_player.* of platform
#: androidtv) has no remote entity: keys go through androidtv.adb_command as
#: plain Android key codes, which every Android box understands
ADB_KEYS: dict[str, int] = {"up": 19, "down": 20, "left": 21, "right": 22, "ok": 23, "back": 4, "home": 3, "menu": 82, "rew": 89, "ff": 90, "play": 85}


def _platform(hass: Any, e: str) -> str:
    try:
        from homeassistant.helpers import entity_registry as er

        ent = er.async_get(hass).async_get(e)
        return ent.platform if ent else ""
    except Exception:  # noqa: BLE001
        return ""


def _ent(x: Any) -> str | None:
    return x if isinstance(x, str) and "." in x else None


def _dom(e: str | None) -> str:
    return e.split(".", 1)[0] if e else ""


async def _send(hass: Any, e: str, v: str) -> None:
    """A command picked for a device: ADB shell command for an ADB media player,
    device/command for a learned IR code, otherwise remote.send_command."""
    if v.startswith(step_options.BUILT) and v.count("|") >= 2:
        dev, cmd = v.rsplit("|", 1)
        await _built_send(hass, dev, cmd)
        return
    if v.startswith((step_options.MP, step_options.SIR)):
        await _direct_send(hass, v)
        return
    if _dom(e) == "media_player":
        await _call(hass, "androidtv", "adb_command", {"entity_id": e, "command": v})
        return
    if "/" in v:
        hit = next((c for c in await step_options.learned_codes(hass, e) if c["v"] == v), None)
        if hit:
            await _code_send(hass, e, hit["c"], hit["d"])
            return
        if _platform(hass, e) == "broadlink" and not v.startswith("b64:"):
            dev, cmd = v.split("/", 1)
            await _code_send(hass, e, cmd, dev)
            return
    await _code_send(hass, e, v)


async def _built_send(hass: Any, dev: str, cmd: str) -> None:
    """A button of a device made in AR Smart IR Builder. The builder sends it itself,
    with its own repeats, over whichever blaster it was learned on."""
    if not hass.services.has_service(step_options.BUILDER, "test_command"):
        raise ValueError("AR Smart IR Builder isn't running in Home Assistant")
    b = next((x for x in step_options.built(hass) if x["id"] == dev), None)
    if b is None:
        raise ValueError("That device isn't in AR Smart IR Builder any more. Choose it again in Setup.")
    if b["remote"]:
        await _blaster_ready(hass, b["remote"])
    entry, key = dev[len(step_options.BUILT):].split("|", 1)
    await _call(hass, step_options.BUILDER, "test_command", {"entry_id": entry, "device_key": key, "command_name": cmd})


async def _blaster_ready(hass: Any, e: str) -> None:
    """Home Assistant silently drops a learned code while the blaster's remote entity
    is off or offline, so it is switched on first, or we say why."""
    st = hass.states.get(e)
    if st is None or st.state == "unavailable":
        raise ValueError(_name(hass, e) + " is offline in Home Assistant")
    if st.state == "off":
        await _call(hass, "remote", "turn_on", {"entity_id": e})


async def _code_send(hass: Any, e: str, cmd: str, dev: str | None = None) -> None:
    """remote.send_command, once the blaster is ready."""
    if step_options.learns(hass, e):
        await _blaster_ready(hass, e)
    data = {"entity_id": e, "command": cmd}
    if dev:
        data["device"] = dev
    await _call(hass, "remote", "send_command", data)


#: the usual names of each key's learned code (the same list as IR_KEYS in ar-4c-dash.js)
IR_NAMES: dict[str, tuple[str, ...]] = {
    "up": ("up",), "down": ("down",), "left": ("left",), "right": ("right",),
    "ok": ("ok", "enter", "select", "okenter", "enterok", "okselect", "selectok", "center", "centre", "confirm"),
    "back": ("back", "return", "goback"), "home": ("home", "smarthub"), "menu": ("menu", "mainmenu"),
    "rew": ("rewind", "rew", "fastrewind", "reverse", "skipback", "skipbackward", "previous"), "play": ("playpause", "pauseplay", "play"),
    "ff": ("fastforward", "ff", "forward", "fwd", "fastfwd", "skipforward", "next"),
    "vup": ("volumeup", "volup", "volumeplus"), "vdn": ("volumedown", "voldown", "voldn", "volumeminus"), "mute": ("mute", "volumemute"),
}


def _ir_match(cmds: list[tuple[str, str]], k: str) -> str | None:
    """The command that goes with a key, by its name (irMatch in ar-4c-dash.js).
    cmds: (command, name)."""

    def flat(x: str) -> str:
        return re.sub(r"[^a-z0-9]", "", x.lower())

    def bare(x: str) -> str:
        x = re.sub(r"^(key|btn|button|cursor|arrow|dpad|nav)+(?=.)", "", flat(x))
        return re.sub(r"(.)(key|btn|button|arrow)$", r"\1", x)

    for f in (flat, bare):
        for n in IR_NAMES[k]:
            for c, name in cmds:
                if f(name) == n:
                    return c
    return None


def _ir_volume(hass: Any, src: dict[str, Any]) -> dict[str, Any] | None:
    """The IR device that does this source's volume, or None for the normal volume
    commands (volBy and volRem in ar-4c-dash.js). Chosen in Setup; else IR when the
    remote is IR and no player / volume device picked can change its volume."""
    rem = src.get("remote") if isinstance(src.get("remote"), dict) else {}
    re_ = _ent(rem.get("e"))
    by = src.get("volBy")
    if not by:
        d = _ent(src.get("volume")) or _ent(src.get("player"))
        st = hass.states.get(d) if d else None
        try:
            can = bool(int(st.attributes.get("supported_features") or 0) & (4 | 1024)) if st else False
        except (TypeError, ValueError):
            can = False
        plat = _platform(hass, re_) if re_ else ""
        ir = bool(re_) and (
            rem.get("kind") == "ir"
            or plat == step_options.BUILDER
            or (_dom(re_) == "remote" and step_options.learns(hass, re_))
            or (_dom(re_) == "media_player" and plat != "androidtv")
            or _dom(re_) not in ("remote", "media_player")
        )
        by = "ir" if ir and not can else "device"
    if by != "ir":
        return None
    if isinstance(src.get("volir"), dict) and _ent(src["volir"].get("e")):
        return src["volir"]
    own = "manual." + re.sub(r"[^a-z0-9_]", "_", str(src.get("id")).lower())
    return {**{k: rem[k] for k in ("dev", "name") if rem.get(k)}, "e": re_ or own, "kind": "ir"}


async def _vol_key(hass: Any, vol: dict[str, Any], k: str) -> None:
    keys = vol.get("keys") if isinstance(vol.get("keys"), dict) else {}
    if _direct(hass, keys.get(k)):
        await _direct_send(hass, keys[k])
        return
    await _ir_key(hass, vol["e"], vol, k)


def _direct(hass: Any, cmd: Any) -> bool:
    """A command that says by itself what to do: a button, a script, a media player's action."""
    if not isinstance(cmd, str):
        return False
    if cmd.startswith((step_options.MP, step_options.SIR)):
        return True
    return bool(re.fullmatch(r"(%s)\.[a-z0-9_]+" % "|".join(step_options.HA_PRESS), cmd))


async def _direct_send(hass: Any, cmd: str) -> None:
    if cmd.startswith((step_options.MP, step_options.SIR)):
        e, act = cmd.split(":", 1)[1].split("|", 1)
    else:
        e, act = cmd, ""
    st = hass.states.get(e)
    if st is None:
        raise ValueError(_name(hass, e) + " isn't in Home Assistant any more. Pick another button in Setup.")
    if st.state == "unavailable":
        raise ValueError(_name(hass, e) + " is offline in Home Assistant")
    if cmd.startswith(step_options.SIR):
        ent = step_options.code_player(hass, e)
        hit = step_options.code_set(ent).get(act) if ent is not None else None
        if hit is None:
            raise ValueError(_name(hass, e) + " has no code for that any more. Pick another in Setup.")
        blaster = getattr(ent, "_controller_data", None)
        if isinstance(blaster, str) and blaster.startswith("remote.") and hass.states.get(blaster) is not None:
            await _blaster_ready(hass, blaster)
        await asyncio.wait_for(ent.send_command(hit[1]), STEP_TIMEOUT)
    elif cmd.startswith(step_options.MP):
        data: dict[str, Any] = {"entity_id": e}
        if act.startswith("source:"):
            await _call(hass, "media_player", "select_source", {**data, "source": act[7:]})
        elif act == "mute":
            await _call(hass, "media_player", "volume_mute", {**data, "is_volume_muted": not bool(st.attributes.get("is_volume_muted"))})
        elif act in step_options.MP_ACTIONS:
            svc = {"play_pause": "media_play_pause", "stop": "media_stop", "next": "media_next_track", "previous": "media_previous_track"}.get(act, act)
            await _call(hass, "media_player", svc, data)
    elif _dom(e) in ("button", "input_button"):
        await _press(hass, e)
    elif _dom(e) in ("script", "scene"):
        await _call(hass, _dom(e), "turn_on", {"entity_id": e})
    else:
        await _call(hass, "homeassistant", "toggle", {"entity_id": e})


async def _ir_key(hass: Any, e: str, rem: dict[str, Any], k: Any) -> None:
    """A button on the Watch page's remote. Learned codes are kept per learned device,
    so the device ("dev") goes with the command chosen for the button. What wasn't
    chosen in Setup is worked out: the picked / only device, the command by its name."""
    if k not in KEY_NAMES:
        return
    keys = rem.get("keys") if isinstance(rem.get("keys"), dict) else {}
    cmd, dev = keys.get(k), rem.get("dev")
    if isinstance(cmd, str) and cmd.startswith("b64:"):
        await _code_send(hass, e, cmd)
        return
    if not dev or not cmd:
        # a held arrow repeats a few times a second: the lists are read once, then kept a moment
        seen = hass.data.setdefault(f"{DOMAIN}_ir_codes", {})
        if e not in seen or time.monotonic() - seen[e][0] > 10:
            seen[e] = (time.monotonic(), await step_options.ir_codes(hass, e))
        codes, auto = seen[e][1]
        own = any(c["g"] == "Learned on the remote" for c in codes)
        dev = dev or auto
        cmd = cmd or _ir_match([(c["c"], c.get("cl") or c["c"]) for c in codes if c["d"] == dev], k)
        if not dev:
            if _dom(e) != "remote":
                raise ValueError(f"Nothing chosen for {KEY_NAMES[k]}. Pick it in Setup › Watch sources › Remote")
            if own or (codes and any(c["g"] == "AR Smart IR Builder" for c in codes)):
                raise ValueError("Choose the learned device in Setup › Watch sources › Remote")
            if not cmd:
                if step_options.learns(hass, e):
                    raise ValueError("No learned codes found for " + _name(hass, e) + ". Choose what each button does in Setup › Watch sources › Remote")
                cmd = KEYS["ir"][k]  # an IR remote with fixed names: up, down, ok...
    if not cmd:
        raise ValueError(f"No code chosen for {KEY_NAMES[k]}. Pick one in Setup.")
    if _direct(hass, cmd):
        await _direct_send(hass, cmd)
        return
    if dev and dev.startswith(step_options.BUILT):
        await _built_send(hass, dev, cmd)
        return
    if _dom(e) != "remote":
        raise ValueError(f"Nothing chosen for {KEY_NAMES[k]}. Pick it in Setup › Watch sources › Remote")
    await _code_send(hass, e, cmd, dev)


async def _press(hass: Any, e: str) -> None:
    """button.* and input_button.* are pressed, never turned on / off."""
    await _call(hass, "input_button" if _dom(e) == "input_button" else "button", "press", {"entity_id": e})


def _name(hass: Any, e: str | None) -> str:
    if not e:
        return ""
    st = hass.states.get(e)
    return (st.attributes.get("friendly_name") if st else None) or e.split(".", 1)[-1].replace("_", " ").title()


def step_label(hass: Any, st: dict[str, Any]) -> list[str]:
    """[what, on what] for the panel's checklist."""
    t, e, v = st.get("t"), _ent(st.get("e")), st.get("v")
    n = _name(hass, e)
    if t == "_off":
        return ["Turning off " + _name(hass, _ent(st.get("dev")) or e), ""]
    if t == "_stop":
        return ["Stopping " + n, ""]
    if t == "on":
        return ["Turning on " + n, ""] if _dom(e) not in ("button", "input_button") else ["Pressing " + n, ""]
    if t == "press":
        return ["Pressing " + n, ""]
    if t == "input":
        return ["Switching to " + str(st.get("label") or v or n or "?"), n if v else ""]
    if t == "source":
        return ["Source " + str(v or n or "?"), n if v else ""]
    if t == "app":
        return ["Opening " + str(st.get("label") or v or n or "?"), n if v else ""]
    if t == "scene":
        return ["Running " + n, ""]
    if t == "wait":
        return ["Waiting " + str(st.get("s") or 0) + " s", ""]
    if t == "cmd":
        return ["Sending " + str(st.get("label") or v or "?"), n]
    if t == "vol":
        m, k = st.get("m") or "set", st.get("n")
        if m == "set":
            return ["Volume to " + str(int(k if isinstance(k, (int, float)) else 30)) + "%", n]
        if m in ("up", "down"):
            return ["Volume " + m + " " + str(int(k if isinstance(k, (int, float)) else 1)), n]
        return ["Muting" if m == "mute" else "Unmuting", n]
    return [str(st.get("label") or v or "Action"), n]


async def _call(hass: Any, domain: str, service: str, data: dict[str, Any]) -> None:
    await asyncio.wait_for(hass.services.async_call(domain, service, data, blocking=True), STEP_TIMEOUT)


async def _wait_on(hass: Any, e: str, limit: float = BOOT_WAIT) -> None:
    end = time.monotonic() + limit
    while time.monotonic() < end:
        st = hass.states.get(e)
        if st is not None and st.state not in OFF_STATES:
            return
        await asyncio.sleep(0.5)


async def run_step(hass: Any, st: dict[str, Any]) -> str:
    """Do one step. Returns "done" or "skip" (already so); raises on failure."""
    if st.get("t") in ("_off", "_stop"):
        return await _power_step(hass, st)
    t, e, v = st.get("t"), _ent(st.get("e")), st.get("v")
    cur = hass.states.get(e) if e else None
    d = _dom(e)
    if t == "press" or (t in ("on", "input", "source", "app") and d in ("button", "input_button")):
        if not e:
            raise ValueError("no button picked")
        await _press(hass, e)
        return "done"
    if t == "on" and d == "remote":
        if isinstance(v, str) and v:
            # an IR / RF remote: send its power command (we can't know whether the TV is on)
            await _send(hass, e, v)
            return "done"
        if cur is not None and cur.state not in OFF_STATES:
            return "skip"
        await _call(hass, "remote", "turn_on", {"entity_id": e})
        return "done"
    if t in ("input", "source", "app") and d == "remote":
        if not isinstance(v, str) or not v:
            raise ValueError("no command picked")
        acts = cur.attributes.get("activity_list") if cur is not None else None
        if isinstance(acts, list) and v in acts:
            # one of the remote's own activities / apps (picked from its list)
            if cur is not None and cur.attributes.get("current_activity") == v and cur.state not in OFF_STATES:
                return "skip"
            await _call(hass, "remote", "turn_on", {"entity_id": e, "activity": v})
            return "done"
        await _send(hass, e, v)
        return "done"
    if t == "on":
        if not e:
            raise ValueError("no device picked")
        if cur is not None and cur.state not in OFF_STATES:
            return "skip"
        await _call(hass, "homeassistant", "turn_on", {"entity_id": e})
        if e.startswith("media_player."):
            await _wait_on(hass, e)
        return "done"
    via = _ent(st.get("via"))
    if t in ("input", "source", "app") and via and _dom(via) == "select":
        # the device's own input selector (many amps / receivers)
        if not isinstance(v, str) or not v:
            raise ValueError("no input picked")
        sel = hass.states.get(via)
        if sel is not None and sel.state == v:
            return "skip"
        if cur is not None and cur.state in OFF_STATES and d == "media_player":
            await _call(hass, "homeassistant", "turn_on", {"entity_id": e})
            await _wait_on(hass, e)
        await _call(hass, "select", "select_option", {"entity_id": via, "option": v})
        return "done"
    if t in ("input", "source", "app"):
        if not e or not isinstance(v, str) or not v:
            raise ValueError("no device / input picked")
        if cur is not None and cur.attributes.get("source") == v:
            return "skip"
        if cur is not None and cur.state in OFF_STATES:
            await _call(hass, "homeassistant", "turn_on", {"entity_id": e})
            await _wait_on(hass, e)
        await _call(hass, "media_player", "select_source", {"entity_id": e, "source": v})
        return "done"
    if t == "scene":
        if not e:
            raise ValueError("no scene picked")
        await _call(hass, e.split(".", 1)[0], "turn_on", {"entity_id": e})
        return "done"
    if t == "wait":
        await asyncio.sleep(max(0.0, min(MAX_WAIT_STEP, float(st.get("s") or 0))))
        return "done"
    if t == "cmd":
        if not e or not v:
            raise ValueError("no remote / command picked")
        await _send(hass, e, v)
        return "done"
    if t == "vol":
        if not e:
            raise ValueError("no media player picked")
        m, k = st.get("m") or "set", st.get("n")
        if m == "mute" or m == "unmute":
            await _call(hass, "media_player", "volume_mute", {"entity_id": e, "is_volume_muted": m == "mute"})
            return "done"
        if cur is not None and cur.state in OFF_STATES:
            await _call(hass, "homeassistant", "turn_on", {"entity_id": e})
            await _wait_on(hass, e)
        if m == "set":
            pct = max(0.0, min(100.0, float(k if isinstance(k, (int, float)) else 30)))
            await _call(hass, "media_player", "volume_set", {"entity_id": e, "volume_level": round(pct / 100, 2)})
            return "done"
        if m in ("up", "down"):
            for i in range(max(1, min(20, int(k if isinstance(k, (int, float)) else 1)))):
                if i:
                    await asyncio.sleep(0.2)
                await _call(hass, "media_player", "volume_" + m, {"entity_id": e})
            return "done"
        raise ValueError(f"unknown volume change {m!r}")
    if t == "action":
        if not isinstance(v, str) or "." not in v:
            raise ValueError("no action picked")
        domain, service = v.split(".", 1)
        data = dict(st.get("d")) if isinstance(st.get("d"), dict) else {}
        if e:
            data["entity_id"] = e
        await _call(hass, domain, service, data)
        return "done"
    raise ValueError(f"unknown step {t!r}")


# ---- Control4 / Savant-style power: what goes off when the TV goes off or the source changes ----


def _legacy_keep(src: dict[str, Any]) -> set[str]:
    """Devices an older config marked "stay on after Room Off" (the per-step tick)."""
    return {st["e"] for st in src.get("steps") or [] if isinstance(st, dict) and st.get("off") is False and _ent(st.get("e"))}


def _steps(lst: Any) -> list[dict[str, Any]]:
    """A saved step list (the "_off" / "_stop" steps are ours, never from the config)."""
    return [s for s in lst or [] if isinstance(s, dict) and isinstance(s.get("t"), str) and not s["t"].startswith("_")] if isinstance(lst, list) else []


def _turned_on(src: dict[str, Any]) -> list[list[Any]]:
    """Everything a source switches on, as [how, entity, command, device] items:
    how it goes off (turned off; a remote's off command; a button can't be turned
    off, so its off button is pressed, if one was picked) and the device the
    room's power toggles are kept by. Its player and volume device are in it too."""
    out: list[list[Any]] = []

    def add(item: list[Any]) -> None:
        if not any(x[:3] == item[:3] for x in out):
            out.append(item)

    for st in _steps(src.get("steps")):
        if st.get("t") not in ("on", "input", "source", "app"):
            continue
        e = _ent(st.get("e"))
        d = _dom(e)
        if not e or d in ("scene", "script"):
            continue
        if d in ("button", "input_button"):
            if _ent(st.get("offE")):
                add(["press", st["offE"], None, e])
        elif d == "remote":
            if st.get("t") != "on":
                continue  # an input sent through a remote: the remote itself stays
            add(["cmd", e, st["offV"], e] if isinstance(st.get("offV"), str) and st["offV"] else ["off", e, None, e])
        else:
            add(["off", e, None, e])
    for e in (src.get("player"), src.get("volume")):
        if _ent(e):
            add(["off", e, None, e])
    return out


def _uses(src: dict[str, Any] | None) -> set[str]:
    """Every device a source uses: what it leaves alone when it takes over from another."""
    out: set[str] = set()
    if not src:
        return out
    for st in _steps(src.get("steps")):
        for k in ("e", "via", "offE"):
            if _ent(st.get(k)):
                out.add(st[k])
    for k in ("player", "volume"):
        if _ent(src.get(k)):
            out.add(src[k])
    rem = src.get("remote")
    if isinstance(rem, dict) and _ent(rem.get("e")):
        out.add(rem["e"])
    return out


def _power_on(power: Any, legacy: set[str], dev: str, when: str) -> bool:
    """Does this device go off? when: "tv" (TV off / Room Off) or "sw" (changing to
    a source that doesn't use it). Default: yes, unless an older config said stay on."""
    p = power.get(dev) if isinstance(power, dict) else None
    if isinstance(p, dict) and isinstance(p.get(when), bool):
        return p[when]
    return dev not in legacy


def _pmap(room: Any, src: dict[str, Any] | None) -> dict[str, Any]:
    """The power toggles that apply: the source's own (``"power"`` in the source,
    set in the source's editor), over the room's older ones."""
    out: dict[str, Any] = {e: dict(p) for e, p in (room.items() if isinstance(room, dict) else []) if isinstance(p, dict)}
    sp = src.get("power") if src else None
    for e, p in (sp.items() if isinstance(sp, dict) else []):
        if isinstance(p, dict):
            out[e] = {**out.get(e, {}), **p}
    return out


def _exit_runs(st: dict[str, Any], when: str) -> bool:
    """Does a leaving step run now? when: "tv" (TV off / Room Off) or "sw" (another
    source picked). A "Press button" step has its own switches ("when": {"tv", "sw"});
    by default it's sent on TV off only, since a button like Power would switch the
    TV off when only the source changes. Every other leaving step runs on both."""
    if st.get("t") != "press":
        return True
    w = st.get("when")
    if isinstance(w, dict) and isinstance(w.get(when), bool):
        return w[when]
    return when == "tv"


def _start_pow(st: dict[str, Any]) -> bool:
    """A starting step that sends a power toggle: a button, or an IR / RF power
    command. It can't tell whether the TV is on, so sent while it's on it switches
    it off."""
    t, d = st.get("t"), _dom(_ent(st.get("e")))
    if t == "press":
        return True
    if t == "on" and d == "remote" and isinstance(st.get("v"), str) and st["v"]:
        return True
    return t in ("on", "input", "source", "app") and d in ("button", "input_button")


def _start_runs(st: dict[str, Any], when: str) -> bool:
    """Does a starting step run? when: "tv" (coming from TV off) or "sw" (changing
    source). Its own switches ("when": {"tv", "sw"}) decide; by default a power
    toggle runs from TV off only, every other step both."""
    w = st.get("when")
    if isinstance(w, dict) and isinstance(w.get(when), bool):
        return w[when]
    return when == "tv" or not _start_pow(st)


def _is_on(hass: Any, e: str) -> bool | None:
    """The "check first" entity: is the TV on? None: it can't say."""
    cur = hass.states.get(e)
    if cur is None or cur.state in ("unavailable", "unknown", ""):
        return None
    if _dom(e) == "sensor":
        try:
            return float(cur.state) > 15  # a smart plug's power reading, in W
        except ValueError:
            return cur.state.lower() not in ("off", "standby", "idle")
    return cur.state not in OFF_STATES


def _start_skip(hass: Any, st: dict[str, Any], when: str) -> bool:
    """Skip this starting step now? A power toggle with a "check first" entity is
    sent only when that says the TV is off, whichever way the source was picked."""
    chk = _ent(st.get("chk"))
    if chk and _start_pow(st):
        on = _is_on(hass, chk)
        if on is not None:
            return on
    return not _start_runs(st, when)


def _leave_plan(used: list[list[Any]], old: dict[str, Any] | None, new: dict[str, Any] | None, power: Any, legacy: set[str], when: str) -> tuple[list[dict[str, Any]], list[list[Any]]]:
    """Leaving a source: its "when leaving" steps, then every device switched on
    since the last TV off that the new source doesn't use goes off, or, when the
    room keeps it on, its playback is stopped. Returns (steps, what is still on)."""
    keep = _uses(new)
    steps = [st for st in _steps(old.get("exit")) if _exit_runs(st, when)] if old else []
    still: list[list[Any]] = []
    stopped: set[str] = set()
    for item in used:
        if len(item) < 4:
            item = list(item) + [item[1]]
        how, e, cmd, dev = item[:4]
        if dev in keep:
            still.append(item)
        elif _power_on(power, legacy, dev, when):
            steps.append({"t": "_off", "how": how, "e": e, "v": cmd, "dev": dev})
        else:
            still.append(item)
            if _dom(dev) == "media_player" and dev not in stopped:
                stopped.add(dev)
                steps.append({"t": "_stop", "e": dev})
    return steps, still


async def _power_step(hass: Any, st: dict[str, Any]) -> str:
    """The "_off" / "_stop" steps from _leave_plan."""
    e = _ent(st.get("e"))
    if not e:
        return "skip"
    cur = hass.states.get(e)
    if st["t"] == "_stop":
        if cur is None or cur.state not in ("playing", "paused", "buffering"):
            return "skip"
        try:
            await _call(hass, "media_player", "media_stop", {"entity_id": e})
        except Exception:  # noqa: BLE001 - not every player can stop
            await _call(hass, "media_player", "media_pause", {"entity_id": e})
        return "done"
    how = st.get("how")
    if how == "press":
        await _press(hass, e)
        return "done"
    if how == "cmd":
        await _send(hass, e, str(st.get("v")))  # an IR power toggle: we can't know whether it's on
        return "done"
    if cur is not None and cur.state in OFF_STATES:
        return "skip"
    if step_options.learns(hass, e):
        return "skip"  # the blaster itself stays on: off, it ignores every code, in every room
    await _call(hass, "homeassistant", "turn_off", {"entity_id": e})
    return "done"




class _Watch:
    """Which source is on in each room, and the current / last run."""

    def __init__(self) -> None:
        self.active: dict[str, str] = {}  # room -> source id
        #: the last run anywhere (older phones read this one)
        self.run: dict[str, Any] | None = None
        #: room -> that room's own current / last run, so each room is followed on its own
        self.runs: dict[str, dict[str, Any]] = {}
        #: room -> the task running that room's start: a start in one room never cancels another room's
        self.tasks: dict[str, asyncio.Task] = {}
        #: room -> everything the room's sources switched on since the last TV off
        self.used: dict[str, list[list[Any]]] = {}
        #: room -> the last source started (before it finishes)
        self.cur: dict[str, str] = {}


def _w(hass: HomeAssistant) -> _Watch:
    w = hass.data.get(_DATA)
    if w is None:
        w = hass.data[_DATA] = _Watch()
    return w


def state(hass: HomeAssistant) -> dict[str, Any]:
    w = _w(hass)
    return {"active": dict(w.active), "run": w.run, "runs": dict(w.runs)}


@callback
def _tell(hass: HomeAssistant) -> None:
    async_dispatcher_send(hass, SIGNAL_WATCH)
    pro_sync.dash_changed(hass)  # AR NSPanel Pro, if it's installed, shows the same source


def _source(cfg: dict[str, Any], room: Any, sid: Any) -> dict[str, Any] | None:
    rooms = cfg.get("rooms") or []
    if not isinstance(room, int) or not 0 <= room < len(rooms):
        return None
    return next((s for s in rooms[room].get("sources") or [] if s.get("id") == sid), None)


def _power(cfg: dict[str, Any], room: Any) -> tuple[dict[str, Any], set[str]]:
    """The room's power toggles (watchPower: {device: {"tv": bool, "sw": bool}})
    and what older configs kept on."""
    rooms = cfg.get("rooms") or []
    r = rooms[room] if isinstance(room, int) and 0 <= room < len(rooms) and isinstance(rooms[room], dict) else {}
    pw = r.get("watchPower")
    legacy: set[str] = set()
    for s in r.get("sources") or []:
        if isinstance(s, dict):
            legacy |= _legacy_keep(s)
    return (pw if isinstance(pw, dict) else {}), legacy


def _key(v: dict[str, Any]) -> str:
    """A room's key in the watch state: its number, or home:number for a second home."""
    home = v.get("home") or "h1"
    return str(v.get("room")) if home == "h1" else f"{home}:{v.get('room')}"


async def _run(hass: HomeAssistant, room: int, src: dict[str, Any], key: str, home: str, pre: list[dict[str, Any]], when: str = "tv") -> None:
    """pre: leaving the source that was on (its leaving steps, what goes off).
    when: "tv" (coming from TV off) or "sw" (changing source)."""
    w = _w(hass)
    steps = pre + _steps(src.get("steps"))
    run = {"id": int(time.time() * 1000), "room": room, "home": home, "key": key, "src": src.get("id"), "steps": [step_label(hass, s) for s in steps], "state": ["wait"] * len(steps), "i": 0, "done": False, "fails": 0}
    w.run = run
    w.runs[key] = run
    _tell(hass)
    for i, st in enumerate(steps):
        run["i"] = i
        run["state"][i] = "go"
        _tell(hass)
        try:
            if i >= len(pre) and _start_skip(hass, st, when):
                run["state"][i] = "skip"  # e.g. a power toggle while the TV is on
                _tell(hass)
                continue
            run["state"][i] = await run_step(hass, st)
        except asyncio.CancelledError:
            raise
        except Exception as err:  # noqa: BLE001 - one failed step must not stop the rest
            run["state"][i] = "fail"
            run["fails"] += 1
            _LOGGER.warning("4C Dash watch %s: step %d (%s) failed: %s", src.get("id"), i + 1, st.get("t"), err)
    run["done"] = True
    w.active[key] = src.get("id")
    _tell(hass)


async def async_action(hass: HomeAssistant, cfg: dict[str, Any], action: str, v: dict[str, Any]) -> None:
    """start / key / vol / mute / off, from a phone."""
    w = _w(hass)
    room = v.get("room")
    key = _key(v)
    if action == "start":
        src = _source(cfg, room, v.get("src"))
        if src is None:
            return
        t = w.tasks.get(key)
        if t and not t.done():
            t.cancel()  # only this room's start
        was = w.cur.get(key) or w.active.get(key)
        if was == src.get("id"):
            pre, still = [], list(w.used.get(key, []))
        else:
            # changing source: what the old one used and this one doesn't goes off
            power, legacy = _power(cfg, room)
            old = _source(cfg, room, was) if was else None
            pre, still = _leave_plan(list(w.used.get(key, [])), old, src, _pmap(power, old), legacy, "sw")
        w.used[key] = still + [x for x in _turned_on(src) if not any(y[:3] == x[:3] for y in still)]
        w.cur[key] = src.get("id")
        w.tasks[key] = hass.async_create_task(_run(hass, room, src, key, v.get("home") or "h1", pre, "sw" if was else "tv"))
        return
    src = _source(cfg, room, w.cur.get(key) or w.active.get(key) or v.get("src"))
    if action == "off":
        t = w.tasks.pop(key, None)
        if t and not t.done():
            t.cancel()
        offs = list(w.used.pop(key, []))
        if src is not None:
            offs += [x for x in _turned_on(src) if not any(y[:3] == x[:3] for y in offs)]
        power, legacy = _power(cfg, room)
        # the source's leaving steps, then everything the room's toggles switch off
        # with the TV (what stays on has its playback stopped)
        for st in _leave_plan(offs, src, None, _pmap(power, src), legacy, "tv")[0]:
            try:
                await run_step(hass, st)
            except Exception:  # noqa: BLE001 - one device must not stop the rest
                _LOGGER.warning("4C Dash watch: TV off step %s %s failed", st.get("t"), st.get("e"), exc_info=True)
        w.active.pop(key, None)
        w.cur.pop(key, None)
        w.runs.pop(key, None)
        if w.run and w.run.get("key") == key:
            w.run = None
        _tell(hass)
        return
    if src is None:
        return
    if action == "key":
        k = v.get("k")
        rem = src.get("remote") if isinstance(src.get("remote"), dict) else {}
        re_ = _ent(rem.get("e"))
        plat = _platform(hass, re_) if re_ else ""
        kind = REMOTE_PLATFORM_KIND.get(plat, "")
        chosen = (rem.get("keys") or {}).get(k) if isinstance(rem.get("keys"), dict) and isinstance(k, str) else None
        if _direct(hass, chosen):
            await _direct_send(hass, chosen)
            return
        other = str(rem.get("dev") or "").startswith((step_options.BUILT, step_options.SIR, step_options.MP, "dev:", "own:"))
        if re_ and (
            (rem.get("kind") == "ir" and other)
            or (_dom(re_) == "remote" and not kind and (rem.get("kind") == "ir" or step_options.learns(hass, re_)))
            or (_dom(re_) == "media_player" and plat != "androidtv")
            or _dom(re_) not in ("remote", "media_player")
        ):
            await _ir_key(hass, re_, rem, k)
            return
        kind = kind or str(rem.get("kind") or "appletv")
        cmd = KEYS.get(kind, KEYS["appletv"]).get(k) if isinstance(k, str) else None
        custom = rem.get("keys") if isinstance(rem.get("keys"), dict) else {}
        cmd = custom.get(k) or cmd
        player = _ent(src.get("player"))
        if re_ and _dom(re_) == "media_player":
            code = custom.get(k) or (("input keyevent %d" % ADB_KEYS[k]) if k in ADB_KEYS else None)
            if code:
                await _call(hass, "androidtv", "adb_command", {"entity_id": re_, "command": code})
        elif k == "play" and player and not re_:
            await _call(hass, "media_player", "media_play_pause", {"entity_id": player})
        elif re_ and cmd:
            await _call(hass, "remote", "send_command", {"entity_id": re_, "command": cmd})
        elif player and k in ("rew", "ff"):
            await _call(hass, "media_player", "media_previous_track" if k == "rew" else "media_next_track", {"entity_id": player})
    elif action == "vol":
        ir = _ir_volume(hass, src)
        if ir:
            await _vol_key(hass, ir, "vup" if (v.get("d") or 1) > 0 else "vdn")
            return
        e = _ent(src.get("volume")) or _ent(src.get("player"))
        if e:
            await _call(hass, "media_player", "volume_up" if (v.get("d") or 1) > 0 else "volume_down", {"entity_id": e})
    elif action == "mute":
        ir = _ir_volume(hass, src)
        if ir:
            await _vol_key(hass, ir, "mute")
            return
        e = _ent(src.get("volume")) or _ent(src.get("player"))
        st = hass.states.get(e) if e else None
        if e:
            await _call(hass, "media_player", "volume_mute", {"entity_id": e, "is_volume_muted": not bool(st and st.attributes.get("is_volume_muted"))})
