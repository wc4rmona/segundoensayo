import asyncio
from playwright.async_api import async_playwright

HTML = '/home/z/my-project/scripts/spy_gamma_redesign.html'
PNG = '/home/z/my-project/download/SPY_gamma_tablero_rediseno.png'

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page(viewport={'width': 1500, 'height': 980},
                                      device_scale_factor=2)
        await page.goto(f'file://{HTML}', wait_until='networkidle')
        await page.wait_for_timeout(1200)
        await page.locator('.panel').screenshot(path=PNG)
        await browser.close()
        print('OK ->', PNG)

asyncio.run(main())
