#!/usr/bin/env python3
"""QA + captura de las 3 tarjetas Sakura (serie de desk, páginas 5-7).
Verifica: altura ≤ 1123px (cabe en A4), scrollWidth ≤ 794 (sin overflow X),
y exporta PNG @2x para revisión visual."""
import json, os
from playwright.sync_api import sync_playwright

DL = "/home/z/my-project/download"
CARDS = [
    ("tarjeta-sakura-v1", "tarjeta-sakura-v1"),
    ("tarjeta-sakura-v3", "tarjeta-sakura-v3"),
    ("tarjeta-sakura-protocolo", "tarjeta-sakura-protocolo"),
]

# Validar JSON
with open(os.path.join(DL, "sakura-patrones.json"), encoding="utf-8") as f:
    spec = json.load(f)
print(f"JSON OK: {spec['meta']['spec']} v{spec['meta']['version']} · patrones: {list(spec['patrones'].keys())}")

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 794, "height": 700}, device_scale_factor=2)
    for stem, out in CARDS:
        path = f"file://{DL}/{stem}.html"
        page.goto(path)
        page.wait_for_timeout(350)
        h = page.evaluate("document.documentElement.scrollHeight")
        w = page.evaluate("document.documentElement.scrollWidth")
        body_w = page.evaluate("document.body.scrollWidth")
        # detectar elementos que se salgan del ancho del body
        overflow = page.evaluate("""
            () => {
              const bad = [];
              const B = 794;
              document.querySelectorAll('*').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.right > B + 1 || r.left < -1) {
                  const t = (el.tagName + ' ' + (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '')).slice(0, 60);
                  bad.push(`${t} right=${Math.round(r.right)} left=${Math.round(r.left)}`);
                }
              });
              return bad.slice(0, 8);
            }
        """)
        ok_h = "OK " if h <= 1123 else "ALTA!"
        ok_w = "OK " if w <= 794 and body_w <= 794 else "OVERFLOW!"
        print(f"[{stem}] alto={h}px {ok_h}(≤1123) ancho={w}px body={body_w}px {ok_w} overflow={overflow if overflow else 'ninguno'}")
        page.screenshot(path=f"{DL}/{out}.png", full_page=True)
    browser.close()
print("PNGs exportados @2x en", DL)
