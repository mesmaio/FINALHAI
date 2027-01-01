"""Step 2: finds when each word is said, and writes public/assets/voice. Read what it prints: it is what a listener hears.
Downloads 1.6 GB the first time, and needs ffmpeg.
uv run --with mlx-audio scripts/acharya-voice/publish.py /tmp/acharya"""
import difflib, json, re, subprocess, sys, unicodedata
from pathlib import Path
from mlx_audio.stt.utils import load_model

here, takes = Path(__file__).parent, Path(sys.argv[1])
site = here / "../../public/assets/voice"


def key_of(text):  # the same as keyOf in components/acharya-voice.ts
    n = 0x811C9DC5
    for c in text: n = (n ^ ord(c)) * 0x01000193 & 0xFFFFFFFF
    key = ""
    while n: n, d = divmod(n, 36); key = "0123456789abcdefghijklmnopqrstuvwxyz"[d] + key
    return key


def sound(word):
    """Hindi letters in Roman ones, by their Unicode names, so that both scripts can be compared."""
    out = ""
    for c in unicodedata.normalize("NFC", word.lower()):
        name = unicodedata.name(c, "")
        if "VOWEL SIGN" in name or "VIRAMA" in name: out = out.removesuffix("a")
        if "VIRAMA" in name: continue
        out += {"ANUSVARA": "n", "CANDRABINDU": "n"}.get(name.split()[-1], name.split()[-1].lower()) if name.startswith("DEVANAGARI") and "DANDA" not in name and "NUKTA" not in name else c
    return re.sub(r"(.)\1+", r"\1", re.sub(r"[^a-z0-9]", "", out).removesuffix("a"))


def marks_of(text, heard):
    """[letters, ms, letters, ms, ...]: words that sound as they are written give the times, the rest lie between them."""
    written = [(sound(m[0]), m.start(), m.end()) for m in re.finditer(r"\S+", text)]
    heard = [(sound(h["word"]), h["start"], h["end"]) for h in heard]
    alike = lambda a, b: r if a and b and (r := difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()) > .55 else -1
    best = [[(0, None)] * (len(heard) + 1) for _ in range(len(written) + 1)]
    for i in range(1, len(written) + 1):
        for j in range(1, len(heard) + 1):
            best[i][j] = max((best[i - 1][j][0], (i - 1, j, False)), (best[i][j - 1][0], (i, j - 1, False)),
                             (best[i - 1][j - 1][0] + alike(written[i - 1][0], heard[j - 1][0]), (i - 1, j - 1, True)), key=lambda x: x[0])
    pairs, i, j = [], len(written), len(heard)
    while i and j:
        i, j, match = best[i][j][1]
        if match: pairs.append((i, j))
    marks = [(0, round(heard[0][1] * 1000))]
    for i, j in reversed(pairs):
        for letters, time in (written[i][1], heard[j][1]), (written[i][2], heard[j][2]):
            if letters > marks[-1][0] and time * 1000 > marks[-1][1] + 1: marks.append((letters, round(time * 1000)))
    end = max(round(heard[-1][2] * 1000) + 150, marks[-1][1] + 1)
    if marks[-1][0] == len(text): marks.pop()
    return [n for mark in [*marks, (len(text), end)] for n in mark], len(pairs) / len(written)


if __name__ == "__main__":
    model = load_model(sys.argv[2] if len(sys.argv) > 2 else "mlx-community/whisper-large-v3-turbo-asr-fp16")
    site.mkdir(parents=True, exist_ok=True)
    texts = [line["text"] for line in json.loads((here / "../../lib/acharya-lines.json").read_text())]
    lines = json.loads((site / "lines.json").read_text()) if (site / "lines.json").exists() else {}
    for i, text in enumerate(texts):
        take, key = takes / f"{i}.wav", key_of(text)
        if not take.exists(): continue
        heard = model.generate(str(take), word_timestamps=True, language="hi")
        lines[key], matched = marks_of(text, [word for part in heard.segments for word in part["words"]])
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", take, "-af", "loudnorm=I=-18:TP=-2", "-ar", "24000", "-b:a", "64k", site / f"{key}.mp3"], check=True)
        print(i, f"{matched:.0%}", heard.text.strip(), flush=True)
    used = {key_of(text) for text in texts}
    (site / "lines.json").write_text(json.dumps({key: lines[key] for key in lines if key in used}, separators=(",", ":")))
    for file in site.glob("*.mp3"):
        if file.stem not in used: file.unlink()
