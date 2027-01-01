"""Step 1: says the lines of lib/acharya-lines.json in the Acharya's voice. Needs a Mac with Apple silicon, and downloads 5.4 GB the first time.
In that file, "plain" is the answer the site makes from its facts, "text" is what the chat shows, and "say" is the same as it is spoken.
uv run --with mlx-audio scripts/acharya-voice/record.py /tmp/acharya 11 [part of the text]
Another number gives another take."""
import json, sys, wave
from pathlib import Path
import mlx.core as mx, numpy as np
from mlx_audio.tts.utils import load_model

VOICE = "Akshat"
out, take, only = Path(sys.argv[1]), int(sys.argv[2]), "".join(sys.argv[3:])
model = load_model("maya-research/maya2-native")
out.mkdir(parents=True, exist_ok=True)
for i, line in enumerate(json.loads((Path(__file__).parent / "../../lib/acharya-lines.json").read_text())):
    if only not in line["text"]: continue
    mx.random.seed(take)
    parts = list(model.generate(line["say"], voice=VOICE, lang_code="hi"))
    sound = np.clip(np.concatenate([np.array(p.audio) for p in parts]), -1, 1)
    with wave.open(str(out / f"{i}.wav"), "wb") as file:
        file.setparams((1, 2, parts[0].sample_rate, 0, "NONE", ""))
        file.writeframes((sound * 32767).astype("<i2").tobytes())
    print(i, f"{len(sound) / parts[0].sample_rate:.1f} s", line["text"][:60], flush=True)
