"""Records the spoken combo messages into src/view/voices. Only the clips go in the game, never the speech model.

    pip install kokoro-onnx numpy
    python tools/voices.py kokoro-v1.0.onnx voices-v1.0.bin

Needs ffmpeg. Both files are at https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
The model is Kokoro 82M (Apache 2.0). Each clip has to be shorter than its message is on screen, 1.5 seconds.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

# Two voices mixed for a soft, breathy one, how much of each, and played back a little lower.
VOICE = {'af_nicole': 0.45, 'af_heart': 0.55}
PITCH = 0.95
OUT = Path(__file__).parent.parent / 'src/view/voices'
# A full stop sounds softer than an exclamation mark.
# File name (as `voiceFile` in src/view/sound.ts makes it): what to say, how fast, and whether it is spelled in phonemes.
LINES = {
    'sweet': ('Sweet.', 0.8, False),
    'cute-move': ('Cute move.', 0.8, False),
    'hey-you': ('Hey, you.', 0.8, False),
    'well-hello': ('Well, hello.', 0.8, False),
    'charming': ('Charming.', 0.8, False),
    'so-smooth': ('So smooth.', 0.8, False),
    'heart-flutter': ('Heart flutter.', 0.8, False),
    'total-crush': ('Total crush.', 0.8, False),
    'smitten': ('smˈɪtən.', 0.8, True),
    'mwah': ('mwˈæ.', 0.8, True),
    'what-a-kiss': ('What a kiss.', 0.8, False),
    'swoon': ('Swoon.', 0.8, False),
    'swept-away': ('Swept away.', 0.8, False),
    'head-over-heels': ('Head over heels.', 0.8, False),
    'love-at-first-swipe': ('Love at first swipe.', 0.88, False),
    'irresistible': ('Irresistible.', 0.8, False),
}


def tidy(x: np.ndarray, rate: int) -> np.ndarray:
    """Cuts the silence off both ends and makes every clip equally loud."""
    level = np.convolve(np.abs(x), np.ones(240) / 240, 'same')
    loud = np.where(level > 0.02 * level.max())[0]
    x = x[max(0, loud[0] - 240) : loud[-1] + 960].copy()
    x[:120] *= np.linspace(0, 1, 120)
    x[-720:] *= np.linspace(1, 0, 720)
    frames = np.sqrt(np.convolve(x**2, np.ones(1200) / 1200, 'same'))
    x *= 0.2 / np.sqrt((frames[frames > 0.2 * frames.max()] ** 2).mean())
    return np.tanh(x) * min(1, 0.95 / np.abs(np.tanh(x)).max())


if __name__ == '__main__':
    model = Kokoro(sys.argv[1], sys.argv[2])
    style = sum(share * model.get_voice_style(name) for name, share in VOICE.items())
    OUT.mkdir(exist_ok=True)
    for name, (text, speed, phonemes) in LINES.items():
        clip, rate = model.create(text, voice=style, speed=speed / PITCH, lang='en-us', is_phonemes=phonemes)
        clip = np.interp(np.arange(0, len(clip) - 1, PITCH), np.arange(len(clip)), clip)
        clip = tidy(clip, rate)
        # MP3, because every browser and phone can play it.
        command = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-b:a', '56k', '-map_metadata', '-1', str(OUT / f'{name}.mp3')]
        subprocess.run(command, input=clip.astype('<f4').tobytes(), check=True)
        print(f'{name}: {len(clip) / rate:.2f}s')
