"""Draws docs/pipeline.svg.

Run from the repo root:  python docs/pipeline.py
Colours mean the same in all my repos: blue is input, grey is processing,
orange is the model or decision rule, green is output.
"""
import json
from html import escape
from pathlib import Path

DOCS = Path(__file__).resolve().parent
FONT = "Helvetica, Arial, sans-serif"
INK, QUIET, LINE = "#1f2328", "#57606a", "#6e7781"
FILL = {"input": "#dce9f9", "process": "#eceef1", "model": "#fde4cd", "output": "#d8efdd", "plain": "#ffffff"}
EDGE = {"input": "#2f6fbf", "process": "#6e7781", "model": "#c9621a", "output": "#2b8a4b", "plain": "#afb8c1"}


class Figure:
    def __init__(self, width, height):
        self.width, self.height, self.parts = width, height, []

    def box(self, x, y, w, h, kind, title=None, lines=(), dashed=False, top=None, sheets=0):
        """A block. Text is centred unless [top] gives the first baseline."""
        dash = ' stroke-dasharray="6 4"' if dashed else ""
        for i in range(sheets, -1, -1):
            self.parts.append(f'<rect class="box" x="{x + 5 * i}" y="{y - 5 * i}" width="{w}" height="{h}" rx="6" '
                              f'fill="{FILL[kind]}" stroke="{EDGE[kind]}" stroke-width="1.4"{dash}/>')
        rows = ([(title, 15.5, 700, INK)] if title else []) + [(s, 14, 400, INK) for s in lines]
        baseline = top if top is not None else y + h / 2 - (len(rows) - 1) * 9.5 + 5
        for text, size, weight, colour in rows:
            self.text(text, x + w / 2, baseline, size, weight, colour)
            baseline += 19

    def text(self, s, x, y, size=14, weight=400, colour=INK, anchor="middle"):
        self.parts.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" font-weight="{weight}" '
                          f'fill="{colour}" text-anchor="{anchor}">{escape(s)}</text>')

    def arrow(self, *points, dashed=False):
        dash = ' stroke-dasharray="6 4"' if dashed else ""
        path = "L".join(f"{x:.1f} {y:.1f}" for x, y in points)
        self.parts.append(f'<path d="M{path}" fill="none" stroke="{LINE}" stroke-width="1.4"{dash} marker-end="url(#tip)"/>')

    def frame(self, x, y, w, h):
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#ffffff" stroke="#d0d7de"/>')

    def curve(self, values, x, y, w, h, colour, lo=None, hi=None, width=1.6, dash=None, start=0, count=None):
        """A small line plot. None leaves a gap."""
        known = [v for v in values if v is not None]
        lo, hi = min(known) if lo is None else lo, max(known) if hi is None else hi
        last = (count or len(values)) - 1
        runs, run = [], []
        for i, v in enumerate(values):
            if v is None:
                runs.append(run)
                run = []
            else:
                run.append(f"{x + (start + i) / last * w:.1f} {y + h - (v - lo) / (hi - lo) * h:.1f}")
        style = f' stroke-dasharray="{dash}"' if dash else ""
        for r in runs + [run]:
            if len(r) > 1:
                self.parts.append(f'<path d="M{"L".join(r)}" fill="none" stroke="{colour}" stroke-width="{width}" '
                                  f'stroke-linejoin="round"{style}/>')

    def stages(self, *names):
        for name, x in names:
            self.text(name, x, 24, 14, 700, QUIET)

    def legend(self, *names, y=None):
        y, x = y or self.height - 16, 16
        for kind, name in names:
            dash = ' stroke-dasharray="4 3"' if kind == "training" else ""
            fill, edge = (FILL["plain"], LINE) if kind == "training" else (FILL[kind], EDGE[kind])
            self.parts.append(f'<rect x="{x}" y="{y - 11}" width="20" height="13" rx="3" fill="{fill}" stroke="{edge}"{dash}/>')
            self.text(name, x + 27, y, 13.5, 400, QUIET, "start")
            x += 27 + len(name) * 7 + 26

    def save(self, title, description):
        body = "\n".join(self.parts)
        (DOCS / "pipeline.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.width} {self.height}" '
            f'width="{self.width}" height="{self.height}" role="img" font-family="{FONT}">\n'
            f"<title>{escape(title)}</title>\n<desc>{escape(description)}</desc>\n"
            '<defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">'
            f'<path d="M0 0.8L7.4 4L0 7.2z" fill="{LINE}"/></marker></defs>\n'
            f'<rect width="{self.width}" height="{self.height}" fill="#ffffff"/>\n{body}\n</svg>\n',
            encoding="utf-8", newline="\n")


def main():
    sample = json.loads((DOCS / "pipeline-sample.json").read_text(encoding="utf-8"))
    soil, light = sample["field1"], sample["field2"]
    blue, green, grey = EDGE["input"], EDGE["output"], "#afb8c1"

    f = Figure(960, 420)
    f.stages(("Input", 96), ("On the device", 286), ("Data feed", 470), ("Web page", 640), ("Output", 853))

    f.parts.append(f'<rect x="8" y="36" width="380" height="236" rx="8" fill="none" stroke="{grey}"/>')
    f.text("Original hardware, firmware not in this repo", 198, 262, 13.5, 400, QUIET)
    for y, name, part, values in ((46, "Soil moisture", "FC-28 probe", soil), (148, "Light", "LDR", light)):
        f.box(18, y, 156, 94, "input", name, (part,), top=y + 20)
        f.frame(28, y + 48, 136, 38)
        f.curve(values, 32, y + 51, 128, 32, blue, 0, 100)
        f.arrow((174, y + 47), (194, y + 47))
    f.box(196, 46, 180, 196, "model", "ESP32", ("reads both sensors,", "sets two flags"), top=70)
    f.box(208, 122, 156, 106, "plain", "Warning logic", ("too much light?", "overwatered?", "1 or 0 for each"))
    f.arrow((376, 144), (404, 144))

    f.box(406, 46, 128, 196, "process", "ThingSpeak", ("field1  soil, %", "field2  light, %", "field3  light flag", "field4  water flag", "last 20 entries", "20 × 4"))
    f.box(196, 294, 180, 62, "input", "Demo mode", ("simulator.js, 20 × 4",))
    f.arrow((376, 325), (556, 325), (556, 196), (572, 196))
    f.arrow((534, 144), (572, 144))

    f.box(574, 46, 132, 58, "process", "Clean", ("missing = gap",))
    f.box(574, 126, 132, 88, "process", "Split", ("readings, last flags", "and new entries"))
    f.box(574, 236, 132, 78, "process", "Count", ("each overwatering", "once"))
    f.arrow((640, 126), (640, 106))
    f.arrow((640, 214), (640, 234))

    f.box(746, 40, 198, 122, "output", "Two charts", top=60)
    f.frame(756, 70, 178, 64)
    f.curve(soil, 762, 74, 166, 56, green, 0, 100, width=2)
    f.curve(light, 762, 74, 166, 56, "#8c959f", 0, 100, width=2)
    f.parts.append(f'<path d="M770 148h16" stroke="{green}" stroke-width="2.4"/><path d="M850 148h16" stroke="#8c959f" stroke-width="2.4"/>')
    f.text("Soil", 792, 153, 13, 400, INK, "start")
    f.text("Light", 872, 153, 13, 400, INK, "start")
    f.arrow((706, 75), (744, 75))
    f.box(746, 180, 198, 56, "output", "Warning", ("too much light or water",))
    f.arrow((706, 170), (726, 170), (726, 208), (744, 208))
    f.box(746, 254, 198, 60, "output", "Water and CO\u2082", ("1 litre assumed each time",))
    f.arrow((706, 284), (744, 284))

    f.legend(("input", "Input"), ("process", "Processing"), ("model", "Decision rule"), ("output", "Output"))
    f.text("All pictures show simulated data", 944, 404, 13.5, 400, QUIET, "end")
    f.save("Sensor pipeline", "A soil probe and a light sensor feed an ESP32, which sets two warning flags and uploads four "
           "fields to ThingSpeak. The web page reads the last 20 entries and shows charts, a warning and a water estimate. "
           "In demo mode a simulator replaces the hardware.")


if __name__ == "__main__":
    main()
