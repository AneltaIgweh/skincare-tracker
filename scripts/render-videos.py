#!/usr/bin/env python3
"""Render stylized tutorial clips. No photos and no real people."""

import os
import subprocess
from PIL import Image, ImageDraw, ImageFont

W, H = 480, 432
FPS = 12
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "videos")
FONT = "/usr/share/fonts/truetype/macos/Inter-Bold.ttf"
FONT_R = "/usr/share/fonts/truetype/macos/Inter-Regular.ttf"

BG = (243, 239, 230)
INK = (28, 40, 36)
SAGE = (44, 92, 78)
SAGE_SOFT = (186, 214, 200)
CREAM = (246, 239, 228)
RED = (141, 47, 47)
RED_SOFT = (232, 186, 180)
WHITE = (255, 252, 248)
LINE = (90, 110, 100)

PRODUCTS = [
    dict(id="cleanser", name="La Roche-Posay cleanser", finish="Rinse off",
         amount="1 pump, about a small coin", kind="coin", diagram="face",
         hot=["forehead", "cheeks", "chin"], avoid=["eyes"], avoid_label="Eyes",
         motion="massage", motion_label="Massage with fingertips. Do not scrub.",
         wait=None, wait_note="On BHA nights, wait until skin is fully dry."),
    dict(id="serum", name="Eucerin Radiant Tone serum", finish="Leave on",
         amount="1 pump for face and neck", kind="pump", diagram="face",
         hot=["forehead", "cheeks", "chin", "neck"], avoid=["eyes", "lips"],
         avoid_label="Eyes and lips. Skip the chin on BHA nights.",
         motion="smooth", motion_label="Dot it on, then smooth downward.",
         wait=("Wait 1 to 2 min before cream", 2)),
    dict(id="aestura", name="Aestura cream", finish="Leave on",
         amount="An almond sized amount", kind="almond", diagram="face",
         hot=["forehead", "cheeks", "chin", "neck"], avoid=["eyes", "lips"],
         avoid_label="Eyes and lips",
         motion="pat", motion_label="Press and pat. Do not rub.",
         wait=("In the morning, wait 5 to 10 min before sunscreen", 10)),
    dict(id="sunscreen", name="Beauty of Joseon sunscreen", finish="Leave on",
         amount="Two finger lengths", kind="fingers", diagram="face",
         hot=["forehead", "cheeks", "chin", "neck", "ears"], avoid=["eyes"],
         avoid_label="Eyes",
         motion="pat", motion_label="Dot, then pat. Do not rub it on.",
         wait=None, wait_note="Reapply every 2 hours outdoors."),
    dict(id="lipday", name="INGU SPF lip balm", finish="Leave on",
         amount="A thin coat", kind="thin", diagram="lips",
         hot=["lips"], avoid=[], avoid_label="Lips only. No scrubs.",
         motion="glide", motion_label="Glide from edge to edge.",
         wait=None, wait_note="Reapply after meals and every 2 hours outside."),
    dict(id="lipnight", name="Laneige lip mask", finish="Leave on",
         amount="A generous layer", kind="layer", diagram="lips",
         hot=["lips"], avoid=[], avoid_label="Use the spatula, not fingers.",
         motion="glide", motion_label="Spread a generous layer for sleep.",
         wait=None, wait_note="Leave it on overnight."),
    dict(id="bha", name="Paula's Choice BHA", finish="Leave on",
         amount="A damp cotton round", kind="round", diagram="face",
         hot=["chin"], avoid=["eyes", "lips"], avoid_label="Eyes, lips, and a finger width from the mouth",
         motion="swipe", motion_label="One gentle swipe on the chin and jaw. Do not scrub.",
         wait=("Wait 5 to 10 min before cream", 10)),
    dict(id="sawash", name="CeraVe SA wash", finish="Rinse off",
         amount="1 to 2 pumps per leg", kind="pump", diagram="body",
         hot=["thighs", "chest"], avoid=["tattoo", "scars", "face"],
         avoid_label="Face, tattoo arm, and scars",
         motion="lather", motion_label="Lather, leave 1 to 2 min, then rinse.",
         wait=("Leave on 1 to 2 min, then rinse", 2)),
    dict(id="amlactin", name="AmLactin", finish="Leave on",
         amount="1 teaspoon per leg", kind="tsp", diagram="body",
         hot=["thighs", "shins"], avoid=["tattoo", "scars", "face", "chest"],
         avoid_label="Face, tattoo arm, scars, and chest",
         motion="smooth", motion_label="Smooth a thin layer down the legs.",
         wait=None, wait_note="Sunscreen on legs if they will see the sun."),
    dict(id="body", name="Eucerin body cream", finish="Leave on",
         amount="A cherry sized amount per area", kind="cherry", diagram="body",
         hot=["chest", "abdomen", "thighs"], avoid=["tattoo", "scars"],
         avoid_label="Tattoo arm and on top of scars",
         motion="smooth", motion_label="Smooth around scars, not on them.",
         wait=("Let it absorb 1 to 2 min before dressing", 2)),
    dict(id="scar", name="ScarAway scar gel", finish="Leave on",
         amount="A tiny bead on each scar", kind="bead", diagram="body",
         hot=["scars"], avoid=["tattoo", "thighs"], avoid_label="No lotion under the gel",
         motion="coat", motion_label="A thin coat on the scar only. Let it dry.",
         wait=("Let it dry 4 to 5 min", 5)),
    dict(id="tattoo", name="Tattoo arm moisturizer", finish="Leave on",
         amount="A thin layer", kind="thin", diagram="body",
         hot=["tattoo"], avoid=["scars"], avoid_label="No acids on the tattoo arm",
         motion="smooth", motion_label="Smooth plain lotion down the tattoo arm.",
         wait=None, wait_note="Add sunscreen when the arm will see the sun."),
    dict(id="plain", name="Plain moisturizer", finish="Leave on",
         amount="A thin layer", kind="thin", diagram="body",
         hot=["thighs", "shins"], avoid=["scars", "tattoo"],
         avoid_label="Not under the scar gel. Not a substitute for sunscreen.",
         motion="smooth", motion_label="Smooth over skin that is skipping acids.",
         wait=None, wait_note="Use this on legs the day you shave."),
    dict(id="differin", name="Differin gel", finish="Leave on",
         amount="A pea sized amount", kind="pea", diagram="face",
         hot=["forehead", "cheeks", "chin"], avoid=["eyes", "lips"],
         avoid_label="Eyes, nostrils, lips, and mouth corners",
         motion="smooth", motion_label="Thin layer on dry skin. Not on BHA nights.",
         wait=None, wait_note="Sunscreen the next morning is required."),
]


def font(path, size):
    return ImageFont.truetype(path, size)


F_TITLE = font(FONT, 28)
F_SUB = font(FONT_R, 22)
F_CAP = font(FONT, 20)
F_SMALL = font(FONT_R, 18)
F_BIG = font(FONT, 64)


def wrap(text, fnt, width):
    lines, cur = [], ""
    for word in text.split():
        trial = (cur + " " + word).strip()
        if fnt.getlength(trial) <= width:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines[:3]


def caption(img, text):
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 332, W, H], fill=SAGE)
    y = 344
    for line in wrap(text, F_CAP, W - 36):
        draw.text((18, y), line, font=F_CAP, fill=WHITE)
        y += 26


def scene_at(t):
    marks = [("title", 3.0), ("amount", 6.2), ("apply", 12.4), ("avoid", 16.0), ("wait", 20.0)]
    prev = 0.0
    for name, end in marks:
        if t < end:
            return name, (t - prev) / (end - prev)
        prev = end
    return "wait", 1


def ease(p):
    p = max(0.0, min(1.0, p))
    return p * p * (3 - 2 * p)


def draw_face(base, hot, avoid, flash):
    d = ImageDraw.Draw(base)
    d.ellipse([150, 70, 330, 300], fill=CREAM, outline=SAGE, width=3)
    d.rounded_rectangle([214, 250, 266, 320], radius=16, fill=CREAM, outline=SAGE, width=3)
    zones = {
        "forehead": ("ellipse", [185, 95, 295, 145]),
        "cheeks": ("pair", [165, 155, 215, 205], [265, 155, 315, 205]),
        "chin": ("round", [200, 230, 280, 275]),
        "neck": ("ellipse", [214, 268, 266, 315]),
        "ears": ("pair", [128, 150, 158, 210], [322, 150, 352, 210]),
        "eyes": ("pair", [190, 145, 220, 168], [260, 145, 290, 168]),
        "lips": ("ellipse", [220, 205, 260, 225]),
    }
    for name, shape in zones.items():
        on = name in hot or (flash and name in avoid)
        if not on and name not in avoid:
            continue
        color = RED if (flash and name in avoid) else (SAGE_SOFT if name in hot else None)
        if color is None:
            continue
        kind = shape[0]
        boxes = shape[1:]
        for box in boxes:
            if kind == "ellipse":
                d.ellipse(box, fill=color)
            elif kind == "round":
                d.rounded_rectangle(box, radius=16, fill=color)
            elif kind == "pair":
                d.ellipse(box, fill=color)


def draw_body(base, hot, avoid, flash):
    d = ImageDraw.Draw(base)
    d.ellipse([214, 36, 266, 88], fill=CREAM, outline=SAGE, width=3)
    d.rounded_rectangle([196, 90, 284, 190], radius=18, fill=CREAM, outline=SAGE, width=3)
    d.rounded_rectangle([150, 100, 184, 200], radius=14, fill=CREAM, outline=SAGE, width=3)
    d.rounded_rectangle([296, 100, 330, 200], radius=14, fill=CREAM, outline=SAGE, width=3)
    d.rounded_rectangle([196, 190, 236, 270], radius=12, fill=CREAM, outline=SAGE, width=3)
    d.rounded_rectangle([244, 190, 284, 270], radius=12, fill=CREAM, outline=SAGE, width=3)
    d.rounded_rectangle([204, 268, 232, 325], radius=10, fill=CREAM, outline=SAGE, width=3)
    d.rounded_rectangle([248, 268, 276, 325], radius=10, fill=CREAM, outline=SAGE, width=3)
    zones = {
        "tattoo": [154, 108, 180, 190],
        "chest": [206, 100, 274, 145],
        "abdomen": [210, 148, 270, 186],
        "thighs": None,
        "shins": None,
        "scars": None,
        "face": [220, 48, 260, 80],
    }
    def fill_box(box, color):
        d.rounded_rectangle(box, radius=8, fill=color)

    active = set(hot) | (set(avoid) if flash else set())
    for name in active:
        color = RED if (flash and name in avoid) else SAGE_SOFT
        if name == "thighs":
            fill_box([200, 196, 232, 260], color)
            fill_box([248, 196, 280, 260], color)
        elif name == "shins":
            fill_box([206, 274, 230, 318], color)
            fill_box([250, 274, 274, 318], color)
        elif name == "scars":
            d.line([224, 156, 250, 156], fill=color, width=4)
            d.line([220, 166, 256, 166], fill=color, width=4)
            d.line([228, 176, 248, 176], fill=color, width=4)
        elif name in zones and zones[name]:
            fill_box(zones[name], color)


def draw_lips(base, flash):
    d = ImageDraw.Draw(base)
    d.ellipse([120, 90, 360, 250], fill=CREAM, outline=SAGE, width=3)
    color = RED if flash else SAGE_SOFT
    d.polygon([(150, 170), (240, 130), (330, 170), (240, 210)], fill=color, outline=SAGE)


def draw_amount(d, kind, p):
    p = ease(p)
    cx, cy = 240, 170
    if kind == "fingers":
        for i in range(2):
            h = int(120 * p)
            x = 200 + i * 36
            d.rounded_rectangle([x, cy + 40 - h, x + 24, cy + 40], radius=8, fill=SAGE)
        return
    if kind == "thin":
        d.rounded_rectangle([140, cy - 6, 140 + int(200 * p), cy + 8], radius=6, fill=SAGE)
        return
    if kind == "layer":
        d.rounded_rectangle([150, cy - int(16 * p), 330, cy + int(16 * p)], radius=12, fill=SAGE)
        return
    if kind == "almond":
        r = int(46 * p)
        d.ellipse([cx - r - 10, cy - int(r * 0.7), cx + r + 10, cy + int(r * 0.7)], fill=SAGE)
        return
    if kind == "round":
        r = int(54 * p)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=SAGE, width=6)
        return
    if kind == "pea" or kind == "bead":
        r = int((16 if kind == "pea" else 10) * max(p, 0.2))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SAGE)
        return
    r = int((28 if kind == "coin" else 24 if kind == "cherry" else 22) * max(p, 0.15))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SAGE)
    if kind == "pump":
        d.rectangle([cx - 6, cy - r - int(24 * p), cx + 6, cy - r + 4], fill=SAGE)


def hand_pos(diagram, motion, p):
    p = max(0.0, min(1.0, p))
    if diagram == "lips" or motion == "glide":
        return 160 + 160 * p, 170
    if diagram == "body":
        if motion == "lather":
            ang = p * 6.2
            return 216 + 18 * __import__("math").cos(ang), 230 + 14 * __import__("math").sin(ang)
        if motion == "coat":
            return 240, 150 + 10 * (1 if p > 0.5 else 0)
        # smooth down the legs, then the other leg
        if p < 0.5:
            return 216, 190 + 140 * (p / 0.5)
        return 264, 190 + 140 * ((p - 0.5) / 0.5)
    # face
    if motion == "swipe":
        return 170 + 140 * min(1, p * 1.15), 250
    if motion == "massage":
        ang = p * 8
        return 190 + 22 * __import__("math").cos(ang), 185 + 16 * __import__("math").sin(ang)
    if motion == "pat":
        spots = [(190, 150), (190, 190), (290, 150), (290, 190), (240, 250)]
        i = min(len(spots) - 1, int(p * len(spots)))
        return spots[i]
    # smooth downward strokes
    if p < 0.5:
        return 190, 120 + 160 * (p / 0.5)
    return 290, 120 + 160 * ((p - 0.5) / 0.5)


def draw_hand(d, x, y):
    x, y = int(x), int(y)
    d.rounded_rectangle([x - 16, y - 6, x + 16, y + 18], radius=8, fill=SAGE)
    for dx in (-10, 0, 10):
        d.rounded_rectangle([x + dx - 4, y - 24, x + dx + 4, y], radius=4, fill=SAGE)


def frame(spec, t):
    name, p = scene_at(t)
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    flash = name == "avoid" and int(p * 8) % 2 == 0
    if name == "title":
        d.text((24, 120), spec["finish"], font=F_SUB, fill=SAGE)
        y = 160
        for line in wrap(spec["name"], F_TITLE, W - 48):
            d.text((24, y), line, font=F_TITLE, fill=INK)
            y += 36
        caption(img, spec["finish"] + ". " + spec["name"])
    elif name == "amount":
        draw_amount(d, spec["kind"], p)
        caption(img, "Amount: " + spec["amount"])
    elif name == "apply":
        if spec["diagram"] == "face":
            draw_face(img, spec["hot"], spec["avoid"], False)
        elif spec["diagram"] == "body":
            draw_body(img, spec["hot"], spec["avoid"], False)
        else:
            draw_lips(img, False)
        x, y = hand_pos(spec["diagram"], spec["motion"], ease(p))
        draw_hand(ImageDraw.Draw(img), x, y)
        caption(img, spec["motion_label"])
    elif name == "avoid":
        if spec["diagram"] == "face":
            draw_face(img, spec["hot"], spec["avoid"], flash)
        elif spec["diagram"] == "body":
            draw_body(img, spec["hot"], spec["avoid"], flash)
        else:
            draw_lips(img, flash)
        caption(img, "Keep off: " + spec["avoid_label"])
    else:
        wait = spec["wait"]
        if wait:
            label, top = wait
            # sped up countdown of the real minute count
            remaining = top - int(p * (top + 1))
            if remaining < 0:
                remaining = 0
            d.ellipse([170, 70, 310, 210], outline=SAGE, width=8)
            d.text((240, 110), str(remaining), font=F_BIG, fill=INK, anchor="mm")
            caption(img, label)
        else:
            y = 130
            for line in wrap(spec["wait_note"], F_TITLE, W - 48):
                d.text((24, y), line, font=F_TITLE, fill=INK)
                y += 36
            caption(img, spec["wait_note"])
    # progress
    ImageDraw.Draw(img).rectangle([0, H - 6, int(W * min(1, t / 20.0)), H], fill=WHITE)
    return img


def render(spec):
    os.makedirs(OUT, exist_ok=True)
    mp4 = os.path.join(OUT, spec["id"] + ".mp4")
    jpg = os.path.join(OUT, spec["id"] + ".jpg")
    total = int(20 * FPS)
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H), "-r", str(FPS),
        "-i", "-",
        "-an",
        "-c:v", "libx264", "-profile:v", "main", "-level", "3.1",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-crf", "30", "-preset", "veryfast", "-tune", "animation",
        mp4,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    poster = None
    for i in range(total):
        t = i / FPS
        img = frame(spec, t)
        if abs(t - 8.0) < 0.05:
            poster = img.copy()
        proc.stdin.write(img.tobytes())
    proc.stdin.close()
    code = proc.wait()
    if code != 0:
        raise SystemExit("ffmpeg failed for " + spec["id"])
    if poster is None:
        poster = frame(spec, 8)
    poster.save(jpg, quality=82, optimize=True)
    size = os.path.getsize(mp4)
    print("%s %d KB" % (spec["id"], size // 1024))
    if size > 1_500_000:
        raise SystemExit(spec["id"] + " is over 1.5 MB")


if __name__ == "__main__":
    for spec in PRODUCTS:
        render(spec)
