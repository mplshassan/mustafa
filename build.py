#!/usr/bin/env python3
"""Rebuild the résumé page from source/resume.pdf.  Usage: python3 build.py"""
import html, pathlib, re, shutil, sys
import pdfplumber

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "source" / "resume.pdf"
OUT = "Mustafa_Hassan_Resume.pdf"
SECTIONS = {"education": "Education", "experience": "Experience", "work experience": "Experience",
            "skills": "Skills", "technical skills": "Skills", "organizations": "Organizations",
            "leadership": "Organizations", "activities": "Organizations", "projects": None}
MONTH = r"(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+)?20\d\d"
DATE = re.compile(rf"\s*((?:Expected\s+)?{MONTH}(?:\s*(?:–|—|-|to)\s*(?:{MONTH}|[Pp]res(?:ent\b|\.)?))?)\s*$")
PLACE = re.compile(r"\s*[|·,]?\s*\b(?:(?:St\.|Saint|New|San|Los|Brooklyn|Eden|Maple) )?[A-Z][a-z]+, [A-Z]{2}$")

def tidy(s):
    """Website copy drops the location; the PDF keeps it."""
    return PLACE.sub("", s).replace(" | ", " · ").strip()

def when(s):
    return re.sub(r"\b[Pp]res\b\.?", "Present", s).replace(" - ", " – ")

BULLET = re.compile(r"^(?:[•●▪◦‣∙–*-]|\(cid:\d+\))\s*")

def parse(path):
    data, cur, bullet_x = {}, None, None
    with pdfplumber.open(path) as pdf:
        for line in (l for p in pdf.pages for l in p.extract_text_lines()):
            text, x = line["text"].strip(), line["x0"]
            key = text.lower().rstrip(":")
            if text.startswith("PROJECTS"): key = "projects"  # heading may carry a link
            if key in SECTIONS:
                cur, bullet_x = SECTIONS[key], None
                if cur: data.setdefault(cur, [])
                continue
            if not cur: continue  # contact header and skipped sections are never published
            items, date = data[cur], DATE.search(text)
            if BULLET.match(text):
                if not items: items.append({"title": "", "date": "", "sub": [], "bullets": []})
                items[-1]["bullets"].append(BULLET.sub("", text)); bullet_x = x
            elif bullet_x is not None and x > bullet_x + 2:
                items[-1]["bullets"][-1] += " " + text
            elif cur == "Skills":
                if ":" in text or not items: items.append(text)
                else: items[-1] += " " + text
            elif date:
                items.append({"title": text[:date.start()].rstrip(" ,|"), "date": date[1], "sub": [], "bullets": []})
                bullet_x = None
            else:
                if not items or items[-1]["bullets"]:
                    items.append({"title": text, "date": "", "sub": [], "bullets": []})
                else: items[-1]["sub"].append(text)
                bullet_x = None
    missing = [s for s in ("Education", "Experience") if not data.get(s)]
    if missing: sys.exit(f"Stopped, nothing changed: could not find {', '.join(missing)} in {path}")
    return data

def render(data):
    e = html.escape
    nav = "".join(f'<li><a href="#sec-{s.lower()}" data-jump>{s}</a></li>' for s in data)
    out = [f'<section id="resume" tabindex="-1" hidden>\n<h2 class="sr-only">Résumé</h2>\n<div class="cols">\n'
           f'<aside class="side"><ul>{nav}<li><a href="/projects">Projects →</a></li><li><a href="/{OUT}" download>Download PDF</a></li></ul></aside>\n<div>']
    for name, items in data.items():
        out.append(f'<div class="card" id="sec-{name.lower()}">\n<h2>{name}</h2>')
        if name == "Skills":
            out.append('<dl class="skills">')
            for row in items:
                k, _, v = row.partition(":")
                out.append(f"<dt>{e(k)}:</dt><dd>{{{e(v.strip())}}}</dd>" if v else f"<dt></dt><dd>{e(k)}</dd>")
            out.append("</dl>\n</div>"); continue
        out.append(f'<div class="list-jobs">')
        for j in items:
            out.append(f'<div class="job"><div class="row"><p class="role">{e(tidy(j["title"]))}</p><span class="meta">{e(when(j["date"]))}</span></div>')
            out += [f'<p class="sub">{e(tidy(s))}</p>' for s in j["sub"] if tidy(s)]
            if j["bullets"]:
                out.append('<ul class="list">' + "".join(f"<li>{e(b)}</li>" for b in j["bullets"]) + "</ul>")
            out.append("</div>")
        out.append("</div>\n</div>")
    out.append("</div>\n</div>\n</section>")
    return "\n".join(out)

def main():
    if not SRC.exists(): sys.exit(f"Put your résumé at {SRC}")
    data = parse(SRC)
    section, pages = render(data), {}
    for name in ("index.html", "200.html"):
        text, n = re.subn(r'<section id="resume".*?</section>', lambda m: section, (ROOT / name).read_text("utf-8"), flags=re.S)
        if n != 1: sys.exit(f"Stopped, nothing changed: no résumé section in {name}")
        pages[name] = text
    for name, text in pages.items(): (ROOT / name).write_text(text, "utf-8")
    shutil.copyfile(SRC, ROOT / OUT)
    for name, items in data.items(): print(f"{name}: {len(items)} entries")

if __name__ == "__main__": main()
