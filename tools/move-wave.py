# Moves the voice wave in the cover art up, so that it leaves the opening of the mouth and not the lower lip.
# Only the dark backdrop around the wave stretches; the face does not change. Run by build-media.sh, before the other tools.
# Positions are fractions of the square art. MOUTH in site/visuals.js must have the same height as TO.
import sys

import cv2
import numpy as np

path = sys.argv[1]
FROM, TO = 0.4985, 0.486
# The wave moves as one piece inside the first pair; the move fades to nothing at the second.
ROWS, ROWS_END = (0.45, 0.53), (0.39, 0.59)
RIGHT, RIGHT_END = 0.314, 0.321  # the lips start here
# The faint end of the wave that touches the lower lip. It is painted out, because it would bend as the rest moves.
TAIL = (0.3115, 0.3235, 0.4945, 0.5025)  # u0, u1, v0, v1

art = cv2.imread(path, cv2.IMREAD_COLOR)
n = art.shape[0]
u0, u1, v0, v1 = (round(x * n) for x in TAIL)
down = np.linspace(0, 1, v1 - v0)[:, None, None]
art[v0:v1, u0:u1] = np.round(art[v0 - 3:v0, u0:u1].mean(0) * (1 - down) + art[v1:v1 + 3, u0:u1].mean(0) * down)
at = (np.arange(n, dtype=np.float32) + 0.5) / n
smooth = lambda x: x * x * (3 - 2 * x)
rows = smooth(np.interp(at, [ROWS_END[0], ROWS[0], ROWS[1], ROWS_END[1]], [0, 1, 1, 0]))
columns = smooth(np.interp(at, [RIGHT, RIGHT_END], [1, 0]))
u, v = np.meshgrid(np.arange(n, dtype=np.float32), np.arange(n, dtype=np.float32))
move = (FROM - TO) * n * rows[:, None] * columns[None]
cv2.imwrite(path, cv2.remap(art, u, (v + move).astype(np.float32), cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 95])
