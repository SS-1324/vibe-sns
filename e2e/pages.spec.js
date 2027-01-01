import { expect, test } from '@playwright/test'
import { signUp } from './helpers.js'

// 개인 웹페이지 (PRD F21): 블록으로 꾸미고 /w/아이디로 공개한다

async function newSite(page, name = '블로그') {
  await page.goto('/sites/new')
  await page.getByRole('button', { name: `${name} 템플릿` }).click()
  await page.getByRole('button', { name: '이 템플릿으로 만들기' }).click()
  await expect(page).toHaveURL(/\/sites\/.+\/edit$/)
  await page.getByPlaceholder('사이트 제목').fill('내 페이지')
}

const add = (page, name) => page.getByRole('button', { name: `+ ${name}`, exact: true }).click()
const closeSheet = (page) => page.getByRole('button', { name: '계속 편집하기' }).click()

// 로그인하지 않은 다른 브라우저의 방문자
async function visitor(browser, baseURL) {
  const context = await browser.newContext({ baseURL })
  return context.newPage()
}

test('블록으로 꾸민 페이지가 로그인 없이 열리고, 적은 태그는 글자로 보인다', async ({ page, browser, baseURL }) => {
  const { handle } = await signUp(page)
  await newSite(page)
  const guest = await visitor(browser, baseURL)
  await guest.goto(`/w/${handle}`)
  await expect(guest.getByText('페이지를 찾을 수 없어요')).toBeVisible()

  const attack = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>'
  await page.getByLabel('글 블록').fill(attack)
  await add(page, '링크 버튼')
  await page.getByLabel('버튼 이름').fill('내 블로그')
  await page.getByLabel('링크 주소').fill('example.com/hi')
  await page.getByLabel('링크 주소').blur()
  await expect(page.getByLabel('링크 주소')).toHaveValue('https://example.com/hi')
  await page.getByRole('button', { name: '공개하기' }).click()
  const popup = page.waitForEvent('popup')
  await page.getByRole('link', { name: '페이지 열기' }).click()
  await expect((await popup).getByRole('heading', { name: '내 페이지' })).toBeVisible()

  const scripts = []
  guest.on('request', (r) => scripts.push(r.url()))
  await guest.goto(`/w/${handle}`)
  await expect(guest.getByRole('heading', { name: '내 페이지' })).toBeVisible()
  await expect(guest.getByText(attack)).toBeVisible()
  expect(await guest.evaluate(() => window.hacked)).toBeUndefined()
  const link = guest.getByRole('link', { name: '내 블로그' })
  await expect(link).toHaveAttribute('href', 'https://example.com/hi')
  await expect(link).toHaveAttribute('rel', /noopener/)
  // 비어 있는 블록(내 SNS 글)은 방문자에게 보이지 않고, SNS 앱은 받지 않는다
  await expect(guest.getByText('글을 쓰면 최근 글 3개')).toHaveCount(0)
  expect(scripts.some((url) => url.includes('AppRoot'))).toBe(false)

  // 위험한 링크는 공개되지 않는다
  await closeSheet(page)
  await page.getByLabel('링크 주소').fill('javascript:alert(1)')
  await page.getByLabel('링크 주소').blur()
  await page.getByRole('button', { name: '변경 내용 공개' }).click()
  await expect(page.getByRole('alert')).toContainText('https://')
  await guest.reload()
  await expect(link).toHaveAttribute('href', 'https://example.com/hi')
})

test('블록을 더하고 옮기고 지우면 미리보기에 바로 보이고 새로고침해도 남는다', async ({ page }) => {
  await signUp(page)
  await newSite(page)
  const names = page.getByRole('list', { name: '블록 목록' }).locator('strong')
  await expect(names).toHaveText(['제목', '글', '구분선', '제목', '내 SNS 글'])

  await add(page, '갤러리')
  await page.getByRole('button', { name: /^사진 넣기/ }).click()
  await page.getByRole('button', { name: '예시 이미지 2', exact: true }).click()
  await expect(page.getByLabel('모바일 미리보기').locator('img[src="/mock/photos/p2.svg"]')).toBeVisible()
  await page.getByRole('button', { name: '6번째 갤러리 위로' }).click()
  await page.getByRole('button', { name: '3번째 구분선 지우기' }).click()
  await expect(names).toHaveText(['제목', '글', '제목', '갤러리', '내 SNS 글'])
  await page.getByRole('button', { name: '되돌리기' }).click()
  await expect(names).toHaveText(['제목', '글', '구분선', '제목', '갤러리', '내 SNS 글'])

  await page.reload()
  await expect(names).toHaveText(['제목', '글', '구분선', '제목', '갤러리', '내 SNS 글'])
  await expect(page.getByLabel('모바일 미리보기').locator('img[src="/mock/photos/p2.svg"]')).toBeVisible()

  for (let i = 6; i < 30; i++) await add(page, '구분선')
  await expect(page.getByRole('button', { name: '+ 구분선', exact: true })).toBeDisabled()
})

test('사진과 테마를 넣고, 고친 내용은 다시 공개해야 보이고, 공개 취소 · 삭제하면 닫힌다', async ({ page, browser, baseURL }) => {
  const { handle } = await signUp(page)
  await page.goto('/themes/midnight')
  await page.getByRole('button', { name: '무료로 받기' }).click()
  await page.getByRole('button', { name: '적용하기' }).click()
  await expect(page.getByRole('button', { name: '적용 중' })).toBeVisible()

  await newSite(page, '영상·그림 갤러리')
  await page.getByRole('radio', { name: '내 테마 (미드나잇)' }).click()
  // 사진 두 장을 한 번에 올린다 (브라우저에서 실제 PNG를 만든다)
  const buffer = Buffer.from(
    await page.evaluate(() => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 40 })
      canvas.getContext('2d').fillRect(0, 0, 30, 40)
      return canvas.toDataURL('image/png').split(',')[1]
    }),
    'base64',
  )
  const file = (name) => ({ name, mimeType: 'image/png', buffer })
  await page.getByRole('button', { name: /^사진 넣기/ }).click()
  await page.getByLabel('올릴 사진 고르기').setInputFiles([file('a.png'), file('b.png')])
  await expect(page.getByRole('button', { name: '사진 넣기 2/12' })).toBeVisible()
  await page.getByRole('button', { name: '공개하기' }).click()
  await closeSheet(page)

  const guest = await visitor(browser, baseURL)
  await guest.goto(`/w/${handle}`)
  const photos = guest.locator('img[src^="/api/v1/images/site/"]')
  await expect(photos).toHaveCount(2)
  await expect.poll(() => photos.first().evaluate((img) => img.naturalWidth)).toBe(60)
  await expect(guest.locator('#root > div')).toHaveCSS('background-color', 'rgb(15, 18, 38)')

  await page.getByPlaceholder('사이트 제목').fill('고친 제목')
  await expect(page.getByText('고친 내용은 아직 방문자에게 보이지 않아요.')).toBeVisible()
  await page.waitForTimeout(900) // 자동 저장
  await guest.reload()
  await expect(guest.getByRole('heading', { name: '내 페이지' })).toBeVisible()
  await page.getByRole('button', { name: '변경 내용 공개' }).click()
  await closeSheet(page)
  await guest.reload()
  await expect(guest.getByRole('heading', { name: '고친 제목' })).toBeVisible()

  await page.getByRole('button', { name: '공개 취소' }).click()
  await page.getByRole('button', { name: '공개 취소하기' }).click()
  await expect(page.getByText('작성 중')).toBeVisible()
  await guest.reload()
  await expect(guest.getByText('페이지를 찾을 수 없어요')).toBeVisible()

  const photo = await page.locator('img[src^="/api/v1/images/site/"]').first().getAttribute('src')
  await page.getByRole('button', { name: '사이트 삭제' }).click()
  await page.getByRole('button', { name: '완전히 삭제' }).click()
  await expect(page.getByText('아직 만든 사이트가 없어요')).toBeVisible()
  expect((await guest.request.get(photo)).status()).toBe(404)
})

test('다른 사람 프로필의 사이트 창에서도 소개 글이 페이지 색 그대로 보인다', async ({ page }) => {
  await signUp(page)
  await page.goto('/users/minji')
  await page.getByRole('button', { name: /메인 웹/ }).click()
  await expect(page.getByLabel('모바일 미리보기').locator('header p')).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(page.getByRole('link', { name: '페이지 열기' })).toHaveAttribute('href', '/w/minji')
})
