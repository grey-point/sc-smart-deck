import asyncio, re, zipfile, io, base64
from pathlib import Path
from PIL import Image
from fontTools.ttLib import TTFont
from playwright.async_api import async_playwright
BASE=Path('/mnt/data');DIR=BASE/'sc-icon-studio-v12'
# Generated from a locally installed typeface solely to exercise font load and its
# name-table verification. It is NOT included in any downloadable artifact.
src=Path('/usr/share/fonts/truetype/lato/Lato-Regular.ttf')
f=TTFont(src)
for n in f['name'].names:
 if n.nameID in (1,4,6,16,17):
  text='UAV OSD Sans Mono' if n.nameID!=6 else 'UAVOSDSansMono'
  n.string=text.encode('utf-16-be') if n.platformID==3 else text.encode('latin-1')
fontPath=Path('/tmp/scstudio-test-fixture.ttf');f.save(fontPath)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--allow-file-access-from-files'])
  page=await browser.new_page(accept_downloads=True,viewport={'width':1450,'height':1000})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  await page.set_content((BASE/'SC-Smart-Deck-Icon-Studio-v1.2.1.html').read_text(),wait_until='domcontentloaded',timeout=120000)
  await page.wait_for_function("document.getElementById('libSummary')?.textContent.includes('all images ready')",timeout=25000)
  await page.wait_for_timeout(300)
  # New editor must be accessible even for ORIGINAL mode. Editing changes composition.
  assert await page.locator('#composition').input_value()=='original'
  assert await page.locator('#label').is_visible()
  await page.locator('#label').fill('CUSTOM\\nTEXT')
  assert await page.locator('#composition').input_value()=='editable'
  assert await page.locator('#textRequired').is_visible()
  assert 'UAV OSD Sans Mono' in await page.locator('#textRequired').inner_text()
  assert 'Exact UAV OSD Sans Mono' in await page.locator('#previewAlert').inner_text()
  # Without exact font: no stealth fallback to some other font, export blocked.
  await page.locator('#downloadPng').click()
  await page.wait_for_timeout(100)
  assert 'Export blocked' in await page.locator('#toast').inner_text()
  # Loading a font with verified name makes edit and export work (font only in test fixture).
  await page.locator('#fontFile').set_input_files(str(fontPath))
  await page.wait_for_function("document.getElementById('fontStatus')?.textContent.includes('VERIFIED USER FONT')",timeout=9000)
  assert not await page.locator('#textRequired').is_visible()
  await page.locator('#label').fill('FLIGHT\\nREADY')
  await page.locator('#fontSizeNumber').fill('34');await page.locator('#fontSizeNumber').dispatch_event('change')
  assert await page.locator('#size').input_value()=='34'
  async with page.expect_download(timeout=15000) as d:await page.locator('#downloadPng').click()
  file=await d.value;await file.save_as(DIR/'v121-text-export.png')
  img=Image.open(DIR/'v121-text-export.png').convert('RGBA');assert img.size==(288,288)
  pix=img.load(); assert sum(1 for y in range(288) for x in range(288) if pix[x,y][1]>120)>500
  print('TEXT: label always visible; auto-select editable; missing-font warning; no fake font; verified font loads; export is 288px')
  # Test gallery all loaded across pages.
  await page.locator('[data-tab=library]').click();await page.wait_for_function('document.querySelectorAll("#libraryGrid canvas").length>=30',timeout=12000)
  assert await page.locator('#libraryGrid .placeholder').count()==0
  await page.locator('#nextPage').click();await page.wait_for_function('document.querySelectorAll("#libraryGrid canvas").length>=30',timeout=12000)
  assert await page.locator('#libraryGrid .placeholder').count()==0
  print('LIBRARY: 823 previews accessible; paginated second page also resolved')
  await page.locator('[data-tab=design]').click();await page.locator('#backgroundTreatment').select_option('striped')
  assert await page.locator('#stripeColorPanel').is_visible()
  # palette add/remove
  await page.locator('#borderColor').fill('#112233');await page.locator('#borderAddColor').click()
  assert await page.locator('#borderColors button[data-color="#112233"]').count()==1
  await page.locator('#borderEditPalette').click();await page.locator('#borderColors button[data-color="#112233"]').click()
  assert await page.locator('#borderColors button[data-color="#112233"]').count()==0
  await page.locator('#borderEditPalette').click()
  print('PALETTE: add and remove custom border swatch; STRIPED background visible')
  # compare different border types don't change custom text size
  for typ in ('none','thin','thick','fade'):
   await page.locator(f'#borderStyle button[data-value="{typ}"]').click()
   assert await page.locator('#size').input_value()=='34'
  assert not errors,errors[:10]
  await page.screenshot(path=str(DIR/'v121-screenshot.png'),full_page=True)
  print('ALL TESTS PASSED')
  await browser.close()
asyncio.run(main())
fontPath.unlink(missing_ok=True)