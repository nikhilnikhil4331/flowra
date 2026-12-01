#!/usr/bin/env python3
"""
Flowra — deterministic UI renders.

Draws the app's screens from the same design tokens, spacing and type scale used in
css/tokens.css and css/ui.css. These are *renders of the design*, not browser
screenshots: the build sandbox has no Chromium, so a real screenshot was impossible.

Run:  /tmp/.pdfenv/bin/python tools/make_mockups.py home dark calendar insights sheet settings onboarding
Out:  shots/*.png
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

# ---------------------------------------------------------------- tokens
BG = "#F0F0F2"
BG_DEEP = "#E9E9EC"
RAISED = "#F8F8FA"
SUNKEN = "#ECECEF"
CORAL = "#FF6B70"
CORAL_SOFT = "#FF9A9D"
BLOSSOM = "#F59ACB"
HOTPINK = "#F52C87"
TEXT = "#343638"
TEXT2 = "#4E5861"
TEXT3 = "#626C75"
SH_DARK = "#D1D3D9"
SH_LIGHT = "#FFFFFF"
CORAL_INK = "#C13F46"
BLOSSOM_INK = "#A93E82"
HOTPINK_FILL = "#E01A78"

CREAM = "#E5E1D7"
SAGE = "#CDCEB3"
SAGE_DEEP = "#B9BB9E"
PEACH = "#FBE1CF"
INK = "#3B3B33"

DARK_BG = "#232529"
DARK_RAISED = "#2B2E33"
DARK_SUNKEN = "#202226"
DARK_TEXT = "#ECEDEF"
DARK_TEXT2 = "#C2C8CE"
DARK_TEXT3 = "#8F979F"
DARK_SH_DARK = "#17181B"
DARK_SH_LIGHT = "#30343A"
DARK_CORAL = "#EE7B7F"
DARK_BLOSSOM = "#C486AC"
DARK_HOTPINK = "#E8458C"

S = 3                 # supersampling factor
W, H = 390, 844       # CSS viewport

FONT_DIR = "/tmp/fonts"
F = {
    "reg": f"{FONT_DIR}/Inter-Regular.ttf",
    "mid": f"{FONT_DIR}/Inter-Medium.ttf",
    "med": f"{FONT_DIR}/Inter-SemiBold.ttf",
    "bold": f"{FONT_DIR}/Inter-Bold.ttf",
    "serif": f"{FONT_DIR}/Fraunces-Medium.ttf",
    "serif_it": f"{FONT_DIR}/Fraunces-MediumItalic.ttf",
}

_font_cache = {}


def font(kind, size):
    key = (kind, size)
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(F[kind], int(round(size * S)))
    return _font_cache[key]


def hexrgb(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def P(v):
    """CSS px → device px."""
    return int(round(v * S))


# ---------------------------------------------------------------- palette helper
class Theme:
    def __init__(self, dark=False):
        if dark:
            self.bg, self.raised, self.sunken = DARK_BG, DARK_RAISED, DARK_SUNKEN
            self.text, self.text2, self.text3 = DARK_TEXT, DARK_TEXT2, DARK_TEXT3
            self.sh_dark, self.sh_light = DARK_SH_DARK, DARK_SH_LIGHT
            self.coral, self.blossom, self.hotpink = DARK_CORAL, DARK_BLOSSOM, DARK_HOTPINK
            self.coral_ink, self.blossom_ink = DARK_CORAL, "#E3A0C6"
            self.fill = "#D2156B"
            self.dark = True
        else:
            self.bg, self.raised, self.sunken = BG, RAISED, SUNKEN
            self.text, self.text2, self.text3 = TEXT, TEXT2, TEXT3
            self.sh_dark, self.sh_light = SH_DARK, SH_LIGHT
            self.coral, self.blossom, self.hotpink = CORAL, BLOSSOM, HOTPINK
            self.coral_ink, self.blossom_ink = CORAL_INK, BLOSSOM_INK
            self.fill = HOTPINK_FILL
            self.dark = False


# ---------------------------------------------------------------- canvas
class Canvas:
    def __init__(self, w=W, h=H, bg=BG, theme=None):
        self.w, self.h = w, h
        self.theme = theme or Theme(False)
        self.img = Image.new("RGB", (P(w), P(h)), hexrgb(bg))

    # -- primitives -------------------------------------------------
    def mask_rr(self, box, r):
        m = Image.new("L", self.img.size, 0)
        ImageDraw.Draw(m).rounded_rectangle([P(box[0]), P(box[1]), P(box[2]), P(box[3])],
                                            radius=P(r), fill=255)
        return m

    def mask_ellipse(self, box):
        m = Image.new("L", self.img.size, 0)
        ImageDraw.Draw(m).ellipse([P(box[0]), P(box[1]), P(box[2]), P(box[3])], fill=255)
        return m

    def fill_mask(self, mask, color):
        layer = Image.new("RGB", self.img.size, hexrgb(color))
        self.img = Image.composite(layer, self.img, mask)

    def rr(self, box, r, fill):
        self.fill_mask(self.mask_rr(box, r), fill)

    def ellipse(self, box, fill):
        self.fill_mask(self.mask_ellipse(box), fill)

    def _shadow(self, mask, offset, blur, color, opacity=1.0):
        shifted = Image.new("L", mask.size, 0)
        shifted.paste(mask, (P(offset[0]), P(offset[1])))
        shifted = shifted.filter(ImageFilter.GaussianBlur(P(blur)))
        if opacity < 1.0:
            shifted = shifted.point(lambda v: int(v * opacity))
        layer = Image.new("RGB", self.img.size, hexrgb(color))
        self.img = Image.composite(layer, self.img, shifted)

    def raised(self, box, r, fill, elev=7, blur=7, shadow=1.0, shape="rr"):
        mask = self.mask_rr(box, r) if shape == "rr" else self.mask_ellipse(box)
        self._shadow(mask, (elev * .55, elev * .7), blur, self.theme.sh_dark, shadow)
        self._shadow(mask, (-elev * .55, -elev * .7), blur, self.theme.sh_light, shadow)
        self.fill_mask(mask, fill)

    def sunken(self, box, r, fill, depth=5, blur=5):
        mask = self.mask_rr(box, r)
        self.fill_mask(mask, fill)
        # inner shade along the top-left edge, inner light along the bottom-right
        shifted = Image.new("L", mask.size, 0)
        shifted.paste(mask, (P(depth), P(depth)))
        ring = ImageChops.subtract(mask, shifted).filter(ImageFilter.GaussianBlur(P(blur)))
        ring = ImageChops.multiply(ring, mask)
        layer = Image.new("RGB", self.img.size, hexrgb(self.theme.sh_dark))
        self.img = Image.composite(layer, self.img, ring)

        shifted2 = Image.new("L", mask.size, 0)
        shifted2.paste(mask, (-P(depth), -P(depth)))
        ring2 = ImageChops.subtract(mask, shifted2).filter(ImageFilter.GaussianBlur(P(blur)))
        ring2 = ImageChops.multiply(ring2, mask)
        layer2 = Image.new("RGB", self.img.size, hexrgb(self.theme.sh_light))
        self.img = Image.composite(layer2, self.img, ring2)

    # -- gradient helpers -------------------------------------------
    def vgrad(self, box, r, top, bottom):
        mask = self.mask_rr(box, r)
        w, h = P(box[2] - box[0]), P(box[3] - box[1])
        grad = Image.new("RGB", (1, h))
        t, b = hexrgb(top), hexrgb(bottom)
        for y in range(h):
            k = y / max(1, h - 1)
            grad.putpixel((0, y), tuple(int(t[i] + (b[i] - t[i]) * k) for i in range(3)))
        grad = grad.resize((P(box[2] - box[0]), h))
        tile = Image.new("RGB", self.img.size, hexrgb(bottom))
        tile.paste(grad, (P(box[0]), P(box[1])))
        full = Image.new("L", self.img.size, 0)
        full.paste(mask.crop((P(box[0]), P(box[1]), P(box[2]), P(box[3]))),
                   (P(box[0]), P(box[1])))
        self.img = Image.composite(tile, self.img, full)

    # -- text -------------------------------------------------------
    def text(self, xy, s, size, color, weight="reg", anchor="ls", tracking=0.0):
        d = ImageDraw.Draw(self.img)
        f = font(weight, size)
        x, y = P(xy[0]), P(xy[1])
        if tracking:
            # manual letter spacing
            total = sum(d.textlength(ch, font=f) for ch in s) + tracking * S * (len(s) - 1)
            if anchor[0] == "m":
                x -= int(total / 2)
            elif anchor[0] == "r":
                x -= int(total)
            for ch in s:
                d.text((x, y), ch, font=f, fill=hexrgb(color), anchor="l" + anchor[1])
                x += d.textlength(ch, font=f) + tracking * S
            return
        d.text((x, y), s, font=f, fill=hexrgb(color), anchor=anchor)

    def tw(self, s, size, weight="reg", tracking=0.0):
        d = ImageDraw.Draw(self.img)
        f = font(weight, size)
        w = d.textlength(s, font=f)
        if tracking:
            w += tracking * S * (len(s) - 1)
        return w / S

    # -- shapes -----------------------------------------------------
    def line(self, pts, color, width=1.5):
        d = ImageDraw.Draw(self.img)
        d.line([(P(x), P(y)) for x, y in pts], fill=hexrgb(color), width=max(1, P(width)),
               joint="curve")

    def arc(self, box, start, end, color, width=1.5):
        d = ImageDraw.Draw(self.img)
        d.arc([P(box[0]), P(box[1]), P(box[2]), P(box[3])], start, end,
              fill=hexrgb(color), width=max(1, P(width)))

    def outline_rr(self, box, r, color, width=1.2):
        d = ImageDraw.Draw(self.img)
        d.rounded_rectangle([P(box[0]), P(box[1]), P(box[2]), P(box[3])],
                            radius=P(r), outline=hexrgb(color), width=max(1, P(width)))

    def ring(self, center, radius, width, color, start=0, end=360):
        box = (center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius)
        if start == 0 and end == 360:
            d = ImageDraw.Draw(self.img)
            d.ellipse([P(box[0]), P(box[1]), P(box[2]), P(box[3])], outline=hexrgb(color),
                      width=max(1, P(width)))
        else:
            self.arc(box, start, end, color, width)

    def save(self, path, width=780):
        h = int(self.img.height * width / self.img.width)
        out = self.img.resize((width, h), Image.LANCZOS)
        out.save(path, optimize=True)
        print("  →", path, out.size)


# ---------------------------------------------------------------- icons
def icon(cv, name, cx, cy, size, color, width=1.6):
    s = size / 2.0
    if name == "home":
        cv.line([(cx - s, cy + 0.1 * s), (cx, cy - 0.75 * s), (cx + s, cy + 0.1 * s)], color, width)
        cv.line([(cx - 0.72 * s, cy + 0.05 * s), (cx - 0.72 * s, cy + 0.85 * s),
                 (cx + 0.72 * s, cy + 0.85 * s), (cx + 0.72 * s, cy + 0.05 * s)], color, width)
    elif name == "calendar":
        cv.rr((cx - 0.85 * s, cy - 0.75 * s, cx + 0.85 * s, cy + 0.85 * s), 2.5, None) if False else None
        cv.line([(cx - 0.8 * s, cy - 0.35 * s), (cx + 0.8 * s, cy - 0.35 * s)], color, width)
        cv.line([(cx - 0.8 * s, cy - 0.6 * s), (cx - 0.8 * s, cy + 0.8 * s),
                 (cx + 0.8 * s, cy + 0.8 * s), (cx + 0.8 * s, cy - 0.6 * s), (cx - 0.8 * s, cy - 0.6 * s)], color, width)
        cv.line([(cx - 0.35 * s, cy - 0.95 * s), (cx - 0.35 * s, cy - 0.55 * s)], color, width)
        cv.line([(cx + 0.35 * s, cy - 0.95 * s), (cx + 0.35 * s, cy - 0.55 * s)], color, width)
    elif name == "bulb":
        cv.ring((cx, cy - 0.12 * s), 0.55 * s, width, color, 200, 340)
        cv.arc((cx - 0.55 * s, cy - 0.67 * s, cx + 0.55 * s, cy + 0.43 * s), 340, 160 + 360, color, width)
        cv.line([(cx - 0.25 * s, cy + 0.55 * s), (cx + 0.25 * s, cy + 0.55 * s)], color, width)
        cv.line([(cx - 0.18 * s, cy + 0.8 * s), (cx + 0.18 * s, cy + 0.8 * s)], color, width)
    elif name == "user":
        cv.ring((cx, cy - 0.35 * s), 0.42 * s, width, color)
        cv.arc((cx - 0.8 * s, cy + 0.1 * s, cx + 0.8 * s, cy + 1.25 * s), 200, 340, color, width)
    elif name == "droplet":
        pts = [(cx, cy - 0.85 * s)]
        for i in range(0, 21):
            import math
            a = math.radians(150 + i * 12)
            pts.append((cx + 0.62 * s * math.cos(a) * -1, cy + 0.35 * s - 0.62 * s * math.sin(a) * -1))
        cv.line([(cx, cy - 0.9 * s), (cx - 0.52 * s, cy + 0.12 * s)], color, width)
        cv.line([(cx, cy - 0.9 * s), (cx + 0.52 * s, cy + 0.12 * s)], color, width)
        cv.arc((cx - 0.55 * s, cy - 0.25 * s, cx + 0.55 * s, cy + 0.85 * s), 0, 180, color, width)
    elif name == "heart":
        import math
        pts = []
        for i in range(0, 73):
            t = math.radians(i * 5)
            x = 16 * math.sin(t) ** 3
            y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
            pts.append((cx + x * 0.055 * s, cy + y * 0.055 * s))
        cv.line(pts, color, width)
    elif name == "cycle":
        cv.arc((cx - 0.85 * s, cy - 0.85 * s, cx + 0.85 * s, cy + 0.85 * s), 30, 320, color, width)
        cv.line([(cx + 0.55 * s, cy - 0.75 * s), (cx + 0.86 * s, cy - 0.45 * s),
                 (cx + 0.5 * s, cy - 0.38 * s)], color, width)
    elif name == "plus":
        cv.line([(cx - 0.45 * s, cy), (cx + 0.45 * s, cy)], color, width + 0.4)
        cv.line([(cx, cy - 0.45 * s), (cx, cy + 0.45 * s)], color, width + 0.4)
    elif name == "minus":
        cv.line([(cx - 0.45 * s, cy), (cx + 0.45 * s, cy)], color, width + 0.4)
    elif name == "close":
        cv.line([(cx - 0.45 * s, cy - 0.45 * s), (cx + 0.45 * s, cy + 0.45 * s)], color, width + 0.2)
        cv.line([(cx + 0.45 * s, cy - 0.45 * s), (cx - 0.45 * s, cy + 0.45 * s)], color, width + 0.2)
    elif name in ("chev_l", "chev_r"):
        d = -1 if name == "chev_l" else 1
        cv.line([(cx - 0.3 * s * d, cy - 0.45 * s), (cx + 0.25 * s * d, cy),
                 (cx - 0.3 * s * d, cy + 0.45 * s)], color, width + 0.2)
    elif name == "lock":
        cv.rr((cx - 0.55 * s, cy - 0.05 * s, cx + 0.55 * s, cy + 0.8 * s), 2, color) if False else None
        cv.arc((cx - 0.4 * s, cy - 0.75 * s, cx + 0.4 * s, cy + 0.35 * s), 180, 360, color, width)
    elif name == "leaf":
        import math
        ax, ay2 = cx - 0.45 * s, cy + 0.45 * s
        bx, by = cx + 0.45 * s, cy - 0.45 * s
        nx, ny = 0.7071, 0.7071
        top_pts, bot_pts = [], []
        for i in range(0, 17):
            u = i / 16
            px = ax + (bx - ax) * u
            py = ay2 + (by - ay2) * u
            v = 0.44 * s * math.sin(math.pi * u) ** 1.15
            top_pts.append((px + v * nx, py + v * ny))
            bot_pts.append((px - v * nx, py - v * ny))
        cv.line(top_pts + bot_pts[::-1] + [top_pts[0]], color, width)
        # short stem off the base tip
        cv.line([(ax, ay2), (ax - 0.28 * s, ay2 + 0.28 * s)], color, width)
    elif name == "bell":
        cv.arc((cx - 0.62 * s, cy - 0.88 * s, cx + 0.62 * s, cy + 0.38 * s), 180, 360, color, width)
        cv.line([(cx - 0.62 * s, cy - 0.25 * s), (cx - 0.62 * s, cy + 0.36 * s)], color, width)
        cv.line([(cx + 0.62 * s, cy - 0.25 * s), (cx + 0.62 * s, cy + 0.36 * s)], color, width)
        cv.line([(cx - 0.82 * s, cy + 0.36 * s), (cx + 0.82 * s, cy + 0.36 * s)], color, width)
        cv.arc((cx - 0.26 * s, cy + 0.3 * s, cx + 0.26 * s, cy + 0.86 * s), 0, 180, color, width)
    elif name == "check":
        cv.line([(cx - 0.45 * s, cy + 0.02 * s), (cx - 0.1 * s, cy + 0.38 * s),
                 (cx + 0.5 * s, cy - 0.38 * s)], color, width + 0.4)


def face(cv, cx, cy, r, mood, color):
    """Outline face: 5 = Very good … 1 = Very low."""
    cv.ring((cx, cy), r, 1.4, color)
    eye = r * 0.34
    cv.ellipse((cx - eye - 0.22 * r, cy - 0.34 * r - 0.22 * r,
                cx - eye + 0.22 * r, cy - 0.34 * r + 0.22 * r), color)
    cv.ellipse((cx + eye - 0.22 * r, cy - 0.34 * r - 0.22 * r,
                cx + eye + 0.22 * r, cy - 0.34 * r + 0.22 * r), color)
    if mood >= 4:
        cv.arc((cx - 0.5 * r, cy - 0.45 * r, cx + 0.5 * r, cy + 0.55 * r), 20, 160, color, 1.4)
    elif mood == 3:
        cv.line([(cx - 0.42 * r, cy + 0.2 * r), (cx + 0.42 * r, cy + 0.2 * r)], color, 1.4)
    else:
        cv.arc((cx - 0.5 * r, cy - 0.05 * r, cx + 0.5 * r, cy + 0.95 * r), 200, 340, color, 1.4)
