#!/usr/bin/env python3
"""Brain Bank by KB — Play Store graphics + launcher/splash icons.

    python3 store-assets/play/build_graphics.py            # store icon + feature graphic
    python3 store-assets/play/build_graphics.py --launcher # also rewrite mobile/assets/images

Wordmark only (no crest/logo): "Brain / Bank" in DM Sans Bold, boye gold on boye black,
"by KB" underneath. Feature graphic uses the real phone screenshots in phone-screenshots/.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
FONTS = ROOT / "mobile/node_modules/@expo-google-fonts/dm-sans"
IMAGES = ROOT / "mobile/assets/images"

BLACK = (5, 5, 5)
GOLD = (255, 184, 0)
WHITE = (245, 245, 245)
MUTED = (176, 176, 180)
CREAM = (244, 241, 234)

SS = 4  # supersample factor


def font(weight, size):
    return ImageFont.truetype(str(FONTS / weight / f"DMSans_{weight}.ttf"), size)


def text_w(draw, s, f, tracking=0):
    w = draw.textlength(s, font=f)
    return w + tracking * (len(s) - 1)


def draw_tracked(draw, xy, s, f, fill, tracking=0):
    x, y = xy
    for ch in s:
        draw.text((x, y), ch, font=f, fill=fill)
        x += draw.textlength(ch, font=f) + tracking


def wordmark(size, word_color=GOLD, by_color=WHITE, scale=1.0):
    """Transparent square with the stacked wordmark centred; `scale` = share of the canvas used."""
    S = size * SS
    big = font("700Bold", int(S * 0.235 * scale))
    small = font("500Medium", int(S * 0.08 * scale))
    track = -S * 0.006 * scale
    by_track = S * 0.02 * scale
    canvas = Image.new("RGBA", (S * 2, S * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    cx = S
    b_box = d.textbbox((0, 0), "B", font=big)
    cap_h = b_box[3] - b_box[1]
    y = S // 2
    for i, s in enumerate(["Brain", "Bank"]):
        w = text_w(d, s, big, track)
        draw_tracked(d, (cx - w / 2, y - b_box[1] + i * cap_h * 1.32), s, big, word_color, track)
    base = y + cap_h * 2.32
    rule_w, rule_h = S * 0.16 * scale, max(2, S * 0.014 * scale)
    ry = base + S * 0.05 * scale
    d.rounded_rectangle((cx - rule_w / 2, ry, cx + rule_w / 2, ry + rule_h), radius=rule_h / 2, fill=word_color)
    by_box = d.textbbox((0, 0), "by KB", font=small)
    by_w = text_w(d, "by KB", small, by_track)
    draw_tracked(d, (cx - by_w / 2, ry + rule_h + S * 0.045 * scale - by_box[1]), "by KB", small, by_color, by_track)
    content = canvas.crop(canvas.getbbox())
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    im.alpha_composite(content, ((S - content.width) // 2, (S - content.height) // 2))
    return im.resize((size, size), Image.LANCZOS)


def solid(size, color):
    return Image.new("RGB", (size, size), color)


def flatten(im, bg):
    base = Image.new("RGB", im.size, bg)
    base.paste(im, mask=im.split()[-1])
    return base


def store_icon():
    icon = flatten(wordmark(512, scale=1.0), BLACK)
    icon.save(OUT / "icon-512.png", optimize=True)
    return icon


def launcher():
    IMAGES.mkdir(parents=True, exist_ok=True)
    flatten(wordmark(1024), BLACK).save(IMAGES / "icon.png", optimize=True)
    # Adaptive: foreground must sit inside the 66% safe zone of the 108dp canvas.
    wordmark(1024, scale=0.62).save(IMAGES / "android-icon-foreground.png", optimize=True)
    solid(1024, BLACK).save(IMAGES / "android-icon-background.png", optimize=True)
    mono = wordmark(1024, word_color=(255, 255, 255), by_color=(255, 255, 255), scale=0.62)
    mono.save(IMAGES / "android-icon-monochrome.png", optimize=True)
    # Android 12+ splash masks the icon to a circle (~2/3 of the canvas): keep the tile inside it.
    S = 1024 * SS
    sp = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(sp).ellipse((S * 0.18, S * 0.18, S * 0.82, S * 0.82), fill=BLACK + (255,))
    sp = sp.resize((1024, 1024), Image.LANCZOS)
    sp.alpha_composite(wordmark(1024, scale=0.5))
    sp.save(IMAGES / "splash-icon.png", optimize=True)
    flatten(wordmark(196), BLACK).save(IMAGES / "favicon.png", optimize=True)


def feature_graphic():
    W, H = 1024, 500
    S = SS
    im = Image.new("RGB", (W * S, H * S), BLACK)
    d = ImageDraw.Draw(im)
    # soft gold glow behind the phones
    glow = Image.new("L", im.size, 0)
    ImageDraw.Draw(glow).ellipse((W * S * 0.52, -H * S * 0.2, W * S * 1.15, H * S * 1.2), fill=70)
    glow = glow.filter(ImageFilter.GaussianBlur(60 * S))
    im = Image.composite(Image.new("RGB", im.size, (60, 44, 0)), im, glow)
    d = ImageDraw.Draw(im)

    x = 64 * S
    d.text((x, 92 * S), "ENGINEER WITH KB", font=font("700Bold", 17 * S), fill=GOLD)
    d.text((x, 122 * S), "Brain Bank", font=font("700Bold", 84 * S), fill=WHITE)
    d.text((x, 222 * S), "by KB", font=font("500Medium", 34 * S), fill=GOLD)
    body = font("400Regular", 23 * S)
    for i, line in enumerate(["Slides, lecture notes and past", "questions for engineering students."]):
        d.text((x, 300 * S + i * 34 * S), line, font=body, fill=MUTED)
    d.rounded_rectangle((x, 392 * S, x + 56 * S, 397 * S), radius=3 * S, fill=GOLD)

    shots = sorted((OUT / "phone-screenshots").glob("0*.png"))
    picks = [p for p in shots if "home" in p.name] + [p for p in shots if "libraries" in p.name]
    phones = []
    for p in picks[:2]:
        shot = Image.open(p).convert("RGB")
        ph = int(H * S * 0.92)
        pw = int(ph * shot.width / shot.height)
        shot = shot.resize((pw, ph), Image.LANCZOS)
        r = 34 * S
        frame = Image.new("RGBA", (pw + 16 * S, ph + 16 * S), (0, 0, 0, 0))
        ImageDraw.Draw(frame).rounded_rectangle((0, 0, frame.width - 1, frame.height - 1), radius=r + 8 * S, fill=(28, 28, 28, 255))
        mask = Image.new("L", (pw, ph), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, pw - 1, ph - 1), radius=r, fill=255)
        frame.paste(shot, (8 * S, 8 * S), mask)
        phones.append(frame)
    if phones:
        right = W * S - 40 * S
        positions = []
        if len(phones) == 2:
            positions = [(right - phones[1].width - int(phones[0].width * 0.62), int(H * S * 0.10)), (right - phones[1].width, int(H * S * 0.02))]
            phones = [phones[0], phones[1]]
        else:
            positions = [(right - phones[0].width, int(H * S * 0.04))]
        for ph, (px, py) in zip(phones, positions):
            shadow = Image.new("L", im.size, 0)
            ImageDraw.Draw(shadow).rounded_rectangle((px + 10 * S, py + 18 * S, px + ph.width + 10 * S, py + ph.height + 18 * S), radius=40 * S, fill=140)
            shadow = shadow.filter(ImageFilter.GaussianBlur(14 * S))
            im = Image.composite(Image.new("RGB", im.size, (0, 0, 0)), im, shadow)
            im.paste(ph, (px, py), ph)
    im = im.resize((W, H), Image.LANCZOS).convert("RGB")
    im.save(OUT / "feature-graphic-1024x500.png", optimize=True)


if __name__ == "__main__":
    if "--launcher" in sys.argv:
        launcher()
    store_icon()
    feature_graphic()
    print("ok")
