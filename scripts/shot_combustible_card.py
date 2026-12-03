from playwright.sync_api import sync_playwright

SRC = "file:///home/z/my-project/download/tarjeta-combustible.html"
OUT = "/home/z/my-project/download/tarjeta-combustible.png"

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 794, "height": 700}, device_scale_factor=2)
    pg.goto(SRC)
    pg.wait_for_timeout(400)
    h = pg.evaluate("document.body.scrollHeight")
    print(f"height: {h}px  (A4 objetivo ~1123)")
    ow = pg.evaluate("document.documentElement.scrollWidth")
    print(f"scrollWidth: {ow} (debe ser <= 794)")
    pg.screenshot(path=OUT, full_page=True)
    b.close()
print("OK ->", OUT)
