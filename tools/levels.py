# Makes the loudness data that moves the voice wave and the tape on phones: media/levels/<folder>/<name>.bin
# Phones play the songs without Web Audio, so that they keep playing with the screen off (see site/audio.js),
# and without Web Audio the page cannot measure the sound itself.
# Each file is a list of frames, FPS per second. Each frame is 14 bytes: loudness, bass, and 12 bands from low to high,
# on the same scale as the Web Audio analyser. FPS, BANDS, and TOP_BIN must match site/audio.js. Run by build-media.sh.
import subprocess
import sys
from pathlib import Path

import numpy as np

recordings, media = Path(sys.argv[1]), Path(sys.argv[2])
SR, FFT, FPS, BANDS, TOP_BIN = 48000, 2048, 12, 12, 182
window = np.blackman(FFT)
edges = np.linspace(2, TOP_BIN, BANDS + 1).round().astype(int)

count = 0
for song in sorted([*recordings.glob("audio/*.mp3"), *recordings.glob("demos/*.mp3")]):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", song, "-map", "0:a", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.pad(np.frombuffer(raw, np.float32), (0, FFT))
    starts = np.arange(0, len(x) - FFT, SR / FPS).astype(int)
    frames = x[starts[:, None] + np.arange(FFT)]
    rms = np.sqrt((frames ** 2).mean(axis=1))
    spectrum = np.abs(np.fft.rfft(frames * window, axis=1)) / FFT
    # The analyser shows -100 to -30 dB as 0 to 255.
    level = np.clip((20 * np.log10(spectrum + 1e-9) + 100) / 70, 0, 1) * 255
    bands = np.stack([level[:, a:b].mean(axis=1) for a, b in zip(edges[:-1], edges[1:])], axis=1)
    data = np.column_stack([np.clip(rms, 0, 1) * 255, level[:, 1:12].mean(axis=1), bands]).round().astype(np.uint8)
    out = media / "levels" / song.parent.name / f"{song.stem}.bin"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(data.tobytes())
    count += 1
print(f"levels for {count} recordings")
