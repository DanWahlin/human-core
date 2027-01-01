# Makes the two images for the hero intro, where the tape flies out of the cassette and forms the head:
#   .build/cover-art-notape.jpg  the cover art with the head tape and the voice wave painted out
#   media/tape-map.png          for each pixel, when it appears during the intro (0 = from the start, 255 = last)
# The tape is revealed from both reels to the top of the head, then the voice wave leaves the mouth.
# Run by build-media.sh. Positions are fractions of the square art, measured from album-cover-art-no-text.png.
import sys

import cv2
import numpy as np
from scipy import ndimage
from skimage.graph import MCP_Geometric

src, out_notape, out_map = sys.argv[1:4]

N = 1200                    # map resolution
THRESHOLD = 35              # luminance that separates the lit tape from the dark backdrop
CLOSE = 25                  # px at N; wider than the tape, much narrower than the head
MIN_PIECE = 0.0005          # smallest piece of tape, as a share of the image
BRIDGE = 61                 # px at N; widest gap the path may cross between pieces
CASSETTE_TOP = 0.735        # below this line everything belongs to the cassette and shows from the start
HUB_V = 0.797               # where the two strands go into the reel hubs
STRANDS = (((0.735, 0.434, 0.450), (0.80, 0.434, 0.450)), ((0.735, 0.578, 0.597), (0.80, 0.570, 0.584)))
WAVE = (0.08, 0.315, 0.45, 0.54)  # u0, u1, v0, v1 of the voice wave in front of the mouth
HALO = 0.02                # glow around the tape that appears and disappears with it
TAPE_END, WAVE_START = 0.84, 0.87

art = cv2.imread(src, cv2.IMREAD_COLOR)
small = cv2.resize(art, (N, N), interpolation=cv2.INTER_AREA)
lum = small.mean(axis=2)
v, u = np.mgrid[0:N, 0:N] / N

lit = lum > THRESHOLD
in_wave = (u >= WAVE[0]) & (u < WAVE[1]) & (v >= WAVE[2]) & (v < WAVE[3])
# Low on the neck only the edges of the tape catch the light, so close the gap between them.
closed = cv2.morphologyEx(lit.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (CLOSE, CLOSE))) > 0
labels, _ = ndimage.label(closed & (v < CASSETTE_TOP) & ~in_wave, np.ones((3, 3)))
sizes = np.bincount(labels.ravel())
sizes[0] = 0
# The loop breaks into a few pieces where the tape turns edge-on; small specks are dust and smoke.
tape = np.isin(labels, np.nonzero(sizes > MIN_PIECE * N * N)[0])
wave = lit & in_wave

# Inside the clear cassette the tape is not brighter than the plastic, so each strand is drawn as a
# straight band from the top of the cassette to its hub. Each strand is (v, u_left, u_right) at two heights.
stub = np.zeros((N, N), bool)
for (v0, l0, r0), (v1, l1, r1) in STRANDS:
    for y in range(int((CASSETTE_TOP - 0.004) * N), int(HUB_V * N)):
        k = (y / N - v0) / (v1 - v0)
        stub[y, int((l0 + k * (l1 - l0)) * N) - 5:int((r0 + k * (r1 - r0)) * N) + 6] = True
tape |= stub

# Distance along the tape from where it leaves the cassette. The path may cross the small gaps
# between the pieces, so both strands reach the top of the head at the same moment.
starts = np.argwhere(stub & (v >= HUB_V - 2 / N))
bridge = cv2.dilate(tape.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (BRIDGE, BRIDGE))) > 0
costs = np.where(tape, 1.0, np.where(bridge, 1.5, np.inf))
dist, _ = MCP_Geometric(costs).find_costs(starts)
dist = np.where(tape, dist, 0)
order = np.zeros((N, N))
order[tape] = 0.02 + (TAPE_END - 0.02) * dist[tape] / dist[tape].max()
order[wave] = WAVE_START + (1 - WAVE_START) * (WAVE[1] - u[wave]) / (WAVE[1] - WAVE[0])

# Spread each value to the glow around it, so the glow follows the tape.
# Dim bits of tape in the gaps between the pieces are painted out with the tape.
core = tape | wave | (bridge & (lum > THRESHOLD * 0.8) & (v < CASSETTE_TOP - 0.05) & ~in_wave)
# The area stays above the cassette, so painting it out cannot pull the cassette's light upward.
area = (ndimage.distance_transform_edt(~core) <= HALO * N) & (v < CASSETTE_TOP)
_, (iy, ix) = ndimage.distance_transform_edt(~(tape | wave), return_indices=True)
order = np.where(area | stub, order[iy, ix], 0)
cv2.imwrite(out_map, np.round(order * 255).astype(np.uint8))

size = art.shape[0]
# The strands inside the cassette are narrow and cross the plastic's detail, so they get only a light blur.
mask = cv2.resize(stub.astype(np.uint8) * 255, (size, size), interpolation=cv2.INTER_NEAREST)
notape = cv2.inpaint(art, mask, 5, cv2.INPAINT_TELEA)
blurred = cv2.GaussianBlur(notape, (0, 0), size / 800)
soft = cv2.GaussianBlur(mask, (0, 0), size / 1200)[..., None] / 255.0
notape = (notape * (1 - soft) + blurred * soft).astype(np.uint8)
# Then paint out the tape and its glow above the cassette at full resolution.
mask = cv2.resize(area.astype(np.uint8) * 255, (size, size), interpolation=cv2.INTER_NEAREST)
mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
notape = cv2.inpaint(notape, mask, 9, cv2.INPAINT_TELEA)
# Inpainting leaves faint streaks; a blur inside the painted area keeps it as smooth as the backdrop.
blurred = cv2.GaussianBlur(notape, (0, 0), size / 150)
soft = cv2.GaussianBlur(mask, (0, 0), size / 400)[..., None] / 255.0
notape = (notape * (1 - soft) + blurred * soft).astype(np.uint8)
cv2.imwrite(out_notape, notape, [cv2.IMWRITE_JPEG_QUALITY, 82])
print(f"tape pixels {tape.sum()}, wave pixels {wave.sum()}, tape length {dist[tape].max():.0f} px at {N}")
