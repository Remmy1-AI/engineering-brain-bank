#!/usr/bin/env python3
"""Brain Bank by KB — Play Store phone screenshots (1080x1920 RGB PNG, no alpha).

    python3 store-assets/play/build_screenshots.py

Layout, frame geometry and proportions match the Docket set (Remmy1-AI/study-hub
store-assets/play/build_screenshots.py): slim tall Pixel-style phone, 360x800 dp
screen (20:9), centred headline above, gold-on-black brand background.

Inputs:  screen-sources/NN-name.png — real app captures from an Android emulator at
         360x800 dp (1080x2400, 480 dpi, 3 px/dp): Expo Go + live Supabase catalog,
         guest session. Nothing is stretched; capture and frame share one aspect.
Outputs: phone-screenshots/NN-name-1080x1920.png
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
BLACK_GLOW = (74, 54, 0)
WHITE = (245, 245, 245)
GOLD = (255, 184, 0)
SANS = str(FONTS / "500Medium/DMSans_500Medium.ttf")
HEAD = str(FONTS / "700Bold/DMSans_700Bold.ttf")

W, H = 1080, 1920
S = 3  # capture scale (px per dp)
SCREEN_DP = (360, 800)
STATUS_PX, NAV_DP = 128, 24  # emulator status-bar inset is 128 px; gesture-nav strip is 24 dp

SCREENS = [
    ("01-home", ["Find what to", "study, fast"]),
    ("02-libraries", ["A library for", "every programme"]),
    ("03-course-materials", ["Slides and notes,", "sorted by course"]),
    ("04-sign-up", ["Free to browse.", "Sign up to save."]),
]

# Expo Go's floating dev-tools button, present on the first launch only.
# Painted over with the flat screen background (it overlaps no app content).
DEV_BUTTON = {"04-sign-up": (860, 160, 1040, 340)}


def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def android_screen(name):
    """360x800 dp screen: status bar + app content + gesture nav, edge to edge."""
    cap = Image.open(SRC / f"{name}.png").convert("RGB")
    w, h = SCREEN_DP[0] * S, SCREEN_DP[1] * S
    assert cap.size == (w, h), cap.size
    sb, nb = STATUS_PX, NAV_DP * S
    img = cap.copy()
    d = ImageDraw.Draw(img)
    if name in DEV_BUTTON:
        x0, y0, x1, y1 = DEV_BUTTON[name]
        d.rectangle((x0, y0, x1, y1), fill=cap.getpixel((x0 - 4, y0 - 4)))
    top_c = cap.getpixel((4, 4))
    bot_c = cap.getpixel((4, h - nb - 6))
    d.rectangle((0, 0, w, sb), fill=top_c)
    d.rectangle((0, h - nb, w, h), fill=bot_c)
    fg = (255, 255, 255) if lum(top_c) < 140 else (28, 28, 28)

    cy = sb // 2
    d.text((22 * S, cy), "9:41", font=ImageFont.truetype(SANS, 13 * S), fill=fg, anchor="lm")
    bx = w - 20 * S
    bw, bh = 22 * S, 11 * S
    d.rounded_rectangle((bx - bw, cy - bh // 2, bx, cy + bh // 2), radius=3 * S, outline=fg, width=int(1.4 * S))
    pad = int(2.2 * S)
    d.rounded_rectangle((bx - bw + pad, cy - bh // 2 + pad, bx - bw + pad + int(bw - 2 * pad), cy + bh // 2 - pad), radius=S, fill=fg)
    d.rectangle((bx + S, cy - 2 * S, bx + 2 * S, cy + 2 * S), fill=fg)
    sx = bx - bw - 10 * S
    d.polygon([(sx - 14 * S, cy + 6 * S), (sx, cy + 6 * S), (sx, cy - 7 * S)], fill=fg)
    wx = sx - 14 * S - 10 * S
    for r in (14, 9, 4):
        d.arc((wx - r * S, cy + 7 * S - r * S, wx + r * S, cy + 7 * S + r * S), 225, 315, fill=fg, width=int(1.8 * S))
    d.ellipse((wx - S, cy + 5 * S, wx + S, cy + 7 * S), fill=fg)
    ph = 7 * S
    d.ellipse((w // 2 - ph, cy - ph, w // 2 + ph, cy + ph), fill=(8, 8, 10))
    pill_c = (28, 28, 28) if lum(bot_c) >= 140 else (255, 255, 255)
    d.rounded_rectangle((w // 2 - 54 * S // 2, h - nb // 2 - S, w // 2 + 54 * S // 2, h - nb // 2 + S), radius=S, fill=pill_c)
    return img


def phone(screen, screen_w):
    """Pixel-style phone: dark aluminium frame, rounded display, side buttons."""
    k = 2  # supersample
    sw = screen_w * k
    sh = round(sw * SCREEN_DP[1] / SCREEN_DP[0])
    bez = 15 * k
    ow, oh = sw + 2 * bez, sh + 2 * bez
    pad = 12 * k
    layer = Image.new("RGBA", (ow + 2 * pad, oh + 2 * pad), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r_out = 92 * k
    for y0, y1 in ((0.20, 0.30), (0.34, 0.50)):
        d.rounded_rectangle((pad + ow - 2 * k, pad + oh * y0, pad + ow + 5 * k, pad + oh * y1), radius=3 * k, fill=(58, 58, 62))
    d.rounded_rectangle((pad, pad, pad + ow, pad + oh), radius=r_out, fill=(34, 34, 37))
    d.rounded_rectangle((pad + 2 * k, pad + 2 * k, pad + ow - 2 * k, pad + oh - 2 * k), radius=r_out - 2 * k, outline=(74, 74, 80), width=2 * k)
    scr = screen.resize((sw, sh), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw, sh), radius=r_out - bez, fill=255)
    layer.paste(scr, (pad + bez, pad + bez), mask)
    return layer.resize((layer.width // k, layer.height // k), Image.LANCZOS)


def background():
    bg = Image.new("RGB", (W, H), BLACK)
    glow = Image.new("RGB", (W, H), BLACK_GLOW)
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).ellipse((-300, 1000, 1380, 2600), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(160))
    return Image.composite(glow, bg, m)


def build(name, lines):
    bg = background()
    d = ImageDraw.Draw(bg)
    font = ImageFont.truetype(HEAD, 68)
    y = 110
    for line in lines:
        d.text((W // 2, y), line, font=font, fill=WHITE, anchor="mt")
        y += 88
    d.rounded_rectangle((W // 2 - 70, y + 14, W // 2 + 70, y + 22), radius=4, fill=GOLD)
    ph = phone(android_screen(name), 652)
    px = (W - ph.width) // 2
    py = H - ph.height - 40
    shadow = Image.new("RGBA", bg.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((px + 12, py + 24, px + ph.width - 12, py + ph.height + 12), radius=90, fill=(0, 0, 0, 110))
    shadow = shadow.filter(ImageFilter.GaussianBlur(26))
    bg = Image.alpha_composite(bg.convert("RGBA"), shadow)
    bg.alpha_composite(ph, (px, py))
    final = bg.convert("RGB")
    assert final.size == (W, H)
    final.save(OUT / f"{name}-{W}x{H}.png", optimize=True)
    print(name, final.size, "phone y", py, "-", py + ph.height, "headline end", y + 22)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob("*.png"):
        old.unlink()
    for args in SCREENS:
        build(*args)
