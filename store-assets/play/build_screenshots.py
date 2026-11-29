#!/usr/bin/env python3
"""Brain Bank by KB — Play Store phone screenshots (marketing style, 1080x1920 RGB PNG).

    python3 store-assets/play/build_screenshots.py

Inputs:  screen-sources/NN-name.png — real app captures from an Android emulator
         (1080x1920, 420 dpi, Expo Go + live Supabase catalog, guest session,
         system status bar in demo mode: 9:41, Wi-Fi, full battery).
Outputs: phone-screenshots/NN-name-1080x1920.png — gold-on-black brand background,
         short headline, and the real screen inside a Pixel-style frame.
Needs mobile/node_modules for the DM Sans fonts.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
SRC = HERE / "screen-sources"
OUT = HERE / "phone-screenshots"
FONTS = ROOT / "mobile/node_modules/@expo-google-fonts/dm-sans"

BLACK = (5, 5, 5)
GOLD = (255, 184, 0)
WHITE = (245, 245, 245)

W, H = 1080, 1920
SS = 2

SHOTS = [
    ("01-home", "ENGINEER WITH KB", ["Find what to", "study, fast"]),
    ("02-libraries", "BRAIN BANK BY KB", ["A library for", "every programme"]),
    ("03-course-materials", "BRAIN BANK BY KB", ["Slides and notes,", "sorted by course"]),
    ("04-sign-up", "BRAIN BANK BY KB", ["Free to browse.", "Sign up to save."]),
]


def font(weight, size):
    return ImageFont.truetype(str(FONTS / weight / f"DMSans_{weight}.ttf"), size)


def background():
    im = Image.new("RGB", (W * SS, H * SS), BLACK)
    glow = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(glow)
    d.ellipse((W * SS * 0.05, H * SS * 0.30, W * SS * 0.95, H * SS * 1.02), fill=90)
    glow = glow.filter(ImageFilter.GaussianBlur(120 * SS))
    return Image.composite(Image.new("RGB", im.size, (74, 54, 0)), im, glow)


def phone(shot):
    """Pixel-style phone: dark bezel, rounded screen, punch-hole camera, side keys."""
    bezel = 16
    screen_h = 1420
    screen_w = round(screen_h * 9 / 16)
    pw, ph = screen_w + bezel * 2, screen_h + bezel * 2
    key = 8  # side-key protrusion
    S = SS
    canvas = Image.new("RGBA", ((pw + key * 2) * S, ph * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    ox = key * S
    outer_r, screen_r = 78 * S, 62 * S
    # side keys (right: power + volume, as on Pixel)
    d.rounded_rectangle((ox + pw * S - 2, 330 * S, ox + pw * S + key * S, 440 * S), radius=4 * S, fill=(44, 44, 46, 255))
    d.rounded_rectangle((ox + pw * S - 2, 500 * S, ox + pw * S + key * S, 720 * S), radius=4 * S, fill=(44, 44, 46, 255))
    # body
    d.rounded_rectangle((ox, 0, ox + pw * S - 1, ph * S - 1), radius=outer_r, fill=(58, 58, 60, 255))
    d.rounded_rectangle((ox + 3 * S, 3 * S, ox + pw * S - 4 * S, ph * S - 4 * S), radius=outer_r - 3 * S, fill=(12, 12, 13, 255))
    # screen
    sw, sh = screen_w * S, screen_h * S
    scr = shot.convert("RGB").resize((sw, sh), Image.LANCZOS)
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw - 1, sh - 1), radius=screen_r, fill=255)
    canvas.paste(scr, (ox + bezel * S, bezel * S), mask)
    # punch-hole camera, centred in the status bar
    cx, cy, r = ox + pw * S // 2, (bezel + 22) * S, 11 * S
    d.ellipse((cx - r - 2 * S, cy - r - 2 * S, cx + r + 2 * S, cy + r + 2 * S), fill=(10, 10, 12, 255))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(0, 0, 0, 255))
    d.ellipse((cx - r * 0.45, cy - r * 0.45, cx + r * 0.45, cy + r * 0.45), fill=(22, 24, 34, 255))
    return canvas


def build(name, eyebrow, lines):
    im = background()
    d = ImageDraw.Draw(im)
    x = 84 * SS
    d.text((x, 96 * SS), eyebrow, font=font("700Bold", 28 * SS), fill=GOLD)
    head = font("700Bold", 92 * SS)
    y = 140 * SS
    for line in lines:
        d.text((x, y), line, font=head, fill=WHITE)
        y += 104 * SS
    d.rounded_rectangle((x, y + 26 * SS, x + 72 * SS, y + 32 * SS), radius=3 * SS, fill=GOLD)

    ph = phone(Image.open(SRC / f"{name}.png"))
    px = (W * SS - ph.width) // 2
    py = H * SS - ph.height - 56 * SS
    shadow = Image.new("L", im.size, 0)
    ImageDraw.Draw(shadow).rounded_rectangle((px + 20 * SS, py + 28 * SS, px + ph.width - 20 * SS, py + ph.height + 20 * SS), radius=80 * SS, fill=200)
    shadow = shadow.filter(ImageFilter.GaussianBlur(30 * SS))
    im = Image.composite(Image.new("RGB", im.size, (0, 0, 0)), im, shadow)
    im.paste(ph, (px, py), ph)
    im = im.resize((W, H), Image.LANCZOS).convert("RGB")
    OUT.mkdir(exist_ok=True)
    im.save(OUT / f"{name}-{W}x{H}.png", optimize=True)


if __name__ == "__main__":
    for spec in SHOTS:
        build(*spec)
    print("ok")
