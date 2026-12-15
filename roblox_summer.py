#!/usr/bin/env python3
"""
Roblox Summer auto-loop (macOS).

Reads the Roblox window with Apple's built-in text recognition, so there are no
template images to crop and it adapts to any window size automatically.

Loop: Play -> "Pick Teleport" menu: click SUMMER EVENT -> walk to the Forecast / Summer Event
      boards (they are tiny at the spawn point: it just walks straight at them, then turns to line up in
      SHORT steps once they are readable) until the matchmaking popup / Captcha shows (then STOP) -> Find Match -> read the captcha digits
      (5-9 digits, the popup showed 7) -> click the "?" box -> type -> Submit
      -> loaded in ("Vote start" panel, Units button left, minimap bottom-right): press YES
      -> press the Elyssia (Abyssal) card, and once 2000 yen is in hand hover spots and click only
         where the placement dome is BLUE (valid); try spot after spot until one sticks
      -> after placement, repeat: press 2 five times, then make five random gameplay clicks,
         until Victory/Defeat (unit upgrades are not attempted)
      -> Next -> click randomly (1/sec) until "Return to Lobby" is visible -> click it
      -> wait for Play -> repeat.

Setup (Terminal):
    pip3 install pyautogui pillow pyobjc-framework-Vision pyobjc-framework-Quartz
    python3 roblox_summer_loop.py
Then allow your Terminal app in System Settings > Privacy & Security:
    Screen Recording  and  Accessibility
"""
import difflib
import json
import os
import queue
import random
import re
import subprocess
import tempfile
import threading
import time
import tkinter as tk
import urllib.error
import urllib.parse
import urllib.request
import uuid
from collections import namedtuple
from tkinter import messagebox, ttk

import Foundation
import Quartz
import Vision
import pyautogui
from PIL import Image, ImageChops, ImageDraw, ImageStat, ImageTk

pyautogui.PAUSE = 0.05
pyautogui.FAILSAFE = True  # shove the mouse into a screen corner = emergency stop

# Add more modes here later. turn_key rotates the camera, walk_key walks forward.
MODES = {"Summer": {"turn_key": "right", "walk_key": "w"}}

# ------------------------------------------------------------ tunables ----
# --- finding the Forecast board (still overshooting? lower TURN_MAX / SEARCH_STEP a bit more) ---
ALIGN_TOL = 0.09          # sign counts as "lined up" when within this of screen centre (0..1)
TURN_MIN, TURN_MAX = 0.06, 0.14   # seconds a single steering tap may last (short = no overshoot)
SEARCH_STEP = 0.10        # seconds per tiny turn while the board is out of view
SEARCH_MIN = 0.05         # smallest search step (used after it has just swung past the board)
TURN_SETTLE = 0.2         # extra pause after every turn so the camera has fully stopped before the screenshot
LOST_LOOKS = 3            # look this many times before deciding the board is really gone (OCR can flicker)
WALK_MAX = 20             # seconds to keep walking straight before giving up and re-aligning
BLIND_TRIES = 3           # after teleporting the boards are too small to read: walk straight at them this many times
BLIND_MAX = 12            # seconds per blind walk
WALK_DRIFT = 0.22         # while walking, stop and re-aim if the board drifts this far off-centre (0..1)
WALK_JUMP = 3.0           # tap jump this often while walking (hops small obstacles / players); None = off
PLAY_RETRY = 8            # seconds before pressing Play again if the Pick Teleport menu didn't open
# --- in game ---
SLOT_HOTKEY = "3"         # last-resort key for the Elyssia slot if clicking the card fails (None = off)
UNIT_NAME, UNIT_ALT = "elyssia", "abyssal"   # text on the unit card to click
UNIT_SLOT_FX, CARD_FY = 0.468, 0.915         # fallback card position (3rd slot) if the name isn't read
UNIT_COST = 2000          # the map is not touched while money is known to be below this
UNIT_LIMIT = 2            # the game's per-unit cap (the "n/2" on the card)
START_WAIT = 20           # seconds loaded in with no Start button visible before carrying on without it
PRESS_WHILE_POOR = True   # keep attempting to press the Elyssia card while under UNIT_COST
CARD_RETRY = 2.5          # seconds between those attempts
CARD_TRUST = 10           # failed "is it selected?" checks before assuming the hints just can't be read
PLACE_TIMEOUT = 150       # seconds of being able to afford her before giving up on placing and moving on
RED_SKIP = 0.025          # skip a hover spot if more than this share of pixels around it is lane-red
SEARCH_KEYS = ("a", "d")  # strafe left / right to look for open ground when no spot works
# candidate click spots (fractions of the window): below the vote panel, above the unit bar,
# clear of the Units button (left), Level info panel (right) and minimap (bottom-right)
# --- placing on blue ground, then repeating the replacement action sequence ---
BLUE_MIN = 0.12           # share of blue "range glow" pixels around the cursor needed before a click
                          # (measured on real frames: valid 0.20-0.23, invalid 0.01, plain scenery <= 0.07)
SCAN_BATCH = 10           # hover at most this many spots per tick so Victory/Defeat is still noticed
F_SPOT = (0.968, 0.522)   # retained for compatibility; the upgrade panel is no longer opened
UNITS_BEFORE_UPGRADE = UNIT_LIMIT
ACTION_2_PRESSES = 5      # press the 2 hotkey five times...
ACTION_RANDOM_CLICKS = 5  # ...then make five random gameplay clicks; repeat until Victory/Defeat
ACTION_DELAY = 0.12       # short pause between each keypress/click
SPOTS = [(fx, fy) for fy in (0.42, 0.52, 0.62, 0.72) for fx in (0.18, 0.28, 0.38, 0.48, 0.58, 0.68, 0.76)]

CAP = os.path.join(tempfile.gettempdir(), "rbx_capture.png")
Hit = namedtuple("Hit", "text t cx cy w h fx fy")  # px coords + 0..1 fractions

# Belde System access-code sign-in + usage reporting. The code is sent directly to
# Firebase Authentication over HTTPS and is never saved to disk by this program.
FIREBASE_API_KEY = "AIzaSyC6xP26eUy1FIBZuzOqq8hPqi9UjymB0sg"
FIREBASE_DATABASE_URL = "https://room-test-98837-default-rtdb.firebaseio.com"
FIREBASE_AUTH_URL = "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword"
FIREBASE_TOKEN_URL = "https://securetoken.googleapis.com/v1/token"
USAGE_HEARTBEAT_SECONDS = 5


def contact_sign_in(username, access_code):
    username = username.strip().lower()
    if not re.fullmatch(r"[a-z0-9_]{3,24}", username):
        raise ValueError("Enter your Contact Center username (3–24 letters, numbers or underscores).")
    if not access_code or len(access_code) < 6:
        raise ValueError("Enter your Belde System access code (at least 6 characters).")
    payload = json.dumps({
        "email": username + "@room-test.example",
        "password": access_code,
        "returnSecureToken": True,
    }).encode("utf-8")
    req = urllib.request.Request(
        FIREBASE_AUTH_URL + "?key=" + urllib.parse.quote(FIREBASE_API_KEY),
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        try:
            detail = json.loads(exc.read().decode("utf-8")).get("error", {}).get("message", "")
        except Exception:
            detail = ""
        messages = {
            "INVALID_LOGIN_CREDENTIALS": "Incorrect system username or access code.",
            "EMAIL_NOT_FOUND": "Incorrect system username or access code.",
            "INVALID_PASSWORD": "Incorrect system username or access code.",
            "USER_DISABLED": "This Contact Center account is disabled.",
            "TOO_MANY_ATTEMPTS_TRY_LATER": "Too many sign-in attempts. Try again later.",
            "OPERATION_NOT_ALLOWED": "Email/password sign-in is not enabled in Firebase.",
        }
        raise RuntimeError(messages.get(detail, "Firebase sign-in failed: " + (detail or str(exc)))) from exc
    except Exception as exc:
        raise RuntimeError("Could not connect to Contact Center authentication: " + str(exc)) from exc
    return {
        "uid": data["localId"],
        "id_token": data["idToken"],
        "refresh_token": data["refreshToken"],
        "expires_in": int(data.get("expiresIn", 3600)),
        "username": username,
    }


class UsageTracker:
    """Records active bot runtime and refreshes Firebase auth for long-running sessions."""
    def __init__(self, account):
        self.uid = account["uid"]
        self.id_token = account["id_token"]
        self.refresh_token = account.get("refresh_token", "")
        self.token_expires_at = time.monotonic() + int(account.get("expires_in", 3600))
        self.username = account["username"]
        self.session_id = uuid.uuid4().hex
        self.started = time.monotonic()
        self.lock = threading.RLock()
        self.closed = False
        self._update_url()

    def _update_url(self):
        query = urllib.parse.urlencode({"auth": self.id_token})
        self.url = (f"{FIREBASE_DATABASE_URL}/botUsage/{self.uid}/sessions/"
                    f"{self.session_id}.json?{query}")

    @staticmethod
    def _http_detail(exc):
        try:
            raw = exc.read().decode("utf-8", "replace")
            try:
                return json.loads(raw).get("error", raw)
            except Exception:
                return raw
        except Exception:
            return str(exc)

    def _refresh_auth(self, force=False):
        # Firebase ID tokens expire after about an hour. Refresh five minutes early.
        if not self.refresh_token:
            if force:
                raise RuntimeError("Firebase did not return a refresh token; sign in again.")
            return
        if not force and time.monotonic() < self.token_expires_at - 300:
            return
        payload = urllib.parse.urlencode({
            "grant_type": "refresh_token",
            "refresh_token": self.refresh_token,
        }).encode("utf-8")
        req = urllib.request.Request(
            FIREBASE_TOKEN_URL + "?key=" + urllib.parse.quote(FIREBASE_API_KEY),
            data=payload,
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as response:
                data = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            raise RuntimeError("Firebase sign-in refresh failed: " + str(self._http_detail(exc))) from exc
        except Exception as exc:
            raise RuntimeError("Could not refresh Firebase sign-in: " + str(exc)) from exc
        self.id_token = data["id_token"]
        self.refresh_token = data.get("refresh_token", self.refresh_token)
        self.token_expires_at = time.monotonic() + int(data.get("expires_in", 3600))
        self._update_url()

    def _send_once(self, method, payload):
        body = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            self.url, data=body,
            headers={"Content-Type": "application/json"},
            method=method,
        )
        with urllib.request.urlopen(req, timeout=12) as response:
            raw = response.read().decode("utf-8")
            return json.loads(raw) if raw else None

    def _send(self, method, payload):
        self._refresh_auth()
        try:
            return self._send_once(method, payload)
        except urllib.error.HTTPError as exc:
            detail = self._http_detail(exc)
            if exc.code in (401, 403) and self.refresh_token:
                self._refresh_auth(force=True)
                try:
                    return self._send_once(method, payload)
                except urllib.error.HTTPError as retry_exc:
                    raise RuntimeError(
                        f"Firebase usage write failed (HTTP {retry_exc.code}): {self._http_detail(retry_exc)}"
                    ) from retry_exc
            raise RuntimeError(f"Firebase usage write failed (HTTP {exc.code}): {detail}") from exc
        except urllib.error.URLError as exc:
            raise RuntimeError("Could not reach Firebase while recording usage: " + str(exc.reason)) from exc

    def start(self):
        self._send("PUT", {
            "username": self.username,
            "startedAt": {".sv": "timestamp"},
            "lastSeenAt": {".sv": "timestamp"},
            "seconds": 0,
            "active": True,
        })

    def heartbeat(self):
        with self.lock:
            if self.closed:
                return
            elapsed = max(0, int(time.monotonic() - self.started))
            self._send("PATCH", {
                "seconds": elapsed,
                "lastSeenAt": {".sv": "timestamp"},
                "active": True,
            })

    def stop(self):
        with self.lock:
            if self.closed:
                return
            elapsed = max(0, int(time.monotonic() - self.started))
            self._send("PATCH", {
                "seconds": elapsed,
                "lastSeenAt": {".sv": "timestamp"},
                "endedAt": {".sv": "timestamp"},
                "active": False,
            })
            self.closed = True


# ---------------------------------------------------------------- windows ----
def _windows():
    opts = Quartz.kCGWindowListOptionOnScreenOnly | Quartz.kCGWindowListExcludeDesktopElements
    out = []
    for w in Quartz.CGWindowListCopyWindowInfo(opts, Quartz.kCGNullWindowID) or []:
        b = w["kCGWindowBounds"]
        if int(w.get("kCGWindowLayer", 0)) != 0 or int(w["kCGWindowOwnerPID"]) == os.getpid():
            continue
        if b["Width"] < 200 or b["Height"] < 150:
            continue
        out.append(dict(id=int(w["kCGWindowNumber"]), pid=int(w["kCGWindowOwnerPID"]),
                        owner=str(w.get("kCGWindowOwnerName", "")),
                        x=float(b["X"]), y=float(b["Y"]), w=float(b["Width"]), h=float(b["Height"])))
    return out


def window_at_cursor():
    loc = Quartz.CGEventGetLocation(Quartz.CGEventCreate(None))
    for w in _windows():  # front-to-back order
        if w["x"] <= loc.x <= w["x"] + w["w"] and w["y"] <= loc.y <= w["y"] + w["h"]:
            return w


def find_roblox():
    c = [w for w in _windows() if "roblox" in w["owner"].lower()]
    return max(c, key=lambda w: w["w"] * w["h"]) if c else None


def fresh(win):
    return next((w for w in _windows() if w["id"] == win["id"]), None)


def grab(win):
    if os.path.exists(CAP):
        os.remove(CAP)
    subprocess.run(["screencapture", "-x", "-o", "-l", str(win["id"]), CAP], capture_output=True)
    try:
        return Image.open(CAP).convert("RGB")
    except Exception:
        return None


# -------------------------------------------------------------------- OCR ----
def norm(s):
    return re.sub(r"[^a-z0-9 ]", "", s.lower()).strip()


def ocr(W, H):
    handler = Vision.VNImageRequestHandler.alloc().initWithURL_options_(
        Foundation.NSURL.fileURLWithPath_(CAP), {})
    req = Vision.VNRecognizeTextRequest.alloc().init()
    req.setRecognitionLevel_(Vision.VNRequestTextRecognitionLevelAccurate)
    req.setUsesLanguageCorrection_(False)
    req.setMinimumTextHeight_(0.008)  # default ignores text under ~3% of window height
    handler.performRequests_error_([req], None)
    hits = []
    for o in req.results() or []:
        c = o.topCandidates_(1)
        if not c:
            continue
        bb = o.boundingBox()  # normalised, origin bottom-left
        w, h = bb.size.width * W, bb.size.height * H
        cx = bb.origin.x * W + w / 2
        cy = (1 - bb.origin.y - bb.size.height) * H + h / 2
        txt = str(c[0].string())
        hits.append(Hit(txt, norm(txt), cx, cy, w, h, cx / W, cy / H))
    return hits


def has(t, word):
    return word in t or any(difflib.SequenceMatcher(None, word, tok).ratio() >= 0.8 for tok in t.split())


def find(hits, *words, exact=False):
    for h in hits:
        if (h.t == words[0]) if exact else all(has(h.t, w) for w in words):
            return h


def is_sign(t):
    return (any(has(t, w) for w in ("forecast", "ruined", "destination", "windy", "stormy"))
            or ("summer" in t and ("event" in t or "hunt" in t)))


def sign_fx(hits):
    """Where (0..1 across the window) the Forecast / Summer Event boards are, from their text.
    Ignore the top event-announcement banner: it also contains the words Summer and Event."""
    xs = [h.fx for h in hits if 0.16 < h.fy < 0.86 and is_sign(h.t)]
    return sum(xs) / len(xs) if xs else None


def back_to_lobby_visible(hits):
    """The glowing Back to Lobby portal sits at spawn and is not the Summer Event board."""
    joined = " ".join(h.t for h in hits)
    return "back to lobby" in joined or ("back to" in joined and "lobby" in joined)


def find_frame(img):
    """Fallback when no board text is readable: find the glowing cream-yellow board frames."""
    r, g, b = img.split()
    hi = lambda band: band.point(lambda v: 255 if v > 195 else 0)
    m = ImageChops.multiply(hi(r), hi(g))
    m = ImageChops.multiply(m, b.point(lambda v: 255 if 140 < v < 210 else 0))
    m = ImageChops.multiply(m, ImageChops.subtract(r, b).point(lambda v: 255 if 30 < v < 90 else 0))
    w = 320  # colour test at full size, then shrink the mask so thin frame lines survive
    m = m.resize((w, max(1, int(w * img.height / img.width))), Image.BOX)
    W, H = m.size
    px = m.load()
    on = {(x, y) for y in range(H) for x in range(W) if px[x, y] > 30}
    centres, seen = [], set()
    for start in on:
        if start in seen:
            continue
        stack, pts = [start], []
        seen.add(start)
        while stack:
            cx, cy = stack.pop()
            pts.append((cx, cy))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    n = (cx + dx, cy + dy)
                    if n in on and n not in seen:
                        seen.add(n)
                        stack.append(n)
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        bw, bh = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
        # a board frame is big, hollow and roughly square-ish
        if bw >= W * 0.04 and bh >= H * 0.10 and len(pts) / (bw * bh) < 0.35 and 0.5 < bw / bh < 2.5:
            centres.append((min(xs) + max(xs)) / 2 / W)
    return sum(centres) / len(centres) if centres else None


def find_glyph(img, y0, y1, step=3):
    """Centre (px) of the grey '?' placeholder inside the band y0..y1."""
    y0, y1 = max(0, int(y0)), min(img.height, int(y1))
    if y1 - y0 < step * 3:
        return None
    crop = img.crop((0, y0, img.width, y1))
    sm = crop.resize((crop.width // step, max(1, crop.height // step)), Image.BILINEAR)
    px, xs, ys = sm.load(), [], []
    for y in range(sm.height):
        for x in range(sm.width):
            r, g, b = px[x, y]
            if 120 <= r <= 235 and abs(r - g) < 10 and abs(g - b) < 10:
                xs.append(x)
                ys.append(y)
    if len(xs) < 5:
        return None
    return (min(xs) + max(xs)) / 2 * step, y0 + (min(ys) + max(ys)) / 2 * step


# ------------------------------------------------------- placement helpers ----
def in_placing(hits):
    """The 'Place / Rotate / Cancel' key hints only show while a unit is really being placed.
    This is the ONLY proof we treat as 'the unit is selected'."""
    return bool(find(hits, "rotate") or find(hits, "cancel"))


def limit_msg(hits):
    """Red banner: 'Cannot place more than 2 of this unit!'"""
    return bool(find(hits, "cannot", "place") or find(hits, "cannot", "unit"))


def is_upg(t):
    return "upg" in t or has(t, "upgrade") or bool(re.match(r"u[pq][gq9]\s*\d", t))


def captcha_code(hits):
    """The big digit string in the Captcha popup. It is 7 digits (the old 6-digit rule missed it)."""
    best = None
    for h in hits:
        if not (0.2 < h.fx < 0.8 and h.fy < 0.78):   # popup is centred; the yen counter sits lower
            continue
        s = h.t.replace(" ", "")
        d = s.replace("o", "0").replace("l", "1").replace("i", "1")
        if re.fullmatch(r"\d{5,9}", d) and sum(c.isdigit() for c in s) >= len(s) - 1:
            if best is None or h.h > best.h:
                best = h._replace(t=d)
    return best


def find_vote_label(hits):
    """The 'Vote start: 0/6' label above the Yes / No buttons."""
    return next((h for h in hits if h.fy < 0.5 and has(h.t, "vote") and has(h.t, "start")), None)


def find_yes(img, hits):
    """The green 'Yes' button of the vote panel (as a Hit), or None. Reads the text first; if the text
    isn't read, takes the green blob right under the 'Vote start' label (No is red, so no mix-up)."""
    for h in hits:
        if h.fy < 0.5 and 0.25 < h.fx < 0.75 and len(h.t) <= 4 \
                and difflib.SequenceMatcher(None, "yes", h.t).ratio() >= 0.66:
            return h
    lab = find_vote_label(hits)
    if not lab:
        return None
    W, H = img.size
    x0, x1 = int(max(0, lab.cx - 0.12 * W)), int(min(W, lab.cx + 0.12 * W))
    y0, y1 = int(lab.cy), int(min(H, lab.cy + 0.16 * H))
    if x1 - x0 < 8 or y1 - y0 < 8:
        return None
    crop = img.crop((x0, y0, x1, y1))
    px = crop.load()
    pts = [(x, y) for y in range(crop.height) for x in range(crop.width)
           if px[x, y][1] > 140 and px[x, y][1] > px[x, y][0] + 30 and px[x, y][1] > px[x, y][2] + 60]
    if len(pts) < 40:
        return None
    cx = x0 + sum(p[0] for p in pts) / len(pts)
    cy = y0 + sum(p[1] for p in pts) / len(pts)
    return lab._replace(text="Yes", t="yes", cx=cx, cy=cy, fx=cx / W, fy=cy / H)


def find_f(img, hits):
    """(x, y, how) in capture pixels of the yellow 'F' arrow on the right edge."""
    W, H = img.size
    for h in hits:
        if h.t == "f" and h.fx > 0.9 and 0.35 < h.fy < 0.7:
            return h.cx, h.cy, "F text"
    x0, y0, y1 = int(0.945 * W), int(0.40 * H), int(0.68 * H)
    crop = img.crop((x0, y0, W, y1))
    px = crop.load()
    pts = [(x, y) for y in range(crop.height) for x in range(crop.width)
           if px[x, y][0] > 200 and px[x, y][1] > 150 and px[x, y][2] < 90]
    if len(pts) >= 30:
        return x0 + sum(p[0] for p in pts) / len(pts), y0 + sum(p[1] for p in pts) / len(pts), "yellow arrow"
    return F_SPOT[0] * W, F_SPOT[1] * H, "default spot"


def read_counter(hits):
    """The 'n/2' placed-count on the Elyssia card (None if not readable). Only used to COUNT
    placements - never as proof that the card is selected. The denominator must be the unit
    limit so stray 'n/m' texts (e.g. the 750/1600 level bar) are ignored."""
    for h in hits:
        m = re.fullmatch(r"(\d+)\s*/\s*(\d+)", h.text.strip())
        if m and h.fy > 0.82 and 0.3 < h.fx < 0.7 and int(m.group(2)) == UNIT_LIMIT:
            return int(m.group(1))
    return None


def read_money(hits):
    """The yen counter just above the unit bar (None if not readable)."""
    for h in hits:
        raw = h.text.strip()
        if "/" in raw or not (0.38 < h.fx < 0.64 and 0.79 < h.fy < 0.89):
            continue
        if re.fullmatch(r"[\dOo,\s]+[\u00a5YyVv]?", raw):
            digits = re.sub(r"\D", "", raw.replace("O", "0").replace("o", "0"))
            if digits:
                return int(digits)
    return None


def _frac(img, fx, fy, test, rx=0.05, ry=0.06):
    W, H = img.size
    cx, cy = fx * W, fy * H
    box = (int(max(0, cx - rx * W)), int(max(0, cy - ry * H)), int(min(W, cx + rx * W)), int(min(H, cy + ry * H)))
    if box[2] - box[0] < 4 or box[3] - box[1] < 4:
        return 0.0
    px = list(img.crop(box).resize((24, 24)).getdata())
    return sum(1 for p in px if test(*p[:3])) / len(px)


def red_frac(img, fx, fy):
    """Share of vivid-red pixels around (fx, fy) - the enemy lane / invalid-placement red."""
    return _frac(img, fx, fy, lambda r, g, b: r > 170 and g < 90 and b < 90)


def blue_frac(img, fx, fy):
    """Share of blue range-glow pixels around (fx, fy). Valid ground tints the placement dome blue;
    invalid ground turns it red (the dome is maroon, so red_frac alone doesn't catch it)."""
    return _frac(img, fx, fy, lambda r, g, b: b >= 110 and b - r >= 50 and b - g >= 20)


def is_green(img, h):
    """True if the button behind OCR hit h is the bright green 'can afford' colour."""
    x0, x1 = int(max(0, h.cx - h.w * 0.65)), int(min(img.width, h.cx + h.w * 0.65))
    y0, y1 = int(max(0, h.cy - h.h * 0.9)), int(min(img.height, h.cy + h.h * 0.9))
    if x1 - x0 < 4 or y1 - y0 < 4:
        return False
    px = list(img.crop((x0, y0, x1, y1)).resize((32, 16)).getdata())
    green = sum(1 for p in px if p[1] > 120 and p[1] > p[0] + 35 and p[1] > p[2] + 55)
    return green / len(px) >= 0.18


# -------------------------------------------------------------------- bot ----
class Bot(threading.Thread):
    def __init__(self, win, mode, log, publish, on_finish=None):
        super().__init__(daemon=True)
        self.win, self.cfg, self.log, self.publish = win, MODES[mode], log, publish
        self.on_finish = on_finish
        self.stop_flag = threading.Event()
        self.phase = "lobby"      # lobby -> ingame -> post -> lobby ...
        self.cool, self.size = {}, (1, 1)
        self.played_at = self.last_focus = self.code_try = 0
        self.need_play, self.teleported_at, self.blind_tries = True, 0.0, 0
        # turning: how fast the view swings per second of key hold (learned), damping, search memory
        self.turn_rate = 1.0
        self.reset_steering()
        self.reset_match()

    # helpers
    def sleep(self, s):
        self.stop_flag.wait(max(0, s))

    def ready(self, key, secs):
        if time.time() - self.cool.get(key, 0) < secs:
            return False
        self.cool[key] = time.time()
        return True

    def focus(self):
        subprocess.run(["osascript", "-e",
                        f'tell application "System Events" to set frontmost of '
                        f'(first process whose unix id is {self.win["pid"]}) to true'],
                       capture_output=True)
        self.last_focus = time.time()
        self.sleep(0.3)

    def look(self):
        w = fresh(self.win)
        if not w:
            self.log("Roblox window not visible (minimised?) - waiting")
            self.sleep(2)
            return None, []
        self.win = w
        img = grab(w)
        if img is None:
            return None, []
        self.size = img.size
        hits = ocr(*img.size)
        self.publish((img, hits))
        return img, hits

    def pt(self, h):
        W, H = self.size
        return self.win["x"] + h.cx * self.win["w"] / W, self.win["y"] + h.cy * self.win["h"] / H

    def click_xy(self, x, y):
        if time.time() - self.last_focus > 20:
            self.focus()
        pyautogui.moveTo(x, y, duration=0.15)
        pyautogui.moveRel(3, 2, duration=0.05)
        pyautogui.click()

    def click(self, h, why):
        self.log(f"click {why}")
        self.click_xy(*self.pt(h))

    def hold(self, key, secs):
        if time.time() - self.last_focus > 20:
            self.focus()
        pyautogui.keyDown(key)
        self.sleep(secs)
        pyautogui.keyUp(key)

    def random_click(self):
        w = self.win
        self.click_xy(w["x"] + w["w"] * random.uniform(0.2, 0.8),
                      w["y"] + w["h"] * random.uniform(0.25, 0.8))

    # steps
    def tap(self, key, secs):
        """Hold a key for about `secs` in total (pyautogui already adds ~0.05s of its own)."""
        self.hold(key, max(0.0, secs - 0.05))

    def reset_steering(self):
        """Forget where the board was (fresh lobby visit)."""
        self.turn_gain, self.search_step = 1.0, SEARCH_STEP
        self.last_turn = self.last_side = self.lost_dir = None
        self.miss, self.last_seen = 0, 0.0

    def approach(self, fx):
        off = fx - 0.5
        self.lost_dir = None
        self.search_step = SEARCH_STEP
        self.last_side = 1 if off > 0 else -1
        if self.last_turn:   # learn from the previous turn: how far did it really move the board?
            d, dur, fx0 = self.last_turn
            self.last_turn = None
            moved = (fx0 - fx) * d            # >0 = the board swung toward where we wanted it
            if moved > 0.01:
                self.turn_rate = min(3.0, max(0.25, 0.7 * self.turn_rate + 0.3 * moved / dur))
            if (fx0 - 0.5) * off < 0 and abs(off) > ALIGN_TOL:   # swung past the centre: halve the turns
                self.turn_gain = max(0.2, self.turn_gain * 0.5)
                self.log(f"overshot - using smaller turns (x{self.turn_gain:.2f})")
            else:
                self.turn_gain = min(1.0, self.turn_gain * 1.1)
        if abs(off) > ALIGN_TOL:  # small proportional turn, deliberately well short of the target
            d = 1 if off > 0 else -1
            dur = min(TURN_MAX, max(TURN_MIN, 0.6 * self.turn_gain * abs(off) / self.turn_rate))
            self.last_turn = (d, dur, fx)
            self.tap("right" if d > 0 else "left", dur)
            self.sleep(TURN_SETTLE)   # let the camera stop before the next screenshot
        else:                     # lined up: commit and walk straight, no more steering
            self.turn_gain = 1.0
            self.walk_straight()

    def search_turn(self):
        """Board not in view: turn in tiny steps - back the way we came (and smaller) if we just lost it."""
        if self.lost_dir is None:
            if self.last_turn:                          # we swung past it: go back, half as far per step
                self.lost_dir = -self.last_turn[0]
                self.search_step = max(SEARCH_MIN, self.last_turn[1] * 0.5)
                self.turn_gain = max(0.2, self.turn_gain * 0.5)
                self.log("lost the board after a turn - stepping back in smaller steps")
            elif self.last_side:
                self.lost_dir = self.last_side
                self.search_step = SEARCH_STEP
            else:
                self.lost_dir = 1 if self.cfg["turn_key"] == "right" else -1
                self.search_step = SEARCH_STEP
            self.last_turn = None
        self.tap("right" if self.lost_dir > 0 else "left", self.search_step)
        self.sleep(TURN_SETTLE)

    def popup_up(self, hits):
        """Arrived: the Find Match popup OR the Captcha popup is showing (either one means STOP walking)."""
        return bool(find(hits, "find", "match") or find(hits, "join", "matchmaking")
                    or find(hits, "play", "here") or find(hits, "captcha") or find(hits, "enter", "text")
                    or (captcha_code(hits) and find(hits, "submit")))

    def walk_straight(self, blind=False):
        """Hold W without letting go until the matchmaking popup appears. `blind` = the boards are still
        too small to read, so just head straight for them. Stops early to re-aim if the board drifts
        off-centre, and hops now and then so a player or small obstacle can't block the way."""
        key = self.cfg["walk_key"]
        if time.time() - self.last_focus > 20:
            self.focus()
        self.log("boards too far to read - walking straight toward them" if blind
                 else "lined up - walking straight until the matchmaking popup shows")
        limit = BLIND_MAX if blind else WALK_MAX
        t0 = last_jump = time.time()
        pyautogui.keyDown(key)
        try:
            while not self.stop_flag.is_set() and time.time() - t0 < limit:
                img, hits = self.look()
                if img is None:
                    continue
                if self.popup_up(hits):
                    self.log(f"arrived after {time.time() - t0:.1f}s")
                    return True
                fx = sign_fx(hits)
                if fx is not None:
                    self.last_seen = time.time()
                    if blind:                       # readable now: hand over to the normal line-up + walk
                        self.log("boards readable now - lining up")
                        return False
                    if abs(fx - 0.5) > WALK_DRIFT:  # drifted off course while walking
                        self.log("board drifting off-centre - re-aiming")
                        return False
                if WALK_JUMP and time.time() - last_jump > WALK_JUMP:
                    last_jump = time.time()
                    pyautogui.press("space")
        finally:
            pyautogui.keyUp(key)
        if not self.stop_flag.is_set():
            self.log("popup never showed - re-aligning")
        return False

    def enter_code(self, code_hit, hits, img):
        if not self.ready("code", 8):
            return
        code = code_hit.t.replace(" ", "")
        sub = find(hits, "submit")
        # candidate spots for the "?" input box, best first; a retry uses the next one
        spots = []
        q = next((h for h in hits if h.text.strip() == "?"), None)
        if q:
            spots.append((q.cx, q.cy, "? text"))
        y0 = code_hit.cy + code_hit.h * 0.8
        y1 = sub.cy - sub.h * 0.8 if sub else code_hit.cy + code_hit.h * 4
        g = find_glyph(img, y0, y1)
        if g:
            spots.append((g[0], g[1], "? glyph"))
        if sub:
            spots.append((code_hit.cx, (code_hit.cy + code_hit.h / 2 + sub.cy - sub.h / 2) / 2, "between code and Submit"))
        spots.append((code_hit.cx, code_hit.cy + code_hit.h * 1.7, "below code"))
        x, y, how = spots[self.code_try % len(spots)]
        self.code_try += 1
        self.log(f"clicking input box ({how}), typing {code}")
        self.click_xy(*self.pt(code_hit._replace(cx=x, cy=y)))
        self.sleep(0.4)
        for _ in range(8):  # clear anything already in the box
            pyautogui.press("backspace")
        pyautogui.write(code, interval=0.12)
        self.sleep(0.5)
        _, hits = self.look()
        typed = sum(1 for h in hits if h.t.replace(" ", "") == code)
        self.log("code appears in the box" if typed >= 2 else "can't confirm the code went in - submitting anyway")
        sub = find(hits, "submit")
        if sub:
            self.click(sub, "Submit")
        else:
            pyautogui.press("return")
        self.phase = "ingame"
        self.reset_match()
        self.sleep(3)

    # ------------------------------------------------------- in-game logic ----
    def reset_match(self):
        self.stage = "place"            # place -> upgrade
        self.started, self.start_clicks = False, 0   # Start must be pressed before anything else
        self.ingame_t0 = time.time()
        self.afford_t0 = None           # when we last became able to afford the unit
        self.tried, self.placed_spots = set(), []
        self.cam_epoch = self.sweep_n = self.card_fail = self.poor_try = self.sel_try = 0
        self.f_done, self.blue_miss = False, 0     # F clicked yet / passes with no blue spot in view
        self.last_upg, self.upg_clicks = 0.0, 0

    def px(self, cx, cy):
        """capture-pixel coords -> screen coords"""
        W, H = self.size
        return self.win["x"] + cx * self.win["w"] / W, self.win["y"] + cy * self.win["h"] / H

    def fxy(self, fx, fy):
        """window fractions -> screen coords"""
        return self.win["x"] + fx * self.win["w"], self.win["y"] + fy * self.win["h"]

    def card_seen(self, hits):
        """True if the Elyssia card (name or 2000 price) is readable in the unit bar."""
        for name in (UNIT_NAME, UNIT_ALT):
            if any(h.fy > 0.8 and has(h.t, name) for h in hits):
                return True
        return any(h.fy > 0.9 and re.sub(r"\D", "", h.text) == str(UNIT_COST) for h in hits)

    def card_points(self, hits):
        """Capture-pixel spots on the Elyssia card to try pressing, best first."""
        W, H = self.size
        pts = []
        for name in (UNIT_NAME, UNIT_ALT):
            h = next((h for h in hits if h.fy > 0.8 and has(h.t, name)), None)
            if h:
                pts += [(h.cx, h.cy - 0.03 * H, "card art"), (h.cx, h.cy, "name")]
                break
        for h in hits:   # the '2000 \u00a5' price on the card
            if h.fy > 0.9 and re.sub(r"\D", "", h.text) == str(UNIT_COST):
                pts.append((h.cx, h.cy - 0.025 * H, "price"))
                break
        if find(hits, "vote", "start") or find(hits, "starts", "in") or find(hits, "wave") or pts:
            pts.append((UNIT_SLOT_FX * W, (CARD_FY - 0.03) * H, "3rd slot"))
        return pts

    def select_card(self, hits, attempt):
        """Press the Elyssia card, move onto the map, and look for the Place/Rotate/Cancel hints.
        `attempt` picks which spot on the card to press (it cycles through them on retries).
        Returns (img, hits, selected)."""
        pts = self.card_points(hits)
        if not pts:
            return None, hits, False
        cx, cy, why = pts[attempt % len(pts)]
        self.log(f"pressing the Elyssia card ({why})")
        self.click_xy(*self.px(cx, cy))
        self.sleep(0.4)
        if SLOT_HOTKEY and attempt >= 3 and attempt % 2 == 1:
            self.log(f"also pressing hotkey {SLOT_HOTKEY}")
            pyautogui.press(SLOT_HOTKEY)
            self.sleep(0.2)
        pyautogui.moveTo(*self.fxy(0.45, 0.58), duration=0.15)   # the Place/Rotate/Cancel hints
        pyautogui.moveRel(2, 1, duration=0.04)                   # follow the cursor over the map
        self.sleep(0.45)
        img, hits = self.look()
        return img, hits, img is not None and in_placing(hits)

    def sweep(self):
        """No spot worked here: strafe a bit left/right so new ground comes into view."""
        key = SEARCH_KEYS[self.sweep_n % 2]
        secs = random.uniform(0.3, 0.9)
        self.sweep_n += 1
        self.cam_epoch += 1
        self.log(f"no valid spot in view - moving {'left' if key == SEARCH_KEYS[0] else 'right'} {secs:.1f}s")
        self.hold(key, secs)
        self.tried.clear()
        self.sleep(0.4)

    def place_step(self, img, hits):
        """Start is already pressed. Wait for 2000 yen (attempting the Elyssia card meanwhile), then
        select the card - verified - and place her on valid ground. Returns 'done' (got the
        'Cannot place more' banner / gave up), 'again' (keep going next tick) or 'wait'."""
        if limit_msg(hits):
            self.log("'Cannot place more than 2 of this unit' - placement finished")
            return "done"
        if len(self.placed_spots) >= UNITS_BEFORE_UPGRADE:
            self.log(f"{len(self.placed_spots)} unit(s) placed - moving on to upgrades")
            return "done"
        if not self.card_points(hits):
            return "wait"                       # unit bar not readable yet
        money = read_money(hits)
        placing = in_placing(hits)              # hints visible = a unit really is selected

        # ---- not enough yen yet: keep attempting the card, never touch the map ----
        if money is not None and money < UNIT_COST:
            self.afford_t0 = None
            if len(self.placed_spots) >= UNIT_LIMIT:   # 2 down and a 3rd isn't affordable anyway
                self.log(f"{UNIT_LIMIT} units placed - placement finished")
                return "done"
            if self.ready("money", 8):
                self.log(f"waiting for {UNIT_COST} yen ({money} so far)")
            if PRESS_WHILE_POOR and not placing and self.ready("poorpress", CARD_RETRY):
                self.log("attempting to press the Elyssia card")
                self.select_card(hits, self.poor_try)
                self.poor_try += 1
            return "wait"

        # ---- we can afford her (or the yen counter can't be read) ----
        if self.afford_t0 is None:
            self.afford_t0 = time.time()
            self.log(f"{money} yen - placing Elyssia now" if money is not None else
                     "can't read the yen counter - attempting to place Elyssia anyway")
        if time.time() - self.afford_t0 > PLACE_TIMEOUT:
            self.log(f"placement still not finished after {PLACE_TIMEOUT}s - moving on")
            return "done"
        if not placing:   # ALWAYS select the card first - never hover/click the map without it
            img, hits, ok = self.select_card(hits, self.card_fail)
            if img is None:
                return "again"
            if limit_msg(hits):
                self.log("'Cannot place more than 2 of this unit' - placement finished")
                return "done"
            if not ok and self.card_fail >= CARD_TRUST:
                self.log("can't see the Place/Cancel hints after several presses - assuming she is selected")
                ok = True
            if not ok:
                self.card_fail += 1
                self.log("Elyssia doesn't look selected yet - pressing the card again")
                self.sleep(0.4)
                return "again"
            self.card_fail = 0
        before, money_before = read_counter(hits), read_money(hits)
        cx, cy = 0.45, 0.6
        # click only where the placement dome is BLUE; if two whole passes find no blue at all
        # (colour thresholds off for this map), fall back to "anything that isn't red"
        need_blue = 0.0 if self.blue_miss >= 2 else BLUE_MIN
        spots = sorted((p for p in SPOTS if p not in self.tried),
                       key=lambda p: (p[0] - cx) ** 2 + (p[1] - cy) ** 2 + random.uniform(0, 0.03))
        tries = scanned = 0
        for gx, gy in spots:
            if self.stop_flag.is_set():
                return "again"
            if scanned >= SCAN_BATCH:   # let the main loop look for Victory/Defeat; `tried` remembers progress
                return "again"
            fx, fy = gx + random.uniform(-0.015, 0.015), gy + random.uniform(-0.015, 0.015)
            x, y = self.fxy(fx, fy)
            pyautogui.moveTo(x, y, duration=0.12)
            pyautogui.moveRel(2, 1, duration=0.04)   # a real move event so the ghost follows
            self.sleep(0.25)
            snap = grab(self.win)
            self.tried.add((gx, gy))
            if snap is None:
                continue
            scanned += 1
            red, blue = red_frac(snap, fx, fy), blue_frac(snap, fx, fy)
            if red > RED_SKIP:
                self.log(f"spot ({fx:.2f},{fy:.2f}) is red (red {red:.2f}) - next")
                continue
            if blue < need_blue:
                self.log(f"spot ({fx:.2f},{fy:.2f}) isn't blue (blue {blue:.2f}) - next")
                continue
            tries += 1
            self.log(f"blue spot ({fx:.2f},{fy:.2f}) (blue {blue:.2f}, red {red:.2f}) - clicking")
            pyautogui.click()
            self.sleep(0.45)
            img, hits = self.look()
            if img is None:
                continue
            if limit_msg(hits):
                self.log("'Cannot place more than 2 of this unit' - placement finished")
                return "done"
            placing, after, money_after = in_placing(hits), read_counter(hits), read_money(hits)
            spent = None
            if money_before is not None and money_after is not None:
                spent = money_after <= money_before - UNIT_COST * 0.5
            counted = before is not None and after is not None and after > before
            if spent or counted or (spent is None and not placing):
                self.placed_spots.append((fx, fy, self.cam_epoch))
                self.blue_miss = 0
                self.log(f"placed Elyssia #{len(self.placed_spots)}")
                if placing:           # ghost still on the cursor - drop it so F isn't read as a placement
                    pyautogui.press("q")
                    self.sleep(0.2)
                # Do not open the Unit Overview or select a unit: the upgrade phase is replaced.
                return "again"
            self.log("that spot didn't work" + ("" if placing else " (unit got deselected)"))
            if not placing:       # placement mode dropped - press the card again next tick
                return "again"
        if tries == 0:
            self.blue_miss += 1
            self.log(f"no blue spot in view (pass {self.blue_miss})"
                     + (" - accepting any non-red spot from now on" if self.blue_miss >= 2 else ""))
        if not [p for p in SPOTS if p not in self.tried]:
            self.sweep()
        return "again"

    def press_f(self, img, hits):
        """The old upgrade-panel shortcut is intentionally disabled."""
        self.f_done = True
        self.log("skipping the upgrade panel; starting the key-2 + random-click sequence")

    def select_unit(self, hits):
        """Click a placed unit so its Upgrade panel opens."""
        cands = [(fx, fy - dy) for fx, fy, ep in self.placed_spots if ep == self.cam_epoch
                 for dy in (0.03, 0.07, 0.0)]
        for h in hits:   # small 'n/5' bars that sit under placed units
            if re.fullmatch(r"\d+\s*/\s*\d+", h.text.strip()) and 0.3 < h.fy < 0.8 and 0.1 < h.fx < 0.78:
                cands.append((h.fx, h.fy - 0.06))
        if not cands:
            return
        fx, fy = cands[self.sel_try % len(cands)]
        self.sel_try += 1
        self.log(f"clicking a unit to open its panel ({fx:.2f},{fy:.2f})")
        self.click_xy(*self.fxy(fx, fy))

    def repeat_action_step(self, img, hits):
        """Replacement for upgrades: spam 2, then random gameplay clicks, and repeat."""
        if self.stop_flag.is_set():
            return
        if time.time() - self.last_focus > 20:
            self.focus()
        for _ in range(ACTION_2_PRESSES):
            if self.stop_flag.is_set():
                return
            pyautogui.press("2")
            self.sleep(ACTION_DELAY)
        for _ in range(ACTION_RANDOM_CLICKS):
            if self.stop_flag.is_set():
                return
            self.random_click()
            self.sleep(ACTION_DELAY)
        self.upg_clicks += 1
        if self.upg_clicks == 1 or self.upg_clicks % 10 == 0:
            self.log(
                f"replacement cycle #{self.upg_clicks}: "
                f"{ACTION_2_PRESSES}x key 2, then {ACTION_RANDOM_CLICKS} random click(s)"
            )

    def try_vote(self, img, hits):
        """Step 1 once loaded in: press YES on the 'Vote start' panel. True once the panel is gone."""
        yes = find_yes(img, hits)
        if yes:
            if self.start_clicks < 3 and self.ready("yes", 4):
                self.click(yes, "Yes (vote start)")
                self.start_clicks += 1
            return False
        if self.start_clicks:             # we pressed Yes and the panel is gone
            self.log("voted Yes - match is starting")
            return True
        waited = time.time() - self.ingame_t0
        if (waited > START_WAIT and self.card_seen(hits)) or waited > START_WAIT * 3:
            self.log("no vote panel seen - carrying on without it")
            return True
        if self.ready("loadlog", 10):
            self.log("waiting for the 'Vote start' panel (looking for Yes)")
        return False

    def ingame(self, img, hits, f):
        # 1) loaded in -> vote Yes before anything else
        if not self.started:
            self.started = self.try_vote(img, hits)
            return
        if find_vote_label(hits):         # safety net: vote panel somehow still up
            y = find_yes(img, hits)
            if y and self.ready("yes", 10):
                self.click(y, "Yes (vote panel still up)")
        # 2) press Elyssia (Abyssal); once 2000 yen is in hand click blue spots until she is placed
        if self.stage == "place":
            res = self.place_step(img, hits)
            if res != "done":
                return
            self.stage = "upgrade"
            if not self.f_done:           # F is normally clicked right after the first placement
                self.press_f(img, hits)
                return
        # 3) press Upg once per second until Victory/Defeat
        self.repeat_action_step(img, hits)

    def tick(self):
        t0 = time.time()
        img, hits = self.look()
        if img is None:
            return
        f = lambda *w, **k: find(hits, *w, **k)

        # 1) result screen
        if f("victory") or f("defeat"):
            if self.phase != "post":
                self.log("VICTORY" if f("victory") else "DEFEAT")
                self.log("clicking randomly until Return to Lobby shows")
            self.phase = "post"
            b = f("next", exact=True)
            if b and self.ready("next", 2):
                self.click(b, "Next")
            return
        # 2) return to lobby
        b = f("return", "lobby")
        if b:
            if self.ready("lobby", 4):
                self.click(b, "Return to Lobby")
                self.phase, self.played_at, self.code_try = "lobby", 0, 0
                self.need_play, self.teleported_at, self.blind_tries = True, 0.0, 0
                self.reset_match()
                self.reset_steering()
            return
        # 3) after Next: one random click per second
        if self.phase == "post":
            self.random_click()
            self.sleep(1 - (time.time() - t0))
            return
        # 4) matchmaking code
        code = captcha_code(hits)
        if code and (f("submit") or f("captcha") or f("enter", "text")):
            self.enter_code(code, hits, img)
            return
        # 5) Find Match popup
        b = f("find", "match")
        if b:
            if self.ready("find", 3):
                self.click(b, "Find Match")
            return
        # 6) in game: Yes, place Elyssia, then repeat key 2 + random clicks (no upgrades).
        if self.phase == "lobby" and find_vote_label(hits):   # e.g. the bot was started mid-queue
            self.log("'Vote start' panel detected - switching to in-game mode")
            self.phase = "ingame"
            self.reset_match()
        if self.phase == "ingame":
            self.ingame(img, hits, f)
            return
        # 7) lobby: Play -> "Pick Teleport" -> Summer Event -> walk to the boards
        tp = f("pick", "teleport")
        if tp:                                  # the 4-tile menu: Heaven's Stadium / Summer Event / Misty Village / Regular Stages
            if self.ready("tp", 3):
                tile = next((h for h in hits if h.cy > tp.cy and has(h.t, "summer") and has(h.t, "event")), None)
                if tile:
                    self.click(tile, "Summer Event (Pick Teleport)")
                else:                           # text not read: it is the top-right tile, just right of / below the title
                    Wc, Hc = self.size
                    self.log("click Summer Event (Pick Teleport, by position)")
                    self.click_xy(*self.pt(tp._replace(cx=tp.cx + 0.114 * Wc, cy=tp.cy + 0.145 * Hc)))
                self.need_play, self.teleported_at, self.blind_tries = False, time.time(), 0
                self.reset_steering()
                self.sleep(3)                   # teleport / load
            return
        b = f("play", exact=True)
        if b and b.fx < 0.45 and self.need_play and time.time() - self.played_at > PLAY_RETRY:
            self.click(b, "Play")
            self.played_at = time.time()
            self.reset_steering()
            self.sleep(1.5)                     # the Pick Teleport menu opens next
            return
        if not self.need_play and self.teleported_at and time.time() - self.teleported_at > 150:
            self.log("still in the lobby 150s after teleporting - pressing Play again")
            self.need_play = True
        # The central golden Back to Lobby pad can look like a glowing board frame.
        # Never steer toward it; ignore the frame-colour fallback while its label is visible.
        back_portal = back_to_lobby_visible(hits)
        fx = sign_fx(hits)
        how = "text"
        if fx is None and not back_portal:
            fx, how = find_frame(img), "frame colour"
        if back_portal and fx is None and self.ready("ignore_lobby_pad", 8):
            self.log("Back to Lobby pad detected at spawn - ignoring it and searching for the Summer Event boards")
        if fx is not None:
            self.miss, self.last_seen = 0, time.time()
            if self.ready("signlog", 6):
                self.log(f"Forecast/Summer board spotted ({how}) - heading to it")
            self.approach(fx)
        else:
            self.miss += 1
            if time.time() - self.last_seen < 5 and self.miss < LOST_LOOKS:
                return              # only just lost it - look again before moving (OCR can flicker)
            # Never blind-walk from spawn: the camera may face the Back to Lobby portal.
            # Rotate in place until the actual Forecast / Summer Event board is identified.
            self.search_turn()      # tiny steps until the board is in view

    def run(self):
        try:
            self.focus()
            self.log("Running. Mouse into a screen corner = emergency stop.")
            while not self.stop_flag.is_set():
                self.tick()
                self.sleep(0.3)
        except pyautogui.FailSafeException:
            self.log("Failsafe triggered")
        except Exception as e:
            self.log(f"Error: {e}")
        finally:
            for k in ("w", "a", "d", "left", "right"):
                pyautogui.keyUp(k)
            self.log("Stopped")
            if self.on_finish:
                self.on_finish()


# -------------------------------------------------------------------- GUI ----
class App:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title("Roblox Summer Auto-Loop")
        self.win, self.bot, self.frame, self.photo = None, None, None, None
        self.q = queue.Queue()
        self.tracker = None
        self.last_usage_heartbeat = 0.0
        self.usage_heartbeat_inflight = False
        self.username_var = tk.StringVar()
        self.access_code_var = tk.StringVar()

        top = ttk.Frame(self.root, padding=8)
        top.pack(fill="x")
        self.target = tk.Label(top, text="⌖\nDRAG\nME", width=9, relief="raised", bg="#2b6cb0",
                               fg="white", cursor="crosshair", font=("Helvetica", 12, "bold"))
        self.target.grid(row=0, column=0, rowspan=3, padx=(0, 12))
        self.target.bind("<ButtonPress-1>", lambda e: self.target.config(bg="#c53030", text="⌖\nDROP\nON ROBLOX"))
        self.target.bind("<ButtonRelease-1>", self.on_drop)

        self.win_lbl = ttk.Label(top, text="No window selected - drag the blue box onto Roblox")
        self.win_lbl.grid(row=0, column=1, columnspan=3, sticky="w")
        self.mode = tk.StringVar(value="Summer")
        ttk.Label(top, text="Mode:").grid(row=1, column=1, sticky="w")
        ttk.Combobox(top, textvariable=self.mode, values=list(MODES), state="readonly", width=10
                     ).grid(row=1, column=2, sticky="w")
        ttk.Button(top, text="Auto-detect", command=self.autodetect).grid(row=1, column=3, padx=6)
        ttk.Button(top, text="▶ Start", command=self.start).grid(row=2, column=1, sticky="we", pady=4)
        ttk.Button(top, text="■ Stop", command=self.stop).grid(row=2, column=2, sticky="we", pady=4, padx=4)

        account = ttk.LabelFrame(self.root, text="Belde System · access code required for usage tracking", padding=8)
        account.pack(fill="x", padx=8, pady=(0, 8))
        ttk.Label(account, text="Username").grid(row=0, column=0, sticky="w")
        self.username_entry = ttk.Entry(account, textvariable=self.username_var, width=22)
        self.username_entry.grid(row=0, column=1, sticky="we", padx=(6, 14))
        ttk.Label(account, text="Access code").grid(row=0, column=2, sticky="w")
        self.access_code_entry = ttk.Entry(account, textvariable=self.access_code_var, width=22)
        self.access_code_entry.grid(row=0, column=3, sticky="we", padx=6)
        ttk.Label(account, text="Use the same system username and access code as the Report Center. Belde can view codes in System Admin.",
                  foreground="#666").grid(row=1, column=0, columnspan=4, sticky="w", pady=(6, 0))
        account.columnconfigure(1, weight=1)
        account.columnconfigure(3, weight=1)

        self.preview = tk.Label(self.root, bg="black", width=80, height=18)
        self.preview.pack(padx=8)
        self.logbox = tk.Text(self.root, height=8, width=80)
        self.logbox.pack(padx=8, pady=8)

        self.root.protocol("WM_DELETE_WINDOW", self.close)
        self.root.after(300, self.autodetect)
        self.root.after(300, self.poll)

    def log(self, msg):
        self.q.put(msg)

    def set_window(self, w):
        self.win = w
        self.win_lbl.config(text=f"✔ {w['owner']}  {int(w['w'])}×{int(w['h'])}")
        self.log(f"Linked to {w['owner']}")

    def autodetect(self):
        w = find_roblox()
        if w:
            self.set_window(w)
        else:
            self.log("Roblox not found - open it, or drag the blue box onto its window")

    def on_drop(self, _):
        self.target.config(bg="#2b6cb0", text="⌖\nDRAG\nME")
        w = window_at_cursor()
        self.set_window(w) if w else self.log("No window under the cursor")

    def calibrate(self):
        w = fresh(self.win) if self.win else None
        if not w:
            return False, "Roblox window isn't visible (minimised or closed)."
        self.win = w
        img = grab(w)
        if img is None or ImageStat.Stat(img.convert("L")).stddev[0] < 3:
            return False, ("Capture is blank. Give your Terminal app Screen Recording permission in "
                           "System Settings > Privacy & Security, then restart it.")
        n = len(ocr(*img.size))
        self.log(f"Calibrated: {int(w['w'])}x{int(w['h'])} pt, capture {img.width / w['w']:.1f}x, {n} text regions read")
        return True, ""

    def start(self):
        if self.bot and self.bot.is_alive():
            return
        if self.tracker:
            messagebox.showinfo("Already running", "Stop the current session before starting another.")
            return
        if not self.win:
            self.autodetect()
        ok, msg = self.calibrate() if self.win else (False, "Pick the Roblox window first.")
        if not ok:
            messagebox.showerror("Can't start", msg)
            return
        username = self.username_var.get().strip().lower()
        access_code = self.access_code_var.get().strip()
        try:
            account = contact_sign_in(username, access_code)
            tracker = UsageTracker(account)
            tracker.start()
        except Exception as exc:
            messagebox.showerror("Contact Center sign-in failed", str(exc))
            return
        self.access_code_var.set("")
        self.tracker = tracker
        self.last_usage_heartbeat = time.monotonic()
        self.usage_heartbeat_inflight = False
        self.log(f"Firebase usage session started for {username}; token refresh is automatic")
        self.bot = Bot(
            self.win, self.mode.get(), self.log,
            lambda fr: setattr(self, "frame", fr),
            on_finish=self.end_usage_session,
        )
        self.bot.start()

    def end_usage_session(self):
        tracker, self.tracker = self.tracker, None
        if tracker:
            def finish():
                for attempt in range(3):
                    try:
                        tracker.stop()
                        elapsed = max(0, int(time.monotonic() - tracker.started))
                        self.log(f"Usage session saved for {tracker.username}: {elapsed}s")
                        return
                    except Exception as exc:
                        if attempt == 2:
                            self.log(f"Could not save final usage time after 3 attempts: {exc}")
                        else:
                            self.log(f"Final usage save failed; retrying: {exc}")
                            time.sleep(1)
            threading.Thread(target=finish, daemon=False).start()

    def stop(self):
        if self.bot:
            self.bot.stop_flag.set()
        self.end_usage_session()

    def close(self):
        self.stop()
        self.root.destroy()

    def poll(self):
        if (self.tracker and not self.usage_heartbeat_inflight
                and time.monotonic() - self.last_usage_heartbeat >= USAGE_HEARTBEAT_SECONDS):
            tracker = self.tracker
            self.last_usage_heartbeat = time.monotonic()
            self.usage_heartbeat_inflight = True
            def heartbeat():
                try:
                    tracker.heartbeat()
                except Exception as exc:
                    self.log(f"Usage heartbeat failed: {exc}")
                    self.last_usage_heartbeat = time.monotonic() - USAGE_HEARTBEAT_SECONDS + 2
                finally:
                    self.usage_heartbeat_inflight = False
            threading.Thread(target=heartbeat, daemon=True).start()
        if self.bot and not self.bot.is_alive() and self.tracker:
            self.end_usage_session()
        while not self.q.empty():
            self.logbox.insert("end", time.strftime("%H:%M:%S  ") + self.q.get() + "\n")
            self.logbox.see("end")
        if self.frame:
            img, hits = self.frame
            self.frame = None
            s = 620 / img.width
            im = img.resize((620, int(img.height * s)))
            d = ImageDraw.Draw(im)
            for h in hits:
                x0, y0, x1, y1 = [v * s for v in (h.cx - h.w / 2, h.cy - h.h / 2, h.cx + h.w / 2, h.cy + h.h / 2)]
                d.rectangle([x0, y0, x1, y1], outline="#00ff66")
                d.text((x0, max(0, y0 - 11)), h.text[:24], fill="#ffff00")
            self.photo = ImageTk.PhotoImage(im)
            self.preview.config(image=self.photo, width=im.width, height=im.height)
        self.root.after(300, self.poll)


if __name__ == "__main__":
    App().root.mainloop()