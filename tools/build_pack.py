"""
개인 자료 팩(private/europoo-pack.json)을 만듭니다.

구매한 전자책·엑셀은 저작권이 있으므로 이 스크립트의 결과물은 private/ 폴더에만 저장되고
.gitignore로 GitHub에 올라가지 않습니다. 비밀번호는 코드에 넣지 않고 실행할 때 인자로 받습니다.

사용법 (semicon-command-center 폴더에서):
  python tools/build_pack.py --src ".." --bible-pw <...> --allinone-pw <...> --data-pw <...> --xlsx-pw <...>
필요 패키지: pip install pypdf cryptography openpyxl msoffcrypto-tool
"""
import argparse, hashlib, io, json, logging, os, re, time
from concurrent.futures import ProcessPoolExecutor
from datetime import date

from pypdf import PdfReader

logging.getLogger("pypdf").setLevel(logging.CRITICAL)


def open_pdf(path, pw=None):
    r = PdfReader(path)
    if r.is_encrypted and not r.decrypt(pw or ""):
        raise SystemExit(f"비밀번호가 맞지 않습니다: {os.path.basename(path)}")
    return r


def count_pages(path, pw):
    return len(open_pdf(path, pw).pages)


def read_range(path, pw, a, b):
    r = open_pdf(path, pw)
    return [(r.pages[i].extract_text() or "") for i in range(a, b)]


CHUNK = 40


def read_all(specs, cache_dir):
    """PDF를 40쪽씩 나눠 동시에 읽고, 원본이 바뀌지 않으면 private/cache의 결과를 다시 씁니다."""
    os.makedirs(cache_dir, exist_ok=True)
    out, todo = {}, []
    for key, _, _, path, pw, _ in specs:
        st = os.stat(path)
        cf = os.path.join(cache_dir, f"{key}-{st.st_size}-{int(st.st_mtime)}.json")
        if os.path.exists(cf):
            with open(cf, encoding="utf-8") as f:
                out[key] = json.load(f)
        else:
            todo.append((key, path, pw, cf))
    if todo:
        with ProcessPoolExecutor(max_workers=max(1, (os.cpu_count() or 2) - 1)) as ex:
            counts = list(ex.map(count_pages, [x[1] for x in todo], [x[2] for x in todo]))
            jobs = {x[0]: [ex.submit(read_range, x[1], x[2], a, min(a + CHUNK, n)) for a in range(0, n, CHUNK)] for x, n in zip(todo, counts)}
            for key, _, _, cf in todo:
                out[key] = [p for j in jobs[key] for p in j.result()]
                with open(cf, "w", encoding="utf-8") as f:
                    json.dump(out[key], f, ensure_ascii=False)
    return [out[s[0]] for s in specs]


NOISE = [
    re.compile(r"^\s*\d+\s*\|\s*copyright", re.I),
    re.compile(r"copyrightⓒ", re.I),
    re.compile(r"^\s*https://blog\.naver\.com/reverse_vibration\s*$"),
]


def clean(text):
    lines = [ln.rstrip() for ln in text.replace(" ", " ").splitlines()]
    lines = [ln for ln in lines if not any(p.search(ln) for p in NOISE)]
    out, blank = [], 0
    for ln in lines:
        if ln.strip() == "":
            blank += 1
            if blank > 1:
                continue
        else:
            blank = 0
        out.append(ln.strip())
    return "\n".join(out).strip()


def toc_chapters(pages):
    toc, seen = [], set()
    for i, t in enumerate(pages):
        if i < 6:
            continue
        for ln in t.splitlines():
            s = ln.strip()
            m = re.match(r"^\[(Chapter\s*\d+|에필로그)", s)
            if m and m.group(1) not in seen:
                seen.add(m.group(1))
                toc.append({"title": s.strip("[] ").split("]")[0], "page": i})
                break
    return toc


def toc_allinone(pages):
    """섹션 표지(짧은 쪽 + 제작자 표기)를 찾아 목차로 씁니다."""
    toc = []
    for i, t in enumerate(pages):
        lines = [l.strip() for l in t.splitlines() if l.strip()]
        if len(lines) > 12 or "유로푸" not in t + "유로푸" * ("semicongram" in t):
            continue
        for j, l in enumerate(lines):
            m = re.match(r"^\[(.+?)\]\s*(.*)$", l)
            if m:
                rest = m.group(2) or (lines[j + 1] if j + 1 < len(lines) else "")
                toc.append({"title": f"{m.group(1)} · {rest}", "page": i})
                break
            if l == "경력채용 JD 분석":
                toc.append({"title": "경력채용 JD로 보는 단위공정 키워드", "page": i})
                break
    return toc


def toc_device(pages):
    toc, seen = [], set()
    for i, t in enumerate(pages):
        lines = [l.strip() for l in t.splitlines() if l.strip()]
        m = re.match(r"^(\d+)\.\s", lines[0]) if lines else None
        if m and m.group(1) not in seen and 2 <= len(lines) <= 12 and any(l.startswith("#") for l in lines):
            seen.add(m.group(1))
            toc.append({"title": lines[0], "page": i})
    return toc


def bible_questions(raw_pages):
    qs = []
    text = "\n".join(raw_pages)
    # 같은 제목이 목차에도 있으므로 본문(마지막 등장)을 씁니다.
    h = text.rfind("반도체 면접 기출 34가지 | 직무면접")
    m = re.search(r"\n(.*?)3\. 실전 면접복기", text[h:], re.S) if h > 0 else None
    if m:
        cat = "직무"
        for ln in m.group(1).splitlines():
            s = ln.strip()
            c = re.match(r"^\[(.+)\]$", s)
            if c:
                cat = c.group(1)
                continue
            q = re.match(r"^\d+\.\s+(.+)$", s)
            if q:
                qs.append({"q": q.group(1).strip(), "cat": f"직무 · {cat}", "src": "Bible 기출 34"})
    start = text.rfind("3. 실전 면접복기 : 직무 별 임원면접 질문")
    end = text.find("4. 후회 없이", start)
    if start > 0:
        seg = text[start:end if end > 0 else start + 60000]
        seg_lines = clean(seg).splitlines()
        for k, s in enumerate(seg_lines):
            if re.match(r'^\d+\.\s+"[^"]*$', s) and k + 1 < len(seg_lines):
                s = f"{s} {seg_lines[k + 1]}"
            q = re.match(r"^\d+\.\s+(.+\?.*)$", s)
            if not q:
                continue
            body = q.group(1)
            guide = ""
            if "←" in body:
                body, guide = [x.strip() for x in body.split("←", 1)]
            body = re.sub(r'^"([^"]*)"', r"\1", body).strip(' "“”')
            if 6 <= len(body) <= 120:
                qs.append({"q": body, "cat": "면접 복기", "src": "Bible 면접 복기", "guide": guide})
    return qs


def allinone_questions(raw_pages):
    qs = []
    for t in raw_pages:
        for ln in t.splitlines():
            s = ln.strip()
            m = re.match(r"^(?:▸\s*)?Q\d*\.\s*(.+?\?)\s*(?:→\s*(.*))?$", s)
            if m and len(m.group(1)) > 6:
                qs.append({"q": m.group(1).strip(), "cat": "직무 · 공채 분석", "src": "공채분석 All-in-One", "guide": (m.group(2) or "").strip()})
    return qs


SCOPE = {"소통": "인성 · 소통·설득", "설득": "인성 · 소통·설득", "창의성": "인성 · 창의성", "팀워크": "인성 · 팀워크",
         "도전": "인성 · 도전·열정", "열정": "인성 · 도전·열정", "자기개발": "인성 · 도전·열정"}


def xlsx_questions(xlsx_path, pw):
    import msoffcrypto, openpyxl
    with open(xlsx_path, "rb") as fh:
        data = fh.read()
    buf = io.BytesIO(data)
    of = msoffcrypto.OfficeFile(io.BytesIO(data))
    if of.is_encrypted():
        of.load_key(password=pw)
        buf = io.BytesIO()
        of.decrypt(buf)
        buf.seek(0)
    wb = openpyxl.load_workbook(buf, data_only=True)
    qs, guides = [], {}

    def cells(row):
        return [str(c).strip() if c is not None else "" for c in row]

    ws = wb["면접마스터하기"]
    for row in list(ws.iter_rows(values_only=True))[2:]:
        c = cells(row) + ["", "", "", ""]
        q = c[0]
        if q and len(q) > 3:
            qs.append({"q": q.strip(" *"), "cat": "인성 · 기본", "src": "면접 실습 자료", "guide": " / ".join(x for x in c[1:3] if x)})

    for name, cat in [("팀워크", "인성 · 팀워크"), ("소통", "인성 · 소통·설득"), ("창의성", "인성 · 창의성")]:
        ws = wb[name]
        g = []
        for row in list(ws.iter_rows(values_only=True))[1:]:
            c = cells(row)[1:] + ["", "", ""]  # 이 시트들은 첫 열이 비어 있습니다
            txt = c[0]
            if not txt or txt == ".":
                continue
            if txt.startswith("*"):
                qs.append({"q": txt.strip(" *").replace("\n", " "), "cat": cat, "src": "면접 실습 자료", "guide": " / ".join(x for x in c[1:3] if x)})
            else:
                g += [x.replace("**", "").strip() for x in txt.splitlines() if x.strip()]
        guides[cat] = g

    ws = wb["평가지표 별 질문"]
    scope = ""
    for row in list(ws.iter_rows(values_only=True))[1:]:
        c = cells(row) + ["", "", "", ""]
        if c[2]:
            scope = c[2].splitlines()[0].strip()
        q = c[1] or (c[0] if ("?" in c[0] or "경험" in c[0]) else "")
        if q and len(q) > 8:
            qs.append({"q": q.strip(" *").replace("\n", " "), "cat": SCOPE.get(scope, "인성 · 문제해결"), "src": "면접 실습 자료", "guide": c[3]})

    intro2 = [" | ".join(x for x in cells(r) if x) for r in wb["0.intro"].iter_rows(values_only=True)]
    tips = [l for l in intro2 if l]
    return qs, guides, tips


def dedupe(qs):
    seen, out = set(), []
    for q in qs:
        k = re.sub(r"[\s?？.!]", "", q["q"])
        if k in seen:
            continue
        seen.add(k)
        q["id"] = hashlib.sha1(k.encode()).hexdigest()[:12]  # 다시 빌드해도 저장한 답변과 이어지도록
        out.append(q)
    return out


def load_links(path):
    """구매자용 링크는 공개 코드에 넣지 않고 private/links.json에서 읽습니다. [{group, title, url}]"""
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default="..")
    ap.add_argument("--out", default="private/europoo-pack.json")
    ap.add_argument("--bible-pw", required=True)
    ap.add_argument("--allinone-pw", required=True)
    ap.add_argument("--data-pw", required=True)
    ap.add_argument("--xlsx-pw", required=True)
    a = ap.parse_args()
    S = lambda *p: os.path.join(a.src, *p)

    specs = [
        ("bible", "유로푸의 취업 Bible", "방법론 · 직무분석 · 자소서 · 면접 · 데이터분석 (2026)", S("[2026]유로푸의 반도체 취업 Bible", "유로푸의 취업 Bible.pdf"), a.bible_pw, toc_chapters),
        ("allinone", "2026 반도체 공채분석 All-in-One", "삼성전자 · SK하이닉스 2026 상반기 JD 분석", S("[2026] 반도체 공채분석 All-in-One.pdf"), a.allinone_pw, toc_allinone),
        ("data", "데이터분석 심화", "제조 KPI · 수율 · TCAD · Kaggle 웨이퍼맵 (2023)", S("유로푸전자책_심화[데이터분석].pdf"), a.data_pw, toc_chapters),
        ("pn", "물리전자공학 1 · PN", "[핵심만] 반도체 소자 개념서", S("[핵심만] 물리전자공학1(PN).pdf"), None, toc_device),
        ("mosfet", "물리전자공학 2 · MOSFET", "[핵심만] 반도체 소자 개념서", S("[핵심만] 물리전자공학2(MOSFET).pdf"), None, toc_device),
    ]
    t0 = time.time()
    results = read_all(specs, os.path.join(os.path.dirname(a.out) or ".", "cache"))
    print(f"pdf read: {time.time() - t0:.0f}s")
    docs, raw = [], {}
    for (key, title, desc, path, pw, tocfn), pages in zip(specs, results):
        raw[key] = pages
        docs.append({"id": key, "title": title, "desc": desc, "toc": tocfn(pages), "pages": [clean(p) for p in pages]})
        print(f"{key}: {len(pages)} pages, toc {len(docs[-1]['toc'])}")

    xq, guides, tips = xlsx_questions(S("[2026]유로푸의 반도체 취업 Bible", "면접 실습 자료.xlsx"), a.xlsx_pw)
    qs = dedupe(bible_questions(raw["bible"]) + allinone_questions(raw["allinone"]) + xq)
    cats = {}
    for q in qs:
        cats[q["cat"]] = cats.get(q["cat"], 0) + 1
    print("questions:", len(qs), cats)

    pack = {"kind": "semicon-pack", "version": 1, "name": "유로푸 반도체 취업 자료", "built": date.today().isoformat(),
            "docs": docs, "questions": qs, "guides": guides, "tips": tips, "links": load_links(os.path.join(os.path.dirname(a.out) or ".", "links.json"))}
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(pack, f, ensure_ascii=False)
    print("saved", a.out, os.path.getsize(a.out) // 1024, "KB")


if __name__ == "__main__":
    main()
