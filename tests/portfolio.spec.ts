import { test, expect } from '@playwright/test'

const names = [
  'PayPal Redesign',
  'Zenon',
  'Sanamahi’s Blade',
  'Colonial Parkway',
  'Life Below Water',
  'Requiem for the Endgame',
  'Rooh Afza',
  'Cleanie',
  'Nykaa Juniors',
]
const slugs = [
  'paypal-redesign',
  'zenon',
  'sanamahis-blade',
  'colonial-parkway',
  'life-below-water',
  'requiem-for-the-endgame',
  'rooh-afza',
  'cleanie',
  'nykaa-juniors',
]
const errors = new WeakMap<object, string[]>()
test.beforeEach(async ({ page }) => {
  const messages: string[] = []
  errors.set(page, messages)
  page.on('pageerror', (e) => messages.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') messages.push(m.text())
  })
})
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]))

test('open a case from a cold start and read all nine', async ({ page }) => {
  const start = Date.now()
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.goto('./#top')
  await expect(page.locator('.tile')).toHaveCount(9)
  await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.getByRole('link', { name: 'Open PayPal Redesign case study' }).click()
  await expect(page.locator('#case h1')).toHaveText(names[0])
  expect(Date.now() - start).toBeLessThan(10000)
  const pdf = page.getByRole('link', { name: /Read the PayPal case/ })
  await expect(pdf).toHaveAttribute('href', '/Suriya-Portfolio/PayPal_Redesign_Case_Study.pdf')
  for (const name of [
    ...names.slice(0, 2),
    'Rooh Afza',
    'Cleanie',
    'Nykaa Juniors',
    ...names.slice(2, 6),
  ]) {
    await expect(page.locator('#case h1')).toHaveText(name)
    await expect(page.locator('#case')).toContainText(
      names.slice(0, 6).includes(name) ? 'My role' : 'Scope',
    )
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
    ).toBeTruthy()
    const next = page.getByRole('link', { name: /Next project/ })
    await next.focus()
    await next.press('Enter')
  }
  await expect(page.locator('#case h1')).toHaveText(names[0])
  expect(requests.filter((url) => /\.(mp4|pdf|wav|mp3)($|\?)/i.test(url))).toEqual([])
})
test('direct case links, search, galleries, filters and keyboard', async ({ page }) => {
  await page.goto('./#work/zenon')
  await expect(page.locator('#case h1')).toHaveText('Zenon')
  await page.keyboard.press('Control+k')
  const field = page.getByRole('searchbox')
  await field.fill('sanamahi')
  await field.press('Enter')
  await expect(page.locator('#case h1')).toHaveText('Sanamahi’s Blade')
  await page.getByRole('button', { name: /Enlarge Windmill/ }).click()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('dialog')).toContainText('Stone shelter')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await page.locator('#work').getByRole('button', { name: 'UI/UX', exact: true }).click()
  await expect(page.locator('.index .tile')).toHaveCount(2)
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('link', { name: 'Lab Section' }).click()
  await expect(page.getByRole('heading', { name: 'Interaction lab' })).toBeInViewport()
  await page.getByRole('button', { name: 'Type experiment' }).click()
  await page.getByLabel('Your phrase').fill('Prototype')
  await expect(page.locator('.specimen')).toHaveText('Prototype')
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.locator('.specimen')).toHaveText('SURIYA')
})
test('allow only confirmed FormSubmit acceptance to clear a draft', async ({ page }) => {
  let tries = 0
  await page.route('https://formsubmit.co/**', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST' },
      })
      return
    }
    expect(route.request().method()).toBe('POST')
    expect(route.request().url()).toContain('/ajax/')
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: { success: ++tries === 1 ? 'false' : 'true' },
    })
  })
  await page.goto('./#contact')
  await page.getByLabel('Your name').fill('Form check')
  await page.getByLabel('Email address', { exact: true }).fill('test@example.com')
  const draft = page.getByLabel('Message', { exact: true })
  await draft.fill('Mock only')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.locator('form [role=status]')).toContainText('still here')
  await expect(draft).toHaveValue('Mock only')
  await expect(page.locator('.mail-ship')).toHaveCount(0)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('form [role=status]')).toContainText('Message accepted')
  await expect(draft).toHaveValue('')
  await expect(page.locator('.mail-ship')).toHaveCount(1)
  await page.getByRole('button', { name: 'Write another message' }).click()
  await expect(page.getByLabel('Your name')).toBeFocused()
})

test('reduced motion always opens the editorial page', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#intro')
  await expect(page.locator('.tile')).toHaveCount(9)
  await expect(page.locator('.trap,.replay,.void-stage')).toHaveCount(0)
  await page.goto('./#void')
  await page.reload()
  await expect(page.locator('.tile')).toHaveCount(9)
  await expect(page.locator('.void-stage')).toHaveCount(0)
  expect(
    requests.some((r) => /shatter-|engine-|react-three-rapier|trap.wav|fuzz-intro/.test(r)),
  ).toBe(false)
})
test('a missing WebGL context offers all nine cases without replay', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      id: string,
      ...args: unknown[]
    ) {
      if (id.startsWith('webgl')) return null
      return Reflect.apply(get, this, [id, ...args])
    } as typeof get
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  await expect(page.locator('.tile')).toHaveCount(9)
  await expect(page.locator('.trap,.replay,.void-stage')).toHaveCount(0)
  for (const [i, slug] of slugs.entries()) {
    await page.goto('./#world/' + slug)
    await expect(page.locator('#case h1')).toHaveText(names[i])
    await expect(page.locator('.dive,.fragment-line')).toHaveCount(0)
  }
  await page.goto('./#void')
  await expect(page.locator('.arc-gate')).toHaveCount(9)
  await page.locator('.arc-heading a[href="#top"]').click()
  await page.reload()
  await page.locator('.hero-actions .play-game').click()
  await expect(page).toHaveURL(/#arcade$/)
  await expect(page.locator('.arc-field')).toBeFocused()
  await expect(page.locator('.arc-gate.selected')).toHaveCount(0)
  await page.keyboard.press('e')
  await expect(page.locator('.studio[data-stage=ready]')).toBeVisible({ timeout: 16000 })
  await page.keyboard.press('e')
  await expect(page.locator('.studio')).toHaveAttribute('data-stage', 'play')
  await page.getByRole('button', { name: 'Skip to case' }).click()
  await expect(page.locator('#case h1')).toHaveText(names[0])
  await expect(page.locator('.fragment-line')).toContainText('1/9')
  await page.locator('.study-top a').click()
  await expect(page.locator('.arc-open')).toHaveAttribute('href', '#arcade/zenon')
})
test('explicit 2D links keep game controls and all nine cases without loading 3D code', async ({
  page,
}) => {
  test.setTimeout(100000)
  const requested: string[] = []
  page.on('request', (r) => requested.push(r.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#play')
  await expect(page.locator('.arc-gate')).toHaveCount(9)
  for (const [i, slug] of slugs.entries()) {
    await page.locator('.arc-gate[href="#arcade/' + slug + '"]').click()
    await expect(page.locator(i < 6 ? '.dive[data-stage=ready]' : '.bench')).toBeVisible({
      timeout: 16000,
    })
    await page.getByText('Skip to case').first().click()
    await expect(page.locator('#case h1')).toHaveText(names[i])
    await expect(page.locator('.fragment-line')).toContainText(i + 1 + '/9')
    await page.keyboard.press('Escape')
    await expect(page.locator('.arc-count')).toContainText(i + 1 + '/9')
  }
  await expect(page.locator('.arc-open')).toHaveAttribute('href', '#inside')
  expect(
    requested.some((r) =>
      /\/(?:three.module|stage|shatter|engine|react-three-rapier|render)-/.test(r),
    ),
  ).toBe(false)
})
test('PayPal is one click away on a cold visit', async ({ page }) => {
  const start = Date.now()
  await page.goto('./')
  await page.getByRole('link', { name: 'Open PayPal Redesign case study' }).click()
  await expect(page.locator('#case h1')).toHaveText('PayPal Redesign')
  expect(Date.now() - start).toBeLessThan(10000)
})
test('pause, command menu, skip and replay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#top')
  await expect(page.locator('.tile')).toHaveCount(9)
  test.skip((await page.locator('.replay').count()) === 0, 'WebGL 2 unavailable')
  await page.locator('.replay').click()
  await page.getByRole('button', { name: 'Pause intro' }).click()
  await page.getByRole('button', { name: 'Camera shake' }).click()
  await expect(page.getByRole('button', { name: 'Camera shake' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.keyboard.press('Control+k')
  await page.getByRole('link', { name: 'Zenon Project' }).click()
  await expect(page.locator('#case h1')).toHaveText('Zenon')
  await page.locator('.replay').click()
  await page.getByRole('link', { name: 'Skip the chaos' }).click()
  await expect(page.locator('#main')).toBeFocused()
  await page.evaluate(() => localStorage.setItem('suriya:opening-seen:v1', 'yes'))
  await page.reload()
  await expect(page.locator('.trap')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#main')).toBeVisible()
  await page.goto('./?return=1')
  await expect(page.locator('.trap')).toBeVisible()
  await page.reload()
  await expect(page.locator('.trap')).toBeVisible()
})
test('full shatter reaches the Void and the PayPal portal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#top')
  await expect(page.locator('.tile')).toHaveCount(9)
  test.skip((await page.locator('.replay').count()) === 0, 'WebGL 2 unavailable')
  await page.locator('.replay').click()
  test.setTimeout(60000)
  await expect(page.locator('.sample-link')).toHaveCount(3)
  await expect(page.locator('.space')).toBeVisible({ timeout: 14500 })
  await expect(page.locator('.trap')).toHaveCount(0, { timeout: 18000 })
  const stage = page.locator('.void-stage[data-ready=true][data-active=true]')
  await expect(stage).toBeVisible({ timeout: 12000 })
  await expect(stage.locator('canvas')).toBeFocused()
  await page.keyboard.press('m')
  await expect(page.locator('.portal-options button')).toHaveCount(9)
  await page
    .locator('.portal-options')
    .getByRole('button', { name: /PayPal Redesign/ })
    .click()
  await expect(stage).toHaveAttribute('data-near', '0', { timeout: 8000 })
  await page.keyboard.press('e')
  await expect(page.locator('.studio[data-stage=ready]')).toBeVisible({ timeout: 16000 })
  await page.getByRole('button', { name: 'Skip to case' }).click()
  await expect(page.locator('.fragment-line')).toContainText('Hierarchy')
  await expect(page.locator('#case h1')).toHaveText('PayPal Redesign')
  await page.getByRole('link', { name: 'Back to the Void' }).first().click()
  await expect(stage).toBeVisible({ timeout: 9000 })
  await page.getByRole('link', { name: 'Skip the chaos' }).click()
  await expect(page.locator('#main')).toBeFocused()
  await expect(page.locator('.tile')).toHaveCount(9)
})

test('Zenon branches, recovery states and focus after gallery navigation', async ({ page }) => {
  await page.goto('./#work/zenon')
  const chapter = page.getByRole('navigation', { name: 'Case study sections' })
  await chapter.getByRole('button', { name: 'Structure' }).click()
  await page.getByRole('button', { name: 'Privacy', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'What has the assistant done?' })).toBeVisible()
  await chapter.getByRole('button', { name: 'Recovery' }).click()
  await page.getByRole('button', { name: 'Filled', exact: true }).click()
  const image = page.getByRole('button', { name: /Enlarge Filled verification/ })
  await image.click()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('dialog')).toContainText('New password and confirmation')
  await page.getByRole('button', { name: 'Close image' }).click()
  await expect(image).toBeFocused()
  await page.getByRole('button', { name: 'Success', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'An explicit end to recovery' })).toBeVisible()
  await expect(page.locator('.zen-phones figure')).toHaveCount(9)
})

test('a reduced-motion reef deep link loads the film study without game assets', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (req) => requests.push(req.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#world/life-below-water')
  await expect(page.locator('#case h1')).toHaveText('Life Below Water')
  await expect(page).toHaveURL(/#work\/life-below-water$/)
  await expect(page.locator('.dive,.fragment-line')).toHaveCount(0)
  expect(requests.some((url) => /\/(?:render|Water|three.module|dive)-[^/]+\.js/.test(url))).toBe(
    false,
  )
})
test('pause, restart, skip, replay, complete and compose a second take', async ({ page }) => {
  test.setTimeout(85000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#top')
  await expect(page.locator('.tile')).toHaveCount(9)
  test.skip((await page.locator('.replay').count()) === 0, 'WebGL 2 unavailable')
  await page.goto('./#world/life-below-water')
  const ready = page.locator('.dive[data-ready=true][data-stage=ready]')
  await expect(ready).toBeVisible({ timeout: 16000 })
  await page.keyboard.press('Space')
  await expect(page.locator('.dive')).toHaveAttribute('data-stage', 'swim')
  await page.keyboard.press('p')
  await expect(page.getByRole('dialog', { name: 'Dive paused' })).toBeVisible()
  await page.getByRole('button', { name: 'Restart' }).click()
  await expect(ready).toBeVisible()
  await page.getByRole('button', { name: 'Skip to case' }).click()
  const award = page.locator('.fragment-line')
  await expect(award).toContainText('Contrast')
  await expect(award).not.toContainText('Second take')
  await page.getByRole('link', { name: 'Replay dive' }).click()
  await page.getByRole('button', { name: 'Auto swim' }).click()
  await expect(award).toContainText('Second take', { timeout: 37000 })
  await award.getByRole('link', { name: /Second take/ }).click()
  await page.getByRole('button', { name: /Look up/ }).click({ timeout: 8000 })
  await expect(award).toContainText('Contrast', { timeout: 15000 })
  await page.reload()
  await expect(award).toHaveCount(1)
  await expect(award).toContainText('Second take')
})

test('all reduced-motion world links open the matching case without downloading game code', async ({
  page,
}) => {
  const requested: string[] = []
  page.on('request', (r) => requested.push(r.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [i, slug] of slugs.entries()) {
    await page.goto('./#world/' + slug + '/second-take')
    await expect(page.locator('#case h1')).toHaveText(names[i])
    await expect(page.locator('.dive,.fragment-line')).toHaveCount(0)
  }
  expect(
    requested.some((r) =>
      /\/(?:Player|three.module|wallet|balance|clearing|parkway|shutter|Water)-[^/]+\.js/.test(r),
    ),
  ).toBe(false)
})
test('each portal earns one fragment and the last leads to Inside my head', async ({ page }) => {
  test.setTimeout(130000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#top')
  await expect(page.locator('.tile')).toHaveCount(9)
  test.skip((await page.locator('.replay').count()) === 0, 'WebGL 2 unavailable')
  for (const [i, slug] of slugs.entries()) {
    await page.goto('./#world/' + slug)
    await expect(page.locator(i < 6 ? '.dive[data-stage=ready]' : '.bench')).toBeVisible({
      timeout: 16000,
    })
    if (i < 6 && i !== 4) {
      await page.keyboard.press('e')
      await expect(page.locator('.studio')).toHaveAttribute('data-stage', 'play')
      await page.keyboard.press('p')
      await page.getByRole('button', { name: 'Restart' }).click()
      await expect(page.locator('.studio')).toHaveAttribute('data-stage', 'ready')
    }
    await page.getByText('Skip to case').first().click()
    await expect(page.locator('#case h1')).toHaveText(names[i])
    const line = page.locator('.fragment-line')
    await expect(line).toContainText(i + 1 + '/9')
    await expect(line.locator('a').last()).toHaveAttribute(
      'href',
      i === 8 ? '#inside' : '#void/' + slugs[i + 1],
    )
  }
  await page.reload()
  await expect(page.locator('.fragment-line')).toContainText('9/9')
})

test('Act 3 supports keyboard exploration, plain skills, gravity and reset', async ({ page }) => {
  await page.goto('./#inside')
  const lens = page.getByRole('application', { name: /X-ray/ })
  await lens.press('ArrowRight')
  await expect(lens.locator('clipPath circle')).toHaveAttribute('cx', '445')
  await page.locator('.mind-foot').getByRole('link', { name: 'Journey', exact: true }).click()
  await page.getByRole('button', { name: 'Walk forward' }).click()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { name: /Pavilion/ })).toBeVisible()
  await page.locator('.mind-foot').getByRole('link', { name: 'Skills', exact: true }).click()
  await page.getByRole('button', { name: 'Game design' }).press('ArrowRight')
  await expect(page.getByRole('heading', { name: 'Game design' })).toBeVisible()
  await page.getByRole('button', { name: 'Plain list' }).click()
  await expect(page.locator('.plain-skills ul')).toHaveCount(4)
  await page.locator('.mind-bar a[href="#playground"]').click()
  await page.getByRole('button', { name: 'Type breaker' }).click()
  await page.getByRole('button', { name: 'Break type' }).click()
  await page.getByRole('slider', { name: 'Gravity' }).press('Home')
  await expect(page.locator('.kinetics output')).toHaveText('-1.0g')
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.locator('.kinetics output')).toHaveText('1.0g')
})
test('boss pause and skip lead to interactive portfolio and a local PNG', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#boss')
  await page.getByRole('button', { name: 'Pause boss' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.getByRole('button', { name: 'Skip boss' }).click()
  await expect(page.locator('.end-note')).toBeVisible()
  await expect(page.locator('.restore')).toHaveCount(0, { timeout: 8000 })
  await expect(page.locator('.hero h1')).toHaveCount(1)
  await page.locator('.end-note a[href="#poster"]').click()
  await expect(page.locator('.print-room canvas')).toHaveAttribute('width', '1800')
  await expect(page.locator('.print-room canvas')).toHaveAttribute('height', '2400')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download', exact: true }).click(),
  ])
  expect(download.suggestedFilename()).toBe('Suriya_My_Path.png')
  await page.getByRole('button', { name: 'Close poster' }).click()
  await expect(page.locator('.end-note')).toBeVisible()
  await expect(page.locator('.restore')).toHaveCount(0)
})

test('music loads on demand and can be muted from the portfolio', async ({ page }) => {
  const tracks = new Set<string>()
  page.on('request', (r) => {
    if (r.url().endsWith('.mp3')) tracks.add(r.url())
  })
  await page.goto('./#top')
  const control = page.getByRole('button', { name: 'Sound', exact: true })
  await expect(control).toHaveAttribute('aria-pressed', 'false')
  expect(tracks.size).toEqual(0)
  await control.click()
  await expect.poll(() => tracks.size).toEqual(3)
  await expect(control).toHaveAttribute('aria-pressed', 'true')
  await control.click()
  await expect(control).toHaveAttribute('aria-pressed', 'false')
})
test('navigation layout fits narrow phones, landscape and laptop widths', async ({ page }) => {
  await page.goto('./#top')
  for (const [width, height] of [
    [320, 640],
    [375, 812],
    [667, 375],
    [768, 1024],
    [1024, 768],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const actions = page.locator('.hero-actions')
    await expect(actions).toBeVisible()
    expect(
      await actions.evaluate((el) => {
        const r = el.getBoundingClientRect()
        return (
          r.right <= innerWidth &&
          ![...document.querySelectorAll('.hero .role p,.hero .place,.hero .fuzz')].some(
            (other) => {
              const o = other.getBoundingClientRect()
              return o.left < r.right && r.left < o.right && o.top < r.bottom && r.top < o.bottom
            },
          )
        )
      }),
    ).toBeTruthy()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    ).toBeTruthy()
  }
})

test('brand filter, artwork, and direct case links', async ({ page }) => {
  await page.goto('./#work')
  await page.getByRole('button', { name: 'Branding', exact: true }).click()
  await expect(page.locator('.tile')).toHaveCount(3)
  for (const slug of ['rooh-afza', 'cleanie', 'nykaa-juniors']) {
    await page.locator('#tile-' + slug).click()
    await expect(page.locator('.study-index button')).toHaveCount(3)
    await page.locator('.proofs button').first().click()
    await expect(page.locator('.viewer img')).toHaveJSProperty('complete', true)
    expect(
      await page.locator('.viewer img').evaluate((img) => (img as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0)
    await page.keyboard.press('Escape')
    await page.locator('.study-top a').click()
    await expect(page.locator('#tile-' + slug)).toBeFocused()
  }
  await page.goto('./#work/nykaa-juniors')
  await page.reload()
  await expect(page.locator('#case h1')).toHaveText('Nykaa Juniors')
})

test('play and revisit the three integrated brand worlds', async ({ page }) => {
  test.setTimeout(70000)
  await page.goto('./#arcade')
  for (const slug of ['rooh-afza', 'cleanie', 'nykaa-juniors']) {
    await page.locator('.arc-gate[href="#arcade/' + slug + '"]').click()
    await expect(page.locator('.bench')).toBeVisible()
    await expect(page.locator('.bench')).toHaveJSProperty(
      'scrollWidth',
      await page.locator('.bench').evaluate((n) => n.clientWidth),
    )
    if (slug === 'rooh-afza') {
      for (const [i, n] of [3, 6, 4].entries())
        for (let k = 0; k < n; k++) await page.locator('.bench-tools button').nth(i).click()
    } else if (slug === 'cleanie') {
      for (const x of [2, 8, 4]) {
        const range = page.getByRole('slider')
        await range.press('Home')
        for (let i = 1; i < x; i++) await range.press('ArrowRight')
        await page.getByRole('button', { name: /Lock base/ }).click()
      }
    } else {
      for (const [i, k] of [
        [0, 1],
        [1, 4],
        [2, 3],
        [3, 4],
        [4, 5],
      ]) {
        await page.locator('.strips button').nth(i).click()
        await page.locator('.strips button').nth(k).click()
      }
    }
    await expect(page.locator('.brand-win')).toBeVisible()
    await expect(page.locator('.fragment-line a').first()).toHaveAttribute(
      'href',
      '#arcade/' + slug + '/second-take',
    )
    await page.keyboard.press('Escape')
    await expect(page.locator('.arc-field')).toBeVisible()
  }
  await page.reload()
  await expect(page.locator('.arc-count')).toContainText('3/9')
  await page.locator('.arc-gate[href="#arcade/rooh-afza"]').click()
  await page.getByRole('button', { name: 'Restart' }).click()
  await page.getByText('Skip to case').click()
  await expect(page.locator('.fragment-line')).toContainText('Realign the rose')
})
