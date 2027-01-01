# Makes the wide hero backdrop: the wall and the table of the square cover art, continued past all four sides.
#   media/scene.webp        for desktop
#   media/scene-small.webp  for phones and tablets
# It uses the art without the tape (cover-art-notape.jpg), so in the middle it matches the art laid over it.
# The light is continued smoothly from the edges of the art, and the surface detail is rebuilt from strips
# of its left and right sides. Run by build-media.sh.
# Positions are fractions of the square art. SCENE in site/visuals.js must match U0, U1, V0, and V1.
import sys

import cv2
import numpy as np

src, out_large, out_small = sys.argv[1:4]

U0, U1, V0, V1 = -1.7, 2.7, -0.3, 1.6
PX = 900                    # pixels per art width
SMALL_PX = 560
NIGHT = (15, 7, 4)          # the page background (blue, green, red); the far ends fade to it
ENDS = 0.08                 # only a very wide and short window can show them
SIDES = ((0.0, 0.29), (0.72, 1.0))  # parts of the art with no cassette, for the surface detail
STRIP, OVERLAP = 0.15, 0.06
TABLE = 0.8                 # where the wall meets the table
WAVE = (0.4, 0.62)          # the voice wave was painted out here, so the light on the left skips it
HOLD = 0.13                 # the art darkens toward its sides; the light past them continues from this far inside
FAR = 0.72                  # light left at the far left and right
TABLE_LIFT = 1.08           # a little more light on the table at the sides, so it reads as one surface
FLOOR_DROP = 2.2            # how fast the light falls off on the table below the art
NEAR = 3.4                  # the table below the art is close to the viewer, so its detail is this much larger
GRAIN = 0.9
rng = np.random.default_rng(7)

art = cv2.resize(cv2.imread(src, cv2.IMREAD_COLOR), (PX, PX), interpolation=cv2.INTER_AREA).astype(np.float32)
W, H = round((U1 - U0) * PX), round((V1 - V0) * PX)
left, top = round(-U0 * PX), round(-V0 * PX)
u = (np.arange(W) + 0.5) / PX + U0
v = (np.arange(H) + 0.5) / PX + V0

light = cv2.GaussianBlur(art, (0, 0), 0.02 * PX, borderType=cv2.BORDER_REPLICATE)
detail = np.clip(((art + 3) / (light + 3)).mean(axis=2), 0.55, 1.7)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# Surface detail across a width: strips joined along the path where they differ least. Each strip keeps its height
# in the picture, but its width and direction vary, and strips from places used recently are avoided.
def quilt(width):
    n, o = round(STRIP * PX), round(OVERLAP * PX)
    recent = []

    def strip():
        a, b = SIDES[rng.integers(len(SIDES))]
        scale = rng.uniform(0.75, 1.5)
        w = STRIP / scale
        at = rng.uniform(a, b - w)
        part = detail[:, round(at * PX):round((at + w) * PX)]
        part = cv2.resize(part, (n, PX), interpolation=cv2.INTER_CUBIC)
        shift = rng.integers(-round(0.012 * PX), round(0.012 * PX) + 1)
        part = cv2.warpAffine(part, np.float32([[1, 0, 0], [0, 1, shift]]), (n, PX), borderMode=cv2.BORDER_REFLECT)
        return at + w / 2, part[:, ::-1] if rng.random() < 0.5 else part

    out = np.ones((PX, width + n), np.float32)
    out[:, :n] = strip()[1]
    x = n - o
    while x < width:
        def misfit(c):
            near = sum(max(0, 1 - abs(c[0] - r) / 0.12) for r in recent[-4:])
            return ((out[:, x:x + o] - c[1][:, :o]) ** 2).mean() * (1 + near)
        at, s = min((strip() for _ in range(8)), key=misfit)
        recent.append(at)
        cost = cv2.GaussianBlur((out[:, x:x + o] - s[:, :o]) ** 2, (0, 0), 2)
        for r in range(1, PX):
            prev = np.pad(cost[r - 1], 1, constant_values=np.inf)
            cost[r] += np.minimum(np.minimum(prev[:-2], prev[1:-1]), prev[2:])
        cut = np.zeros(PX, int)
        cut[-1] = cost[-1].argmin()
        for r in range(PX - 2, -1, -1):
            a = max(0, cut[r + 1] - 1)
            cut[r] = a + cost[r, a:cut[r + 1] + 2].argmin()
        k = np.clip((np.arange(o)[None] - cut[:, None]) / 12 + 0.5, 0, 1)
        out[:, x:x + o] = out[:, x:x + o] * (1 - k) + s[:, :o] * k
        out[:, x + o:x + n] = s[:, o:]
        x += n - o
    return out[:, :width]


wide = quilt(W)
close = quilt(round(W / NEAR) + 2)

# The light: the art's own in the middle, then held from just inside each side and slowly dimmed.
hold = round(HOLD * PX)
rows_v = (np.arange(PX) + 0.5) / PX


def row(x):
    r = light[:, x - 20:x + 20].mean(axis=1)
    if x < PX / 2:
        a, b = (round(w * PX) for w in WAVE)
        r[a:b] = r[a] + (r[b] - r[a]) * np.linspace(0, 1, b - a)[:, None]
    wall = cv2.GaussianBlur(r[:, None], (0, 0), sigmaX=1, sigmaY=0.05 * PX, borderType=cv2.BORDER_REPLICATE)
    table = cv2.GaussianBlur(r[:, None], (0, 0), sigmaX=1, sigmaY=0.012 * PX, borderType=cv2.BORDER_REPLICATE)
    t = smooth(rows_v, TABLE - 0.1, TABLE - 0.02)[:, None, None]
    lift = 1 + (TABLE_LIFT - 1) * smooth(rows_v, TABLE - 0.01, TABLE + 0.05)[:, None, None]
    return (wall * (1 - t) + table * t) * lift


sides = np.where((u < 0.5)[None, :, None], row(hold), row(PX - hold))
away = np.maximum(np.maximum(HOLD - u, u - (1 - HOLD)), 0) / (U1 - 1 + HOLD)
sides = sides * (1 - (1 - FAR) * smooth(away, 0, 1))[None, :, None]
inside = np.zeros((PX, W, 3), np.float32)
inside[:, left:left + PX] = light
k = (smooth(u, 0.0, 0.3) * (1 - smooth(u, 0.7, 1.0)))[None, :, None]
lit = inside * k + sides * (1 - k)

# Above the art the wall keeps its colour. Below it the light falls off toward the viewer.
rows = np.clip(np.arange(H) - top, 0, PX - 1)
below = np.maximum(v - 1, 0)
scene_light = lit[rows]
soft = cv2.GaussianBlur(scene_light, (0, 0), 0.05 * PX)
b = smooth(v, 0.97, 1.12)[:, None, None]
scene_light = (scene_light * (1 - b) + soft * b) * np.exp(-FLOOR_DROP * below)[:, None, None]
mirrored = np.where(rows > 0, rows, np.clip(top - np.arange(H), 0, PX - 1))
scene_detail = wide[mirrored]
# Close to the viewer: the same surface, larger, softer, and fainter.
start = TABLE + 0.01
yy = np.clip((start + np.maximum(v - 0.96, 0) / NEAR) * PX, 0, PX - 1).astype(np.float32)
xx = (np.arange(W) / NEAR).astype(np.float32)
front = cv2.remap(close, np.tile(xx, (H, 1)), np.tile(yy[:, None], (1, W)), cv2.INTER_CUBIC)
front = 1 + (cv2.GaussianBlur(front, (0, 0), 2.5) - 1) * 0.8
f = smooth(v, 0.95, 1.06)[:, None]
scene_detail = scene_detail * (1 - f) + front * f
scene = (scene_light + 3) * scene_detail[..., None] - 3

# The art itself in the middle, unchanged except where it meets the rest.
full = np.zeros_like(scene)
full[top:top + PX, left:left + PX] = art
m = (smooth(u, 0.0, 0.3) * (1 - smooth(u, 0.7, 1.0)))[None] * (smooth(v, 0.0, 0.1) * (1 - smooth(v, 0.93, 1.0)))[:, None]
scene = scene * (1 - m[..., None]) + full * m[..., None]

# Fine grain keeps the dark gradients from showing bands.
scene += rng.normal(0, GRAIN, (H, W, 1))
ends = np.clip(np.minimum(np.arange(W), W - 1 - np.arange(W)) / (ENDS * W), 0, 1)[None, :, None]
scene = np.clip(scene * ends + np.float32(NIGHT) * (1 - ends), 0, 255)
cv2.imwrite(out_large, np.round(scene).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 94])
small = cv2.resize(scene, (round((U1 - U0) * SMALL_PX), round((V1 - V0) * SMALL_PX)), interpolation=cv2.INTER_AREA)
cv2.imwrite(out_small, np.round(small).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 94])
print(f"scene {W}x{H}")
