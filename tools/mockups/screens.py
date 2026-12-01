#!/usr/bin/env python3
"""Screen builders for the Flowra renders."""
import math
from PIL import Image, ImageDraw

from base import (
    Canvas, Theme, P, S, icon, face, font,
    BG, RAISED, SUNKEN, CORAL, CORAL_SOFT, BLOSSOM, HOTPINK, TEXT, TEXT2, TEXT3,
    SH_DARK, SH_LIGHT, CREAM, SAGE, SAGE_DEEP, PEACH, INK,
    CORAL_INK, BLOSSOM_INK, HOTPINK_FILL,
)

def wrap(cv, text, size, weight, maxw):
    words = text.split()
    lines, cur = [], ""
    for wd in words:
        trial = (cur + " " + wd).strip()
        if cv.tw(trial, size, weight) <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    return lines


MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]
DOW = ["M", "T", "W", "T", "F", "S", "S"]


def lerp(c1, c2, k):
    k = max(0.0, min(1.0, k))
    a, b = [int(c1[i:i + 2], 16) for i in (1, 3, 5)], [int(c2[i:i + 2], 16) for i in (1, 3, 5)]
    out = []
    for i in range(3):
        v = int(round(a[i] + (b[i] - a[i]) * k))
        out.append(max(0, min(255, v)))
    return "#%02X%02X%02X" % tuple(out)


# ---------------------------------------------------------------- chrome
def status_bar(cv, th, time="9:41"):
    cv.text((26, 26), time, 12.5, th.text, "med", anchor="lm")
    # signal / wifi / battery, drawn simply
    x = 322
    for i, h in enumerate([3.0, 4.5, 6.0, 7.5]):
        cv.rr((x + i * 4.6, 30 - h, x + i * 4.6 + 2.6, 30), 1, th.text)
    cv.arc((x + 23, 22.5, x + 33, 32.5), 200, 340, th.text, 1.3)
    cv.rr((x + 37, 24.5, x + 49, 30.5), 1.6, th.text)
    cv.rr((x + 49.4, 26.2, x + 50.8, 28.8), 0.7, th.text)


def tabbar(cv, th, active=0):
    labels = ["Home", "Calendar", "Insights"]
    icons = ["home", "calendar", "bulb"]
    widths = []
    for i, lab in enumerate(labels):
        widths.append(21 + 8 + cv.tw(lab, 12.5, "med") + 36 if i == active else 56)
    total = sum(widths) + 6 * 2 + 14 * 2
    x = (390 - total) / 2
    top = 844 - 16 - 62
    cv.raised((x, top, x + total, top + 62), 31, th.raised, elev=9, blur=10, shadow=.55)

    cx = x + 7
    for i in range(3):
        w = widths[i]
        if i == active:
            cv.rr((cx, top + 7, cx + w, top + 55), 24, th.fill)
            icon(cv, icons[i], cx + 28, top + 31, 21, "#FFFFFF")
            cv.text((cx + 46, top + 31), labels[i], 12.5, "#FFFFFF", "med", anchor="lm")
        else:
            icon(cv, icons[i], cx + w / 2, top + 31, 21, th.text2)
        cx += w + 6


def header(cv, th, greet, title, greet_name=None, right="user"):
    y = 46
    if greet_name:
        pre, post = greet.split("{n}")
        w1 = cv.tw(pre, 14.5, "reg")
        cv.text((22, y), pre, 14.5, th.text2, "reg", anchor="ls")
        cv.text((22 + w1, y), greet_name, 14.5, th.text, "med", anchor="ls")
        if post:
            cv.text((22 + w1 + cv.tw(greet_name, 14.5, "med"), y), post, 14.5, th.text2, "reg", anchor="ls")
    else:
        cv.text((22, y), greet, 14.5, th.text2, "reg", anchor="ls")
    cv.text((22, y + 32), title, 30, th.text, "bold", anchor="ls")

    cx, cy = 346, y + 22
    cv.raised((cx - 22, cy - 22, cx + 22, cy + 22), 22, th.raised if not th.dark else th.raised, elev=5, blur=6, shadow=.7)
    if right == "user":
        icon(cv, "user", cx, cy, 22, th.text2, 1.5)
    else:
        icon(cv, "close", cx, cy, 20, th.text2, 1.5)


# ---------------------------------------------------------------- home
def home(dark=False):
    th = Theme(dark)
    cv = Canvas(bg=th.bg, theme=th)
    status_bar(cv, th)
    header(cv, th, "Good morning, {n}", "Today", greet_name="Aanya")

    # ---- week strip
    strip_top, cell_h = 112, 54
    left, right = 18, 372
    cw = (right - left) / 7
    sel = 3
    for i in range(7):
        x0 = left + i * cw
        cx = x0 + cw / 2
        weekend = i in (5, 6)
        sat = i == 5
        col = th.blossom_ink if sat else (th.coral_ink if weekend else th.text)
        if i == sel:
            cv.raised((x0 + 2, strip_top, x0 + cw - 2, strip_top + cell_h), 13,
                      th.raised, elev=3, blur=4, shadow=.85)
        cv.text((cx, strip_top + 20), DOW[i], 10.5, col if weekend else th.text3, "reg", anchor="ms")
        cv.text((cx, strip_top + 40), str(24 + i), 13.5, col, "med", anchor="ms")
        if i == sel:  # today dot
            cv.ellipse((cx - 2, strip_top + cell_h - 8, cx + 2, strip_top + cell_h - 4), th.hotpink)

    # ---- ring
    cyc_len, period_len, day = 29, 5, 8
    ring_top = 180
    ring_x0, ring_x1 = 22, 288
    rc = ((ring_x0 + ring_x1) / 2, ring_top + (ring_x1 - ring_x0) / 2)
    unit = (ring_x1 - ring_x0) / 260.0
    r_mid, r_track, r_out, r_seg = 104 * unit, 24 * unit, 38 * unit, 18 * unit

    outer = (rc[0] - r_mid - r_out / 2, rc[1] - r_mid - r_out / 2,
             rc[0] + r_mid + r_out / 2, rc[1] + r_mid + r_out / 2)
    cv.raised(outer, 1000, "#32373D" if dark else th.bg, elev=5, blur=7, shadow=.9, shape="ellipse")

    # groove, lit from the top-left
    steps = 60
    for i in range(steps):
        a0 = i * 360 / steps - 90 - 0.6
        a1 = a0 + 360 / steps + 1.6
        k = i / (steps - 1)
        c_light = "#FFFFFF" if not dark else "#3B424A"
        c_dark = "#C6CAD2" if not dark else "#171A1D"
        w = i / steps * 2 * math.pi - math.pi / 2
        shade = max(0.0, min(1.0, 0.5 + 0.5 * math.cos(w + math.pi * 0.72)))
        cv.arc((rc[0] - r_mid, rc[1] - r_mid, rc[0] + r_mid, rc[1] + r_mid),
               a0, a1, lerp(c_light, c_dark, shade), r_track)

    def day_angle(d):
        return -90 + (d - 1) / cyc_len * 360

    def seg(start_day, n_days, color, width):
        a0, a1 = day_angle(start_day), day_angle(start_day + n_days)
        box = (rc[0] - r_mid, rc[1] - r_mid, rc[0] + r_mid, rc[1] + r_mid)
        cv.arc(box, a0, a1, color, width)
        for ang in (a0, a1):  # round caps
            x = rc[0] + r_mid * math.cos(math.radians(ang))
            y = rc[1] + r_mid * math.sin(math.radians(ang))
            cv.ellipse((x - width / 2, y - width / 2, x + width / 2, y + width / 2), color)

    seg(10, 7, th.blossom, r_seg)
    seg(1, period_len, th.coral, r_seg)

    # centre disc
    d_r = (ring_x1 - ring_x0) / 2 * (1 - 2 * 0.235)
    cv.raised((rc[0] - d_r, rc[1] - d_r, rc[0] + d_r, rc[1] + d_r), d_r,
              th.raised, elev=6, blur=6, shadow=.8, shape="ellipse")
    cv.text((rc[0], rc[1] - 40), "Day", 12.5, th.text2, "reg", anchor="ms")
    cv.text((rc[0], rc[1] + 12), str(day), 46, th.text, "bold", anchor="ms")
    cv.text((rc[0], rc[1] + 38), "Follicular", 11.5, th.text2, "reg", anchor="ms")

    # plus marker on the selected day
    ang = math.radians(day_angle(day))
    px, py = rc[0] + r_mid * math.cos(ang), rc[1] + r_mid * math.sin(ang)
    cv.raised((px - 17, py - 17, px + 17, py + 17), 17,
              "#FFFFFF" if not dark else "#454C55", elev=4, blur=4, shadow=.85, shape="ellipse")
    icon(cv, "plus", px, py, 12, th.hotpink, 1.9)

    # ---- mood slider  (26px track + 8 gap + 22px faces, centred in a 78px column)
    mh = 179
    mtop = ring_top + ((ring_x1 - ring_x0) - mh) / 2
    track_x = 301
    cv.sunken((track_x, mtop, track_x + 26, mtop + mh), 13, th.sunken, depth=4, blur=4)
    pct = 0.8
    fill_top = mtop + mh - mh * pct + 3
    cv.vgrad((track_x + 3, fill_top, track_x + 23, mtop + mh - 3), 10,
             th.hotpink, th.blossom)
    ty = fill_top
    cv.raised((track_x - 2, ty - 15, track_x + 28, ty + 15), 15, "#FBC6E1",
              elev=3, blur=4, shadow=.75, shape="ellipse")
    cv.ellipse((track_x + 4, ty - 9, track_x + 22, ty + 9), "#F47CB8")
    cv.ellipse((track_x + 8, ty - 7, track_x + 15, ty - 1), "#FFE6F3")

    fx = track_x + 34
    moods = [5, 4, 3, 2, 1]
    for i, m in enumerate(moods):
        fy = mtop + 11 + i * (mh - 22) / 4
        cv.raised((fx - 11, fy - 11, fx + 11, fy + 11), 11,
                  "#33383F" if dark else th.raised, elev=2, blur=3, shadow=.7, shape="ellipse")
        face(cv, fx, fy, 7.0, m, th.hotpink if m == 4 else th.text3)
    cv.text((track_x + 13, mtop + mh + 18), "Mood Log", 10.5, th.text2, "reg", anchor="ms")

    # ---- info rows
    rows = [("cycle", "Cycle phase", "Follicular", True),
            ("droplet", "Next period", "in 21 days · 22 Dec", False),
            ("heart", "Fertile window", "10 – 16 Dec", True)]
    ry = 462
    for ic, label, value, est in rows:
        icon(cv, ic, 34, ry + 11, 20, th.text2, 1.4)
        cv.text((58, ry + 17), label + ":", 13, th.text2, "reg", anchor="ls")
        vx = 58 + cv.tw(label + ": ", 13, "reg")
        cv.text((vx, ry + 17), value, 13, th.text, "med", anchor="ls")
        if est:
            ex = vx + cv.tw(value, 13, "med") + 8
            cv.text((ex, ry + 17), "EST.", 9, th.text3, "med", anchor="ls", tracking=1.1)
        ry += 44

    # ---- history
    hy = 612
    cv.text((22, hy), "Cycle history", 14.5, th.text, "med", anchor="ls")
    cv.text((368, hy), "3 recorded", 11.5, th.text3, "reg", anchor="rs")
    bars = [(29, "29 days", "5 Nov – 3 Dec"), (31, "31 days", "6 Oct – 5 Nov"),
            (28, "28 days", "9 Sep – 6 Oct")]
    by = hy + 22
    for length, big, small in bars:
        scale = 35.0
        cv.sunken((22, by, 236, by + 22), 11, th.sunken, depth=3, blur=3)
        cv.rr((24, by + 4, 24 + 210 * (5 / scale), by + 18), 7, th.coral)
        fl = ((length - 14 - 5) / scale) * (236 - 24)
        cv.rr((24 + fl, by + 6, 24 + fl + 210 * (7 / scale), by + 16), 5, th.blossom)
        cv.text((368, by + 1), big, 12.5, th.text, "med", anchor="rt")
        cv.text((368, by + 17), small, 10.5, th.text3, "reg", anchor="rt")
        by += 40

    tabbar(cv, th, 0)
    return cv


# ---------------------------------------------------------------- calendar
def calendar(dark=False):
    th = Theme(dark)
    cv = Canvas(bg=th.bg, theme=th)
    status_bar(cv, th)
    header(cv, th, "Your records", "Calendar")

    # month nav (right aligned, ends at 368)
    my = 132
    cv.text((22, my), "December", 16, th.text, "med", anchor="ls")
    cv.text((22 + cv.tw("December ", 16, "med") + 4, my), "2026", 16, th.text3, "reg", anchor="ls")
    w_today = cv.tw("Today", 11.5, "med") + 28
    grp = 38 + 6 + w_today + 6 + 38
    bx = 368 - grp
    cv.raised((bx, my - 19, bx + 38, my + 19), 19, th.raised, elev=3, blur=4, shadow=.8, shape="ellipse")
    icon(cv, "chev_l", bx + 19, my, 13, th.text2, 1.5)
    t0 = bx + 44
    cv.raised((t0, my - 19, t0 + w_today, my + 19), 19, th.raised, elev=3, blur=4, shadow=.8)
    cv.text((t0 + w_today / 2, my), "Today", 11.5, th.text2, "mid", anchor="mm")
    n0 = t0 + w_today + 6
    cv.raised((n0, my - 19, n0 + 38, my + 19), 19, th.raised, elev=3, blur=4, shadow=.8, shape="ellipse")
    icon(cv, "chev_r", n0 + 19, my, 13, th.text2, 1.5)

    # weekdays
    wy = 172
    left, right = 22, 368
    cw = (right - left) / 7
    for i, d in enumerate(["M", "T", "W", "T", "F", "S", "S"]):
        col = th.blossom_ink if i == 5 else (th.coral_ink if i == 6 else th.text3)
        cv.text((left + cw * (i + .5), wy), d, 10.5, col, "mid", anchor="ms", tracking=.9)

    top = 186
    cellh = 48
    lead = 1
    today, selected = 4, 4
    period = set(range(4, 9))
    fertile = set(range(15, 22))
    predicted = set()
    n = 30
    rows = (lead + n + 6) // 7

    for i in range(lead + n):
        col, row = i % 7, i // 7
        x0 = left + col * cw
        y0 = top + row * cellh
        dayn = i - lead + 1
        cx, cy = x0 + cw / 2, y0 + cellh / 2 - 2
        if dayn < 1:
            continue
        is_period = dayn in period

        if dayn == selected:
            cv.raised((x0 + 4, y0 + 1, x0 + cw - 4, y0 + cellh - 3), 13, th.raised,
                      elev=3, blur=4, shadow=.8)
        if is_period:
            cv.ellipse((cx - 15, cy - 15, cx + 15, cy + 15), th.coral)
        elif dayn in predicted:
            cv.ring((cx, cy), 15, 1.3, th.coral)
        if dayn == today and not is_period:
            cv.ring((cx, cy), 18, 1.3, th.text2)
        if dayn in fertile:
            cv.ellipse((cx - 1.8, y0 + cellh - 16, cx + 1.8, y0 + cellh - 12.4), th.blossom)
        cv.text((cx, cy + 1), str(dayn), 13.5,
                "#FFFFFF" if is_period else th.text, "mid", anchor="mm")
        if dayn in (12, 18):
            cv.ellipse((cx - 1.4, y0 + 6, cx + 1.4, y0 + 8.8), th.text3)

    # legend
    ly = top + rows * cellh + 18
    lx = 22
    for label, kind in [("Recorded", "period"), ("Predicted", "pred"), ("Fertile est.", "fert")]:
        if kind == "period":
            cv.ellipse((lx, ly - 4.5, lx + 9, ly + 4.5), th.coral)
        elif kind == "pred":
            cv.ring((lx + 4.5, ly), 4.5, 1.2, th.coral)
        else:
            cv.ellipse((lx, ly - 4.5, lx + 9, ly + 4.5), th.blossom)
        cv.text((lx + 14, ly + 4), label, 11, th.text2, "reg", anchor="ls")
        lx += 14 + cv.tw(label, 11, "reg") + 20

    # day detail
    dy = ly + 22
    cv.raised((22, dy, 368, dy + 104), 22, th.raised, elev=5, blur=6, shadow=.55)
    cv.text((40, dy + 28), "Friday 4 December", 15, th.text, "med", anchor="ls")
    cv.text((40, dy + 48), "Recorded period day · Cycle day 4 · Mood: Good", 11.5, th.text2, "reg", anchor="ls")
    cv.rr((40, dy + 62, 146, dy + 94), 16, th.fill)
    cv.text((93, dy + 78), "Log this day", 12, "#FFFFFF", "mid", anchor="mm")
    cv.raised((154, dy + 62, 210, dy + 94), 16, th.raised, elev=2, blur=3, shadow=.7)
    cv.text((182, dy + 78), "Today", 12, th.text, "mid", anchor="mm")

    tabbar(cv, th, 1)
    return cv


# ---------------------------------------------------------------- insights
def insights(dark=False):
    th = Theme(dark)
    cv = Canvas(bg=th.bg, theme=th)
    status_bar(cv, th)
    header(cv, th, "Patterns from your records", "Insights")

    cards = [("AVERAGE CYCLE", "29", " days", "from 4 complete cycles"),
             ("AVERAGE PERIOD", "5", " days", "from 4 logged periods"),
             ("VARIATION", "2 days", "", "difference between shortest and longest"),
             ("LOGGED", "4", " periods", "18 mood entries")]
    gw = (368 - 22 - 12) / 2
    gh = 112
    top = 132
    for i, (k, v, unit, sub) in enumerate(cards):
        x = 22 + (i % 2) * (gw + 12)
        y = top + (i // 2) * (gh + 12)
        cv.raised((x, y, x + gw, y + gh), 20, th.raised, elev=5, blur=6, shadow=.6)
        cv.text((x + 16, y + 24), k, 10, th.text3, "mid", anchor="ls", tracking=1.3)
        vw = cv.tw(v, 24, "bold")
        cv.text((x + 16, y + 58), v, 24, th.text, "bold", anchor="ls")
        if unit:
            cv.text((x + 16 + vw + 2, y + 58), unit, 12, th.text2, "reg", anchor="ls")
        lines = wrap(cv, sub, 10.5, "reg", gw - 32)
        for j, ln in enumerate(lines[:2]):
            cv.text((x + 16, y + 80 + j * 14), ln, 10.5, th.text3, "reg", anchor="ls")

    # cycle length panel
    py = top + 2 * gh + 12 + 16
    cv.raised((22, py, 368, py + 192), 22, th.raised, elev=5, blur=6, shadow=.55)
    cv.text((40, py + 28), "Cycle length", 13, th.text, "mid", anchor="ls")
    rows = [(1, 29), (2, 31), (3, 28)]
    by = py + 44
    for label, days in rows:
        cv.text((40, by + 8), f"Cycle {label}", 12, th.text2, "reg", anchor="ls")
        cv.text((350, by + 8), f"{days} days", 12, th.text, "mid", anchor="rs")
        cv.sunken((40, by + 16, 350, by + 28), 6, th.sunken, depth=2, blur=2)
        cv.rr((42, by + 18, 42 + (306 * days / 40), by + 26), 4, th.coral)
        by += 42
    cv.text((40, py + 172), "Shortest 28 · longest 31 · median 29 days.", 11.5, th.text3, "reg", anchor="ls")

    # wellness panel
    wy = py + 208
    cv.raised((22, wy, 368, wy + 156), 22, th.raised, elev=5, blur=6, shadow=.55)
    cv.text((40, wy + 28), "Daily wellness", 13, th.text, "mid", anchor="ls")
    items = [("Mon 30 Nov", "6 glasses · 7.5 h · steady"),
             ("Sun 29 Nov", "8 glasses · 8 h · high")]
    yy = wy + 54
    for a, b in items:
        cv.text((40, yy), a, 11.5, th.text2, "reg", anchor="ls")
        cv.text((350, yy), b, 11, th.text, "mid", anchor="rs")
        yy += 26
    note = wrap(cv, "2 days logged · water averages 7.0 glasses · sleep averages 7.8 hours.", 10.5, "reg", 300)
    for j, ln in enumerate(note):
        cv.text((40, wy + 116 + j * 15), ln, 10.5, th.text3, "reg", anchor="ls")

    tabbar(cv, th, 2)
    return cv


# ---------------------------------------------------------------- log sheet
def sheet(dark=False):
    th = Theme(False)
    cv = home(False)  # background screen (dimmed below)
    from PIL import Image
    scrim = Image.new("RGB", cv.img.size, (52, 54, 56))
    cv.img = Image.blend(cv.img, scrim, .38)

    top = 118
    cv.raised((14, top, 376, 844), 28, th.bg, elev=6, blur=10, shadow=.35)
    cv.rr((175, top + 12, 215, top + 16), 2, th.sh_dark)

    cv.text((36, top + 52), "Today", 18, th.text, "bold", anchor="ls")
    cv.text((36, top + 72), "Period in progress — add an end date", 11.5, th.text3, "reg", anchor="ls")
    cv.raised((324, top + 30, 358, top + 64), 17, th.raised, elev=3, blur=4, shadow=.7, shape="ellipse")
    icon(cv, "close", 341, top + 47, 13, th.text2, 1.4)

    # period actions
    ay = top + 88
    cv.rr((36, ay, 196, ay + 34), 17, th.fill)
    cv.text((116, ay + 17), "Period ended today", 12, "#FFFFFF", "med", anchor="mm")
    cv.raised((204, ay, 296, ay + 34), 17, th.raised, elev=2, blur=3, shadow=.7)
    cv.text((250, ay + 17), "Remove", 12, th.text, "med", anchor="mm")

    def label(y, text, tag=None):
        cv.text((36, y), text, 10, th.text3, "med", anchor="ls", tracking=1.2)
        if tag:
            tw = cv.tw(text, 10, "med", tracking=1.2) + 2.5 * len(text)
            tw_tag = cv.tw(tag, 8, "med", tracking=.6) + 1.8 * len(tag)
            cv.rr((36 + tw + 10, y - 11, 36 + tw + 10 + tw_tag + 14, y + 3), 5, th.sunken)
            cv.text((36 + tw + 10 + (tw_tag + 14) / 2, y - 4), tag, 8, th.text3, "med",
                    anchor="mm", tracking=.6)

    def chip(x, y, text, on=False, h=36, fs=12.5):
        wch = cv.tw(text, fs, "med") + 28
        if on:
            cv.sunken((x, y, x + wch, y + h), h / 2, th.bg, depth=3, blur=3)
        else:
            cv.raised((x, y, x + wch, y + h), h / 2, th.raised, elev=2, blur=3, shadow=.7)
        cv.text((x + wch / 2, y + h / 2), text, fs, th.coral_ink if on else th.text2, "med", anchor="mm")
        return wch

    label(top + 146, "FLOW", "OPTIONAL")
    fy = top + 156
    x = 36
    for name, on in [("Spotting", False), ("Light", False), ("Medium", True), ("Heavy", False)]:
        x += chip(x, fy, name, on) + 8

    label(top + 212, "SYMPTOMS", "OPTIONAL")
    sy = top + 222
    x, y = 36, sy
    for name, on in [("Cramps", True), ("Bloating", False), ("Headache", False), ("Acne", False),
                     ("Back pain", False), ("Fatigue", True), ("Tender", False)]:
        wch = cv.tw(name, 12.5, "med") + 28
        if x + wch > 360:
            x, y = 36, y + 44
        chip(x, y, name, on)
        x += wch + 8
    cursor = y + 44

    # ---- how you felt: the animated face rail
    my = cursor + 16
    label(my, "HOW YOU FELT", "OPTIONAL")
    panel = my + 8
    cv.sunken((36, panel, 354, panel + 76), 20, th.bg, depth=4, blur=4)
    face(cv, 66, panel + 34, 17, 4, th.coral_ink)
    cv.text((94, panel + 40), "Good", 17, th.text, "med", anchor="ls")

    gap = 6
    cw2 = (354 - 36 - 16 - gap * 4) / 5
    cx2 = 44
    for nm, mv in [("Great", 5), ("Good", 4), ("OK", 3), ("Low", 2), ("Rough", 1)]:
        on = mv == 4
        bx = (cx2, panel + 48, cx2 + cw2, panel + 74)
        if on:
            cv.sunken(bx, 13, th.bg, depth=2, blur=2)
        else:
            cv.raised(bx, 13, th.raised, elev=2, blur=2, shadow=.65)
        col = th.coral_ink if on else th.text2
        face(cv, cx2 + 12, panel + 61, 6, mv, col)
        cv.text((cx2 + 22, panel + 62), nm, 9.5, col, "med", anchor="lm")
        cx2 += cw2 + gap

    # ---- care hint (only shows on heavy flow / cramps)
    hy = panel + 84
    cv.raised((36, hy, 354, hy + 56), 18, "#FBE9F0", elev=3, blur=4, shadow=.6)
    cv.text((50, hy + 22), "A heavy day?", 12.5, th.coral_ink, "bold", anchor="ls")
    cv.text((50, hy + 38), "Heat, rest and water help most days.", 11, th.text2, "reg", anchor="ls")
    cv.raised((250, hy + 14, 344, hy + 42), 12, th.raised, elev=2, blur=2, shadow=.65)
    cv.text((297, hy + 28), "What helps", 11, th.coral_ink, "med", anchor="mm")

    # ---- daily wellness, compact
    wy = hy + 72
    label(wy, "DAILY WELLNESS", "OPTIONAL")
    cv.text((36, wy + 24), "Water", 12.5, th.text2, "reg", anchor="lm")
    cv.sunken((250, wy + 11, 354, wy + 37), 14, th.sunken, depth=2, blur=2)
    cv.text((276, wy + 24), "\u2212", 14, th.text2, "med", anchor="mm")
    cv.text((302, wy + 23), "6", 13, th.text, "bold", anchor="mm")
    cv.text((330, wy + 24), "+", 14, th.text2, "med", anchor="mm")

    cv.text((36, wy + 56), "Sleep", 12.5, th.text2, "reg", anchor="lm")
    cv.sunken((278, wy + 43, 354, wy + 69), 14, th.sunken, depth=2, blur=2)
    cv.text((344, wy + 56), "7.5 h", 12.5, th.text, "med", anchor="rm")

    cv.text((36, wy + 88), "Energy", 12.5, th.text2, "reg", anchor="lm")
    widths_e = [cv.tw(n, 11.5, "med") + 24 for n in ("Low", "Steady", "High")]
    ex = 354 - (sum(widths_e) + 12)
    for name, on in [("Low", False), ("Steady", True), ("High", False)]:
        wch = cv.tw(name, 11.5, "med") + 24
        if on:
            cv.sunken((ex, wy + 75, ex + wch, wy + 103), 14, th.bg, depth=2, blur=2)
        else:
            cv.raised((ex, wy + 75, ex + wch, wy + 103), 14, th.raised, elev=2, blur=2, shadow=.65)
        cv.text((ex + wch / 2, wy + 89), name, 11.5, th.coral_ink if on else th.text2, "med", anchor="mm")
        ex += wch + 6

    # ---- private note, one line
    cv.sunken((36, 716, 354, 762), 16, th.sunken, depth=3, blur=3)
    cv.text((52, 739), "Add a private note\u2026", 12, th.text3, "reg", anchor="ls")

    # ---- actions
    cv.rr((36, 782, 268, 824), 16, th.fill)
    cv.text((152, 803), "Save", 14, "#FFFFFF", "med", anchor="mm")
    cv.raised((278, 782, 354, 824), 16, th.raised, elev=2, blur=3, shadow=.7)
    cv.text((316, 803), "Clear", 13, th.text2, "med", anchor="mm")
    return cv


# ---------------------------------------------------------------- care guide
def care(dark=False):
    """The care sheet: what helps when pain or bleeding is heavy, and when to get seen."""
    th = Theme(False)
    cv = home(False)
    from PIL import Image
    scrim = Image.new("RGB", cv.img.size, (52, 54, 56))
    cv.img = Image.blend(cv.img, scrim, .5)

    items = [
        ("Heat", "A heat pad or warm shower on the lower belly often eases cramps."),
        ("Slow down", "Rest with knees bent, or lie on your side. Warmth beats pushing through."),
        ("Move gently", "A short walk or easy stretch can loosen the ache better than staying still."),
        ("Hydrate", "Water through the day; a warm drink is fine too."),
    ]
    flags = [
        "Soaking through a pad every hour for two hours",
        "Clots larger than a coin, or bleeding through clothes",
        "Dizziness, fainting or a racing heart",
        "Pain your usual measures do not touch",
        "Bleeding between periods, or after sex",
    ]

    band, gap = 58, 10
    flags_h = 52 + len(flags) * 21 + 40
    H = 92 + len(items) * (band + gap) - gap + 10 + flags_h + 16 + 44 + 24
    top = 844 - H

    cv.raised((14, top, 376, 844), 28, th.bg, elev=6, blur=10, shadow=.35)
    cv.rr((175, top + 12, 215, top + 16), 2, th.sh_dark)

    cv.text((36, top + 50), "Heavy cramp day", 22, th.text, "med", anchor="ls")
    cv.text((36, top + 70), "Comfort measures people commonly use", 11.5, th.text3, "reg", anchor="ls")
    cv.raised((324, top + 30, 358, top + 64), 17, th.raised, elev=3, blur=4, shadow=.7, shape="ellipse")
    icon(cv, "close", 341, top + 47, 13, th.text2, 1.4)

    y = top + 92
    for title, body in items:
        cv.raised((36, y, 354, y + band), 16, th.raised, elev=2, blur=3, shadow=.6)
        cv.sunken((48, y + 14, 78, y + 44), 9, th.sunken, depth=2, blur=2)
        icon(cv, "leaf", 63, y + 29, 14, th.text2, 1.3)
        cv.text((88, y + 22), title, 12.5, th.text, "bold", anchor="ls")
        for i, ln in enumerate(wrap(cv, body, 11.5, "reg", 258)[:2]):
            cv.text((88, y + 38 + i * 15), ln, 11.5, th.text2, "reg", anchor="ls")
        y += band + gap

    # red flags
    fy = y
    cv.raised((36, fy, 354, fy + flags_h), 18, "#FBEAE5", elev=3, blur=4, shadow=.6)
    cv.text((50, fy + 26), "Get seen, sooner rather than later, if you have", 11.5, "#A8412F", "bold", anchor="ls")
    for i, f in enumerate(flags):
        cv.ellipse((52, fy + 46 + i * 21 - 1, 56, fy + 46 + i * 21 + 3), "#A8412F")
        cv.text((66, fy + 49 + i * 21), f, 11, "#7A4438", "reg", anchor="ls")
    cv.text((50, fy + flags_h - 18), "Comfort information, not a diagnosis. A clinician can tell you more.",
            10, "#8A5A4E", "reg", anchor="ls")

    cv.rr((36, fy + flags_h + 16, 354, fy + flags_h + 60), 16, th.fill)
    cv.text((195, fy + flags_h + 38), "Got it", 14, "#FFFFFF", "med", anchor="mm")
    return cv


# ---------------------------------------------------------------- settings
def settings(dark=False):
    th = Theme(False)
    cv = Canvas(bg=th.bg, theme=th)
    status_bar(cv, th)
    header(cv, th, "Your space", "Profile", right="close")

    def block(y, h):
        cv.raised((22, y, 368, y + h), 22, th.raised, elev=5, blur=6, shadow=.55)

    def divider(y):
        cv.line([(40, y), (350, y)], "#E4E4E8", .9)

    def pill(y, text, x_right=350):
        tw = cv.tw(text, 9.5, "med", tracking=.8) + 1.3 * len(text)
        box = (x_right - tw - 16, y - 10, x_right, y + 6)
        cv.sunken(box, 7, th.sunken, depth=2, blur=2)
        cv.text(((box[0] + box[2]) / 2, y - 2), text, 9.5, th.text3, "med", anchor="mm", tracking=.8)

    def sw(y, on):
        cv.sunken((302, y - 14, 350, y + 14), 14, th.fill if on else th.sunken, depth=2, blur=2)
        if on:
            cv.ellipse((328, y - 11, 347, y + 8), "#FFFFFF")
        else:
            cv.ellipse((305, y - 11, 324, y + 8), th.raised)

    def srow(y, title, sub, maxw=210, right=None):
        cv.text((40, y + 22), title, 13.5, th.text, "reg", anchor="ls")
        lines = wrap(cv, sub, 11.5, "reg", maxw)[:2]
        for j, ln in enumerate(lines):
            cv.text((40, y + 39 + j * 14), ln, 11.5, th.text3, "reg", anchor="ls")
        if right:
            right(y + 24)

    # profile card
    cv.raised((22, 128, 368, 198), 22, th.raised, elev=5, blur=6, shadow=.6)
    cv.ellipse((40, 142, 96, 196), th.hotpink)
    cv.text((68, 169), "A", 19, "#FFFFFF", "med", anchor="mm")
    cv.text((112, 166), "Aanya", 15, th.text, "med", anchor="ls")
    cv.text((112, 184), "Local-only · no account", 11.5, th.text3, "reg", anchor="ls")

    # ---- preferences
    b1 = 214
    block(b1, 372)
    srow(b1 + 18, "Appearance", "Soft light, always", 170,
         right=lambda y: pill(y, "LIGHT"))
    divider(b1 + 66)
    srow(b1 + 80, "Estimated fertile window", "An estimate, not contraception", 210,
         right=lambda y: sw(y, True))
    divider(b1 + 128)
    srow(b1 + 142, "Reminders", "A discreet nudge when expected", 200,
         right=lambda y: sw(y, False))
    divider(b1 + 190)
    srow(b1 + 204, "Reduce motion", "Calmer transitions and still faces", 210,
         right=lambda y: sw(y, False))
    divider(b1 + 252)
    srow(b1 + 266, "Soft sounds", "Tiny tones on logging only", 210,
         right=lambda y: sw(y, True))
    divider(b1 + 314)
    srow(b1 + 328, "Haptics", "A short buzz per tap", 210,
         right=lambda y: sw(y, True))

    # ---- notifications detail
    b2 = 598
    block(b2, 186)
    srow(b2 + 18, "Notifications", "Off — reminders are switched off", 190,
         right=lambda y: pill(y, "OFF"))
    divider(b2 + 66)
    srow(b2 + 80, "Send a test notification", "See what a preview looks like", 210,
         right=lambda y: icon(cv, "bell", 344, y, 17, th.text3, 1.5))
    divider(b2 + 128)
    srow(b2 + 142, "What triggers one", "Day-before · evening · late-pattern", 260)
    return cv


# ---------------------------------------------------------------- editorial
def leaf(cv, x, y, length, width, angle, color):
    from PIL import Image, ImageDraw
    tile = Image.new("RGBA", (P(length * 2), P(width * 2)), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    d.ellipse([P(length * .5), P(width * .5), P(length * 1.5), P(width * 1.5)], fill=color + "FF")
    tile = tile.rotate(angle, resample=Image.BICUBIC, expand=False)
    cv.img.paste(tile, (int(P(x) - tile.width / 2), int(P(y) - tile.height / 2)), tile)


def botanical(cv, cx, cy, h):
    col = "#8E9289"
    cv.line([(cx, cy + h * .34), (cx, cy - h * .36)], col, 1.5)
    leaf(cv, cx - h * .13, cy - h * .12, h * .30, h * .115, 28, col)
    leaf(cv, cx + h * .14, cy - h * .20, h * .26, h * .10, -34, "#8E9289")
    leaf(cv, cx - h * .10, cy + h * .04, h * .24, h * .09, 22, "#7E837B")
    leaf(cv, cx + h * .09, cy + h * .12, h * .20, h * .08, -20, "#7E837B")
    leaf(cv, cx, cy - h * .40, h * .10, h * .05, 0, "#6F746C")


def torn(cv, x, y, w, h, color="#CDCEB3"):
    pts = [(0, .18), (.14, .06), (.32, .12), (.5, .02), (.68, .10), (.86, 0), (1, .14),
           (.96, .62), (.78, .78), (.58, .72), (.4, .86), (.2, .78), (.04, .88)]
    poly = [(x + px * w, y + py * h) for px, py in pts]
    d = __import__("PIL.ImageDraw", fromlist=["ImageDraw"]).Draw(cv.img)
    d.polygon([(P(a), P(b)) for a, b in poly], fill=color)


def vtext(cv, xy, s, size, color, weight="reg", tracking=1.6):
    from PIL import Image, ImageDraw
    f = font(weight, size)
    wpx = int(sum(ImageDraw.Draw(cv.img).textlength(ch, font=f) for ch in s) + tracking * S * len(s))
    tile = Image.new("RGBA", (wpx + P(4), P(size * 2)), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    x = P(2)
    for ch in s:
        d.text((x, P(size)), ch, font=f, fill=color + "FF")
        x += ImageDraw.Draw(cv.img).textlength(ch, font=f) + tracking * S
    tile = tile.rotate(90, expand=True)
    cv.img.paste(tile, (int(P(xy[0])), int(P(xy[1]))), tile)


def onb_shell(th_kind="paper"):
    cv = Canvas(bg=CREAM)
    cv.theme = Theme(False)
    # paper grain: 3.5% speckle, not a darkening blend
    from PIL import Image
    noise = Image.effect_noise(cv.img.size, 22).convert("L")
    overlay = Image.new("RGB", cv.img.size, (92, 88, 78))
    cv.img = Image.composite(overlay, cv.img, noise.point(lambda v: int(max(0, v - 156) * 0.20)))

    cv.text((24, 54), "flowra", 19, INK, "serif", anchor="ls")
    cv.ellipse((24 + cv.tw("flowra", 19, "serif") + 8, 47, 24 + cv.tw("flowra", 19, "serif") + 15, 54), HOTPINK)
    cv.text((366, 54), "SKIP", 10, INK, "med", anchor="rs", tracking=2.0)
    return cv


def onboarding1():
    cv = onb_shell()
    cx, cy, d = 195, 322, 268
    cv.ellipse((cx - d * .39, cy - d * .39, cx + d * .39, cy + d * .39), PEACH)
    cv.ring((cx, cy), d * .44, 1.0, "#3B3B3322" if False else "#CFCBBF")
    botanical(cv, cx, cy, 150)
    torn(cv, cx + 62, cy + 30, 118, 74)
    # thin paper ticks, aligned to the disc edge
    for a in (-52, 128):
        x0 = cx + math.cos(math.radians(a)) * (d * .47)
        y0 = cy + math.sin(math.radians(a)) * (d * .47)
        x1 = cx + math.cos(math.radians(a)) * (d * .55)
        y1 = cy + math.sin(math.radians(a)) * (d * .55)
        cv.line([(x0, y0), (x1, y1)], SAGE_DEEP, 1.4)

    # copy
    cv.text((28, 566), "CHAPTER ONE", 10, "#8A8A80", "med", anchor="ls", tracking=2.2)
    cv.text((28, 604), "Every body has", 32, INK, "serif", anchor="ls")
    cv.text((28, 642), "its own ", 32, INK, "serif", anchor="ls")
    cv.text((28 + cv.tw("its own ", 32, "serif") - 2, 642), "rhythm.", 32, HOTPINK, "serif_it", anchor="ls")
    cv.text((28, 686), "Flowra learns the shape of your cycle as you log it —", 13.5, "#5F5D55", "reg", anchor="ls")
    cv.text((28, 706), "no averages assumed, no numbers invented.", 13.5, "#5F5D55", "reg", anchor="ls")

    # dots
    for i in range(5):
        if i == 0:
            cv.rr((28, 762, 48, 768), 3, HOTPINK)
        else:
            cv.ellipse((56 + (i - 1) * 13, 762, 62 + (i - 1) * 13, 768), "#3B3B3322" if False else "#C9C5B9")
    # cta
    cv.rr((246, 744, 366, 792), 24, HOTPINK_FILL)
    cv.text((296, 768), "Begin", 13.5, "#FFFFFF", "med", anchor="mm")
    cv.line([(336, 762), (344, 768), (336, 774)], "#FFFFFF", 1.6)
    return cv


def onboarding5():
    cv = onb_shell()
    cx, cy, d = 195, 236, 196
    cv.ellipse((cx - d * .39, cy - d * .39, cx + d * .39, cy + d * .39), PEACH)
    cv.ring((cx, cy), d * .44, 1.0, "#CFCBBF")
    botanical(cv, cx, cy, 110)
    torn(cv, cx + 40, cy + 24, 84, 54)

    cv.text((28, 396), "ONE LAST THING", 10, "#8A8A80", "med", anchor="ls", tracking=2.2)
    cv.text((28, 432), "Set your baseline.", 29, INK, "serif", anchor="ls")
    cv.text((28, 460), "Optional — you can skip and add this later.", 12.5, "#5F5D55", "reg", anchor="ls")

    cv.text((28, 500), "LAST PERIOD STARTED", 10, "#8A8A80", "med", anchor="ls", tracking=1.8)
    cv.sunken((28, 512, 200, 558), 14, "#EFEBE2", depth=2, blur=2)
    cv.text((44, 535), "20 November 2026", 14, INK, "reg", anchor="lm")

    cv.text((212, 500), "CYCLE LENGTH", 10, "#8A8A80", "med", anchor="ls", tracking=1.8)
    cv.sunken((212, 512, 362, 558), 14, "#EFEBE2", depth=2, blur=2)
    cv.text((228, 535), "29 days", 14, INK, "reg", anchor="lm")
    icon(cv, "chev_r", 344, 535, 12, "#8A8A80", 1.3)

    cv.text((28, 580), "Used only until Flowra has two real cycles to learn from.", 11.5, "#7A776C", "reg", anchor="ls")

    cv.outline_rr((28, 606, 362, 652), 24, "#B4AF9F", 1.2)
    cv.text((195, 629), "I don't know / irregular", 13, "#4A483F", "med", anchor="mm")

    cv.rr((28, 674, 362, 726), 26, HOTPINK_FILL)
    cv.text((195, 700), "Enter Flowra", 14, "#FFFFFF", "med", anchor="mm")
    return cv


# ---------------------------------------------------------------- main
if __name__ == "__main__":
    import os
    import sys
    os.makedirs("shots", exist_ok=True)
    which = sys.argv[1:] or ["all"]
    jobs = {
        "home": ("home.png", lambda: home(False)),
        "calendar": ("calendar.png", lambda: calendar(False)),
        "insights": ("insights.png", lambda: insights(False)),
        "sheet": ("log-sheet.png", lambda: sheet(False)),
        "settings": ("settings.png", lambda: settings(False)),
        "onboarding": ("onboarding-1.png", lambda: onboarding1()),
        "onboarding5": ("onboarding-5.png", lambda: onboarding5()),
        "care": ("care.png", lambda: care()),
    }
    names = list(jobs) if which == ["all"] else which
    for n in names:
        if n not in jobs:
            print("skip", n)
            continue
        out, fn = jobs[n]
        print(n)
        fn().save("shots/" + out)
