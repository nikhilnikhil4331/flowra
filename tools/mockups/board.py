#!/usr/bin/env python3
"""Compose the individual renders into one overview board."""
from PIL import Image, ImageDraw, ImageFont
import os

SHOTS = [
    ("onboarding-1.png", "Onboarding"),
    ("onboarding-5.png", "Baseline"),
    ("home.png", "Today"),
    ("calendar.png", "Calendar"),
    ("log-sheet.png", "Log sheet"),
    ("insights.png", "Insights"),
    ("settings.png", "Profile"),
    ("home-dark.png", "Today · dark"),
]

W = 390                      # thumb width (2x)
GAP = 34
COLS = 4
PAD = 56
LABEL_H = 54

tiles = []
for name, label in SHOTS:
    path = os.path.join("shots", name)
    im = Image.open(path).convert("RGB")
    im = im.resize((W, int(im.height * W / im.width)), Image.LANCZOS)
    tiles.append((im, label))

rows = (len(tiles) + COLS - 1) // COLS
tw, th = tiles[0][0].size
board_w = PAD * 2 + COLS * W + (COLS - 1) * GAP
board_h = PAD * 2 + 96 + rows * (th + LABEL_H) + (rows - 1) * GAP

bg = (232, 231, 226)
board = Image.new("RGB", (board_w, board_h), bg)
d = ImageDraw.Draw(board)

serif = ImageFont.truetype("/tmp/fonts/Fraunces-Medium.ttf", 44)
sans = ImageFont.truetype("/tmp/fonts/Inter-Regular.ttf", 20)
sans_b = ImageFont.truetype("/tmp/fonts/Inter-Medium.ttf", 20)

d.text((PAD, PAD + 6), "Flowra 2.0", font=serif, fill=(59, 59, 51))
sub = "Neumorphic cycle tracker · renders built from the app's own tokens (390 × 844)"
d.text((PAD, PAD + 60), sub, font=sans, fill=(110, 108, 98))

y = PAD + 110
for r in range(rows):
    for c in range(COLS):
        i = r * COLS + c
        if i >= len(tiles):
            break
        im, label = tiles[i]
        x = PAD + c * (W + GAP)
        # soft plate
        plate = Image.new("RGB", (im.width + 16, im.height + 16), (224, 223, 217))
        board.paste(plate, (x - 8, y - 8))
        board.paste(im, (x, y))
        d.text((x, y + im.height + 14), label, font=sans_b, fill=(59, 59, 51))
    y += th + LABEL_H + GAP

board.save("shots/flowra-ui-board.png", optimize=True)
print("shots/flowra-ui-board.png", board.size)
