"""QA visual de la tarjeta-gatillo.html (pág. 8 serie de desk)."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

CARD = Path('/home/z/my-project/download/tarjeta-gatillo.html')
OUT = Path('/home/z/my-project/download/tarjeta-gatillo.png')
SPEC = Path('/home/z/my-project/download/sakura-gatillos.json')

# validar JSON
with open(SPEC, encoding='utf-8') as f:
    data = json.load(f)
assert data['schema'] == 'sakura.gatillos' and data['version'] == '1.0.0'
print(f"JSON OK: {len(data['gatillos'])} gatillos, {len(data['rutina_diaria'])} rutinas, {len(data['leyes'])} leyes")

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 794, 'height': 700}, device_scale_factor=2)
    pg.goto(CARD.as_uri())
    pg.wait_for_timeout(400)
    h = pg.evaluate('document.body.scrollHeight')
    w = pg.evaluate('document.body.scrollWidth')
    print(f'scrollHeight={h}px (limite A4 1123) · scrollWidth={w}px (limite 794)')
    assert h <= 1123, f'ALTO {h}px excede A4'
    assert w <= 794, f'ANCHO {w}px excede A4'
    pg.screenshot(path=str(OUT), full_page=True)
    b.close()
print('OK ->', OUT)
