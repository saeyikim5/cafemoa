#!/usr/bin/env python3
"""카페모아 · 사진으로 카페 찾기 — 이미지 특징 벡터 생성기

assets/ 의 카페 대표 사진(46곳)과 추가 방문 사진(visit-06 등)을 읽어
브라우저(app.js)가 업로드 사진과 바로 비교할 수 있는 특징 벡터를 만든다.
런타임에 46장을 canvas 에 다시 그리지 않아도 되고, file:// 로 열어도
canvas 오염(tainted) 문제가 없다.

특징 벡터
  g : 8×8 RGB 평균 그리드 (64칸 × 3 = 192개, 0~255)
  h : HSV 색조(hue) 히스토그램 24칸 (0~255로 스케일, 합=255)
  s : 채도(saturation) 히스토그램 8칸
  v : 명도(value) 히스토그램 8칸

계산 순서는 app.js 의 sigFromImage() 와 똑같이 맞춘다.
  원본 → 64×64 로 늘려 줄이기(면적 평균, BOX) → 8×8 블록 평균
  → 같은 64×64 픽셀로 HSV 히스토그램

사용법: python3 tools/build-img-sigs.py   (work/cafemoa 에서 실행)
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
APP_JS = ROOT / "app.js"

GRID_N = 8          # 8×8 그리드
SAMPLE = 64         # 먼저 64×64 로 줄인 뒤 블록 평균
HUE_BINS = 24
SAT_BINS = 8
VAL_BINS = 8

# 대표 사진 외에 같은 카페의 사진이 더 있으면 함께 넣는다 (커뮤니티 '내 피드' 사진)
EXTRA_PHOTOS = {
    "미뉴브": ["assets/visit-06.jpg"],
    # 테르소: 대표 사진이 입구(visit-13)로 바뀌어 나머지 두 장(마당·고양이)을 더합니다
    "테르소": ["assets/visit-12.jpg", "assets/visit-11.jpg"],
    "더 티 캐디": ["assets/visit-15.jpg", "assets/visit-16.jpg", "assets/visit-17.jpg", "assets/visit-18.jpg"],
    "어스17": ["assets/visit-19.jpg", "assets/visit-20.jpg", "assets/visit-21.jpg"],
    "샤르망": ["assets/visit-22.jpg", "assets/visit-23.jpg", "assets/visit-24.jpg"],
    "로크하우스": ["assets/visit-25.jpg", "assets/visit-26.jpg"],
}


def read_cafes():
    """app.js 의 CAFES 배열에서 id / 이름 / 대표 사진을 순서대로 읽는다."""
    src = APP_JS.read_text(encoding="utf-8")
    start = src.index("var CAFES = [")
    end = src.index("\n  ];", start)
    seg = src[start:end]
    cafes = []
    for block in re.split(r"\n    \{\n", seg)[1:]:
        cid = re.search(r"id: '(c\d+)'", block)
        name = re.search(r"name: '([^']*)'", block)
        img = re.search(r"img: '([^']+)'", block)
        if cid and name and img:
            cafes.append({"id": cid.group(1), "name": name.group(1), "img": img.group(1)})
    return cafes


def rgb_hist_features(rgb64):
    """64×64 float RGB(0~255) → g(8×8×3), h, s, v"""
    a = rgb64.reshape(GRID_N, SAMPLE // GRID_N, GRID_N, SAMPLE // GRID_N, 3)
    grid = a.mean(axis=(1, 3))                    # 8×8×3, 면적 평균
    g = np.clip(np.round(grid), 0, 255).astype(int).reshape(-1)

    r, gg, b = rgb64[..., 0] / 255.0, rgb64[..., 1] / 255.0, rgb64[..., 2] / 255.0
    mx = np.max(rgb64, axis=-1) / 255.0
    mn = np.min(rgb64, axis=-1) / 255.0
    diff = mx - mn
    s = np.where(mx > 0, diff / np.maximum(mx, 1e-6), 0.0)
    v = mx
    hue = np.zeros_like(mx)
    nz = diff > 1e-6
    rr, ggg, bb = r[nz], gg[nz], b[nz]
    d = diff[nz]
    mxx = mx[nz]
    hh = np.zeros_like(d)
    is_r = (mxx == rr)
    is_g = (mxx == ggg) & ~is_r
    is_b = ~is_r & ~is_g
    hh[is_r] = ((ggg - bb)[is_r] / d[is_r]) % 6
    hh[is_g] = ((bb - rr)[is_g] / d[is_g]) + 2
    hh[is_b] = ((rr - ggg)[is_b] / d[is_b]) + 4
    hue[nz] = hh * 60.0

    # 색조는 채도·명도가 살아 있는 픽셀만, 채도×명도로 가중
    mask = (s > 0.12) & (v > 0.08)
    w = (s * v)[mask]
    hh_hist = np.histogram(hue[mask], bins=HUE_BINS, range=(0, 360), weights=w)[0]
    s_hist = np.histogram(s, bins=SAT_BINS, range=(0, 1))[0].astype(float)
    v_hist = np.histogram(v, bins=VAL_BINS, range=(0, 1))[0].astype(float)

    def norm255(hist):
        total = hist.sum()
        if total <= 0:
            return [0] * len(hist)
        return [int(round(x / total * 255)) for x in hist]

    return {
        "g": [int(x) for x in g],
        "h": norm255(hh_hist),
        "s": norm255(s_hist),
        "v": norm255(v_hist),
    }


def features_of(path):
    img = Image.open(path).convert("RGB").resize((SAMPLE, SAMPLE), Image.BOX)
    return rgb_hist_features(np.asarray(img, dtype=np.float64))


def similarity(a, b):
    """app.js 의 scoreSignatures() 와 같은 식"""
    def cos(x, y):
        x = np.asarray(x, dtype=float)
        y = np.asarray(y, dtype=float)
        nx, ny = np.linalg.norm(x), np.linalg.norm(y)
        if nx == 0 or ny == 0:
            return 0.0
        return float(np.dot(x, y) / (nx * ny))

    def inter(x, y):
        x = np.asarray(x, dtype=float) / 255.0
        y = np.asarray(y, dtype=float) / 255.0
        return float(np.minimum(x, y).sum())

    return (0.55 * cos(a["g"], b["g"]) + 0.20 * inter(a["h"], b["h"])
            + 0.12 * inter(a["s"], b["s"]) + 0.13 * inter(a["v"], b["v"]))


def main():
    cafes = read_cafes()
    assert len(cafes) == 46, len(cafes)

    # 카페별 특징 벡터 목록: 대표 사진 + 추가 사진
    sigs = {}
    for c in cafes:
        files = [c["img"]] + EXTRA_PHOTOS.get(c["name"], [])
        sigs[c["id"]] = [features_of(ROOT / f) for f in files]

    # 확인용: 서로 다른 카페끼리 유사도 분포
    first = {cid: v[0] for cid, v in sigs.items()}
    ids = list(first)
    others = []
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            others.append(similarity(first[ids[i]], first[ids[j]]))
    others = np.array(others)
    print(f"카페 {len(ids)}곳 · 쌍 {len(others)}개 유사도 "
          f"min {others.min():.3f} med {np.median(others):.3f} "
          f"p95 {np.percentile(others, 95):.3f} max {others.max():.3f}")

    # 확인용: 사진을 줄이고 JPEG 로 다시 저장해도 같은 카페가 1순위인지
    ok = 0
    for c in cafes:
        im = Image.open(ROOT / c["img"]).convert("RGB")
        im.thumbnail((480, 480))
        tmp = Path("/tmp/cafemoa-q.jpg")
        im.save(tmp, quality=62)
        q = features_of(tmp)
        scores = {cid: max(similarity(q, s) for s in v) for cid, v in sigs.items()}
        best = max(scores, key=scores.get)
        if best == c["id"]:
            ok += 1
        else:
            print(f"  MISMATCH {c['name']}: {best} {scores[best]:.3f} vs self {scores[c['id']]:.3f}")
    print(f"리사이즈·재압축 사진 자기 매칭: {ok}/{len(cafes)}")

    out = "\n".join(
        f"    {cid}: [{', '.join(json.dumps(s, separators=(',', ':')) for s in v)}],"
        for cid, v in sigs.items()
    )
    js = ("// 사진으로 카페 찾기 — 대표 사진·방문 사진 특징 벡터 (tools/build-img-sigs.py 로 생성)\n"
          "// g: 8×8 RGB 평균 그리드 · h: 색조 24칸 · s: 채도 8칸 · v: 명도 8칸\n"
          "  var CAFE_IMG_SIGS = {\n" + out + "\n  };\n")
    (ROOT / "img-sigs.js").write_text(js, encoding="utf-8")
    print(f"img-sigs.js 생성: {len(js) / 1024:.1f}KB")


if __name__ == "__main__":
    main()
