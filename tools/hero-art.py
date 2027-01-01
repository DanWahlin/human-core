# Makes the hero art: the head and the cassette, with edges that fade to transparent over the wide scene behind them.
#   media/hero-full.webp, media/hero-bare.webp  with and without the tape (bare is for the opening animation)
#   media/hero-full-small.webp, ...             for phones and tablets
# The fade is part of the picture, because a CSS mask has to be worked out again for every frame that moves.
# Run by build-media.sh.
import sys

import cv2
import numpy as np

full, bare, out = sys.argv[1:4]
SIZES = {"": 2000, "-small": 1200}
# Where the fade starts and ends, from each edge. It ends before the head and the voice wave.
LEFT, RIGHT, TOP, BOTTOM = 0.14, 0.22, 0.12, 0.08

for name, src in (("full", full), ("bare", bare)):
    art = cv2.imread(src, cv2.IMREAD_COLOR)
    for suffix, n in SIZES.items():
        x = (np.arange(n) + 0.5) / n
        edge = lambda a, b: np.clip(np.minimum(x / a, (1 - x) / b), 0, 1)
        alpha = edge(TOP, BOTTOM)[:, None] * edge(LEFT, RIGHT)[None]
        picture = np.dstack([cv2.resize(art, (n, n), interpolation=cv2.INTER_AREA), np.round(alpha * 255).astype(np.uint8)])
        cv2.imwrite(f"{out}/hero-{name}{suffix}.webp", picture, [cv2.IMWRITE_WEBP_QUALITY, 88])
