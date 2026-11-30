"""Render the original FORGE movement diagrams. Requires Pillow and FFmpeg."""

from math import cos, pi
from pathlib import Path
from subprocess import Popen

from PIL import Image, ImageDraw, ImageFont

SIZE = (800, 450)
FPS = 24
FRAMES = FPS * 5
OUTPUT = Path(__file__).resolve().parent.parent / "public" / "forge-demos"
BASE = "#22252c"
ACTIVE = "#ef632c"
MUTED = "#a3aebc"

MOVEMENTS = {
    "bench-press": {
        "title": "Barbell bench press", "muscles": "Chest, triceps", "cue": "Lower to the chest, then press up.",
        "start": [(548, 278), (468, 278), (618, 322), (637, 365), (416, 270), (468, 192), (475, 118)],
        "end": [(548, 278), (468, 278), (618, 322), (637, 365), (416, 270), (516, 277), (492, 216)],
        "active": [0, 4, 5], "equipment": "bench",
    },
    "back-squat": {
        "title": "Barbell back squat", "muscles": "Quads, glutes", "cue": "Lower under control and keep your whole foot grounded.",
        "start": [(584, 192), (603, 146), (607, 302), (604, 375), (582, 118), (600, 170), (568, 120)],
        "end": [(520, 281), (556, 231), (619, 288), (604, 375), (595, 214), (591, 260), (556, 204)],
        "active": [1, 2], "equipment": "shoulders",
    },
    "deadlift": {
        "title": "Barbell deadlift", "muscles": "Glutes, hamstrings, back", "cue": "Push the floor away and keep the bar close.",
        "start": [(574, 213), (581, 135), (596, 293), (600, 375), (585, 100), (588, 199), (606, 265)],
        "end": [(525, 263), (599, 245), (605, 298), (600, 375), (632, 218), (614, 295), (622, 345)],
        "active": [0, 1], "equipment": "barbell",
    },
    "push-up": {
        "title": "Push-up", "muscles": "Chest, triceps", "cue": "Lower your chest and keep your torso in one line.",
        "start": [(508, 263), (628, 212), (461, 308), (402, 357), (663, 203), (635, 288), (635, 365)],
        "end": [(503, 308), (620, 319), (451, 328), (400, 357), (656, 322), (594, 371), (635, 365)],
        "active": [0, 4, 5], "equipment": None,
    },
}

BONES = [(0, 1), (0, 2), (2, 3), (1, 4), (1, 5), (5, 6)]
FONT = ImageFont.load_default(size=22)
HEADING = ImageFont.load_default(size=36)
CAPTION = ImageFont.load_default(size=17)


def diagram(move, phase):
    pose = [
        tuple(round(a + (b - a) * phase) for a, b in zip(start, end))
        for start, end in zip(move["start"], move["end"])
    ]
    image = Image.new("RGB", SIZE, "#f3f2ef")
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((23, 23, 777, 427), radius=24, fill="#ffffff")
    draw.line((370, 380, 748, 380), fill=MUTED, width=3)
    draw.text((57, 73), "FORGE MOVEMENT GUIDE", font=CAPTION, fill="#634037")
    draw.text((57, 120), move["title"], font=HEADING, fill=BASE)
    draw.text((57, 190), move["muscles"], font=FONT, fill="#8e3420")
    for index, line in enumerate(_wrap(move["cue"], 33)):
        draw.text((57, 242 + index * 27), line, font=CAPTION, fill=BASE)
    draw.text((57, 365), "Highlighted main muscles", font=CAPTION, fill="#634037")
    equipment = move["equipment"]
    if equipment == "bench":
        draw.rounded_rectangle((398, 296, 570, 310), radius=7, fill=MUTED)
        draw.line((453, 308, 453, 371), fill=MUTED, width=8)
        draw.line((546, 308, 546, 371), fill=MUTED, width=8)
    for index, (start, end) in enumerate(BONES):
        if end == 4:
            continue
        draw.line((pose[start], pose[end]), fill=ACTIVE if index in move["active"] else BASE,
                  width=29 if index == 0 else 17)
    for x, y in pose[:4] + pose[5:]:
        draw.ellipse((x-7, y-7, x+7, y+7), fill=BASE)
    x, y = pose[4]
    draw.ellipse((x-16, y-21, x+16, y+21), fill=BASE)
    if equipment:
        x, y = pose[6]
        draw.line((x-35, y, x+35, y), fill="#535e6b", width=5)
        radius = 35 if equipment == "barbell" else 12
        draw.ellipse((x-radius, y-radius, x+radius, y+radius), outline="#535e6b", width=4)
    return image


def _wrap(copy, width):
    from textwrap import wrap
    return wrap(copy, width)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for slug, move in MOVEMENTS.items():
        diagram(move, 0).save(OUTPUT / (slug + ".webp"), quality=82)
        command = ["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format", "rgb24",
                   "-video_size", f"{SIZE[0]}x{SIZE[1]}", "-framerate", str(FPS), "-i", "pipe:0",
                   "-c:v", "libx264", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                   str(OUTPUT / (slug + ".mp4"))]
        with Popen(command, stdin=-1) as encoder:
            for frame in range(FRAMES):
                phase = (1 - cos(2 * pi * frame / (FRAMES - 1))) / 2
                encoder.stdin.write(diagram(move, phase).tobytes())
            encoder.stdin.close()
            if encoder.wait() != 0:
                raise RuntimeError("Failed to encode " + slug)


if __name__ == "__main__":
    main()
