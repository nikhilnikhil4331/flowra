#!/usr/bin/env python3
"""Regenerate the Android launcher icons and splash screens from the Flowra mark.

The same shapes as icons/icon.svg, drawn with Pillow so the assets can be rebuilt
without a browser or a rasteriser:

    python3 -m venv /tmp/.pdfenv && /tmp/.pdfenv/bin/pip install pillow
    /tmp/.pdfenv/bin/python tools/make-android-assets.py

Writes into android/app/src/main/res/{mipmap-*,drawable*} and keeps every existing
splash.png at its current pixel size, so the density buckets stay as Capacitor
generated them.
"""
from pathlib import Path
import math

from PIL import Image, ImageDraw

RES = Path("android/app/src/main/res")

CREAM_TOP = (251, 249, 246)
CREAM_BOTTOM = (232, 230, 224)
CREAM_FLAT = (245, 242, 236)
TRACK = (214, 213, 206)
CORAL = (255, 107, 112)
PINK_A = (245, 154, 203)
PINK_B = (245, 44, 135)

DENSITIES = {
    "mdpi": 1.0,
    "hdpi": 1.5,
    "xhdpi": 2.0,
    "xxhdpi": 3.0,
    "xxxhdpi": 4.0,
}

S = 4  # supersampling for the small icons


def lerp(c1, c2, k):
    return tuple(round(c1[i] + (c2[i] - c1[i]) * k) for i in range(3))


def vgrad(size, top, bottom):
    w, h = size
    grad = Image.new("RGB", (1, h))
    for y in range(h):
        grad.putpixel((0, y), lerp(top, bottom, y / max(1, h - 1)))
    return grad.resize((w, h))


def draw_mark(img, box, stroke_scale=1.0):
    """Ring + coral arc + pink wave inside `box`, on whatever img already has."""
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = (x1 - x0) / 2
    w = max(1, round(r * 0.067 * stroke_scale))

    # track
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=TRACK, width=w)
    # recorded arc: the SVG dasharray draws 300 of 942 units, i.e. ~114 degrees
    d.arc((cx - r, cy - r, cx + r, cy + r), start=-90, end=-90 + 114,
          fill=CORAL, width=w)

    # the wave: two mirrored half-sine humps, stroked with a pink gradient
    pts = []
    steps = 120
    for i in range(steps + 1):
        t = i / steps
        x = x0 + (x1 - x0) * (0.245 + 0.51 * t)
        y = cy + math.sin(t * math.pi * 2) * (r * 0.21)
        pts.append((x, y))

    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.line(pts, fill=PINK_B + (255,), width=max(2, round(r * 0.13)), joint="curve")
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).line(pts, fill=255, width=max(2, round(r * 0.13)), joint="curve")
    grad = Image.new("RGB", img.size, PINK_A)
    gw = Image.new("RGB", (max(1, int(x1 - x0)), 1))
    for x in range(gw.width):
        gw.putpixel((x, 0), lerp(PINK_A, PINK_B, x / max(1, gw.width - 1)))
    grad.paste(gw.resize((max(1, int(x1 - x0)), img.size[1])), (int(x0), 0))
    img.paste(grad, (0, 0), mask)
    return img


def rounded(size, radius_ratio=0.22):
    w, h = size
    img = vgrad(size, CREAM_TOP, CREAM_BOTTOM).convert("RGBA")
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1),
                                           radius=round(w * radius_ratio), fill=255)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def circular(size):
    w, h = size
    img = vgrad(size, CREAM_TOP, CREAM_BOTTOM).convert("RGBA")
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, w - 1, h - 1), fill=255)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def launcher(size, shape="rounded"):
    big = size * S
    canvas = rounded((big, big)) if shape == "rounded" else circular((big, big))
    pad = big * 0.18
    draw_mark(canvas, (pad, pad, big - pad, big - pad))
    return canvas.resize((size, size), Image.LANCZOS)


def foreground(size):
    """Adaptive-icon foreground: transparent, art inside the 66% safe zone."""
    big = size * S
    canvas = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    pad = big * 0.29
    draw_mark(canvas, (pad, pad, big - pad, big - pad))
    return canvas.resize((size, size), Image.LANCZOS)


def status_icon(size):
    """Monochrome silhouette for the notification shade — white on transparent."""
    big = size * S
    canvas = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    pad = big * 0.12
    draw_mark(canvas, (pad, pad, big - pad, big - pad))
    # keep only the alpha, painted white
    alpha = canvas.getchannel("A")
    white = Image.new("RGBA", (big, big), (255, 255, 255, 0))
    white.putalpha(alpha)
    return white.resize((size, size), Image.LANCZOS)


def splash(size):
    w, h = size
    big = Image.new("RGB", (w * 2, h * 2), CREAM_FLAT)
    side = min(big.size) * 0.46
    cx, cy = big.size[0] / 2, big.size[1] / 2
    draw_mark(big, (cx - side / 2, cy - side / 2, cx + side / 2, cy + side / 2))
    return big.resize((w, h), Image.LANCZOS)


def main():
    if not RES.exists():
        raise SystemExit("android/app/src/main/res not found — run `npx cap add android` first")

    for name, scale in DENSITIES.items():
        launcher_px = round(48 * scale)
        fg_px = round(108 * scale)
        mipmap = RES / f"mipmap-{name}"
        mipmap.mkdir(parents=True, exist_ok=True)
        launcher(launcher_px).save(mipmap / "ic_launcher.png")
        launcher(launcher_px, "circle").save(mipmap / "ic_launcher_round.png")
        foreground(fg_px).save(mipmap / "ic_launcher_foreground.png")
        print(f"  mipmap-{name}: {launcher_px}px icon, {fg_px}px foreground")

    for name, scale in DENSITIES.items():
        drawable = RES / f"drawable-{name}"
        drawable.mkdir(parents=True, exist_ok=True)
        status_icon(round(24 * scale)).save(drawable / "ic_stat_flowra.png")
    print("  notification icon: 5 densities")

    splashes = sorted(RES.glob("drawable*/splash.png"))
    for path in splashes:
        with Image.open(path) as im:
            size = im.size
        splash(size).save(path)
        print(f"  {path.relative_to(RES)}: {size[0]}x{size[1]}")

    # adaptive-icon background colour
    (RES / "values/ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <color name="ic_launcher_background">#F5F2EC</color>\n'
        "</resources>\n"
    )
    print(f"done — {len(splashes)} splash screens, 5 icon buckets")


if __name__ == "__main__":
    main()
