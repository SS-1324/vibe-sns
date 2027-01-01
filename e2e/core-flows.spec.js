import { expect, test } from '@playwright/test'
import { signUp } from './helpers.js'

// 발표에서 꼭 보여 줄 핵심 흐름 3개. 모두 새로고침한 뒤에도 남는지까지 본다 (서버에 저장됐다는 뜻).

// 2×2 PNG
const PHOTO = {
  name: 'photo.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP4z8AARAwQCgAf7gP9i18U1AAAAABJRU5ErkJggg==',
    'base64',
  ),
}

test('가입 → 사진과 함께 글쓰기 → 새로고침해도 남는다', async ({ page }) => {
  const { handle } = await signUp(page)

  await page.goto('/compose')
  await page.getByLabel('글 내용').fill('자동 테스트로 쓴 글')
  await page.getByLabel('올릴 사진 고르기').setInputFiles(PHOTO)
  await expect(page.getByAltText('첨부 사진 1')).toBeVisible()
  await page.getByRole('button', { name: '게시', exact: true }).click()
  await expect(page.getByText('게시했어요')).toBeVisible()

  await page.reload()
  const post = page.getByRole('link', { name: '테스트님의 글 보기' }).filter({ hasText: '@' + handle })
  await expect(post).toContainText('자동 테스트로 쓴 글')
  await expect(post).toBeVisible()
  await expect(post.getByText('내 글')).toBeVisible() // 로그인도 유지됐다

  // 올린 사진이 서버에서 실제로 내려온다
  const photo = post.locator('img[src*="/api/"]')
  await expect(photo).toHaveCount(1)
  await expect.poll(() => photo.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0)
})

const MIDNIGHT_BACKGROUND = 'rgb(15, 18, 38)' // 미드나잇 테마의 배경색 #0F1226

test('테마 받기 → 적용 → 새로고침해도 남는다', async ({ page }) => {
  await signUp(page)
  const body = page.locator('body')
  await expect(body).not.toHaveCSS('background-color', MIDNIGHT_BACKGROUND)

  await page.goto('/themes/midnight')
  await page.getByRole('button', { name: '무료로 받기' }).click()
  await page.getByRole('button', { name: '적용하기' }).click()
  await expect(page.getByRole('button', { name: '적용 중' })).toBeVisible()
  await expect(body).toHaveCSS('background-color', MIDNIGHT_BACKGROUND)

  await page.reload()
  await expect(page.getByRole('button', { name: '적용 중' })).toBeVisible()
  await expect(body).toHaveCSS('background-color', MIDNIGHT_BACKGROUND)
})

test('템플릿 고르기 → 편집 → 공개 → 새로고침해도 남는다', async ({ page }) => {
  const { handle } = await signUp(page)

  await page.goto('/sites/new')
  await page.getByRole('button', { name: '블로그 템플릿' }).click()
  await page.getByRole('button', { name: '이 템플릿으로 만들기' }).click()
  await expect(page).toHaveURL(/\/sites\/.+\/edit$/)

  await page.getByPlaceholder('사이트 제목').fill('자동 테스트 블로그')
  // 미리보기에 바로 반영된다
  await expect(page.getByLabel('모바일 미리보기')).toContainText('자동 테스트 블로그')
  await page.getByRole('button', { name: '공개하기' }).click()
  await expect(page.getByRole('dialog', { name: '공개 완료' })).toContainText(handle)

  await page.goto('/sites')
  await expect(page.getByText('자동 테스트 블로그')).toBeVisible()
  await expect(page.getByText('공개됨')).toBeVisible()
  await expect(page.getByText(handle)).toBeVisible()
})
