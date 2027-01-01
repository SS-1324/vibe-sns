import { expect, test } from '@playwright/test'
import { apiMember, signUp } from './helpers.js'

// 10차에서 고친 버그가 다시 생기지 않는지 본다 (PRD 4절 "10차 수정 · 글 삭제").

// 프로필의 "글" 숫자
const postCountOf = (page) => page.getByRole('listitem').filter({ hasText: /^\d+글$/ }).locator('b')

test('검색창에 한글을 조합해 쳐도 깨지지 않는다', async ({ page }) => {
  await signUp(page)
  await page.goto('/search')
  const box = page.getByRole('searchbox', { name: '검색어' })
  await box.click()
  // 한글 입력기가 하는 일을 그대로: 조합 중인 글자를 바꾸다가 확정한다
  const cdp = await page.context().newCDPSession(page)
  for (const steps of [['ㅎ', '하', '한'], ['ㄱ', '그', '글']]) {
    for (const text of steps) {
      await cdp.send('Input.imeSetComposition', { text, selectionStart: 1, selectionEnd: 1 })
      await page.waitForTimeout(60) // 사람이 치는 간격. 화면이 다시 그려질 틈을 준다
    }
    await cdp.send('Input.insertText', { text: steps.at(-1) })
  }
  await expect(box).toHaveValue('한글')
  await expect(page).toHaveURL(/q=%ED%95%9C%EA%B8%80/)

  // 지우기 · 다른 곳에서 검색 화면으로 다시 들어오기도 그대로 된다
  await page.getByRole('button', { name: '검색어 지우기' }).click()
  await expect(box).toHaveValue('')
  await box.fill('테마')
  await page.getByRole('navigation', { name: '하단 메뉴' }).getByRole('link', { name: '검색' }).click()
  await expect(box).toHaveValue('')
})

test('DM 전송이 실패하면 알려 주고 쓰던 글을 남긴다', async ({ page, playwright, baseURL }) => {
  const friend = await apiMember(playwright, baseURL)
  await signUp(page)
  await page.goto(`/messages/${friend.id}`)
  await page.route('**/dm/*/messages', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()))
  const input = page.getByLabel('메시지 입력')
  await input.fill('안녕')
  await page.getByRole('button', { name: '보내기', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('서버에 연결하지 못했어요')
  await expect(input).toHaveValue('안녕')
})

async function newBlog(page) {
  await page.goto('/sites/new')
  await page.getByRole('button', { name: '블로그 템플릿' }).click()
  await page.getByRole('button', { name: '이 템플릿으로 만들기' }).click()
  return page.getByPlaceholder('사이트 제목')
}

test('사이트 자동 저장: 바로 새로고침해도 남고, 실패하면 알려 준다', async ({ page }) => {
  await signUp(page)
  const title = await newBlog(page)
  await title.fill('바로 새로고침')
  await page.reload()
  await expect(title).toHaveValue('바로 새로고침')

  await page.route('**/members/me/sites/*', (r) => (r.request().method() === 'PATCH' ? r.abort() : r.continue()))
  await title.fill('저장 실패')
  await expect(page.getByRole('alert')).toContainText('서버에 연결하지 못했어요')

  // 다시 연결된 뒤 소개만 고쳐도, 실패했던 제목까지 함께 저장된다
  await page.unroute('**/members/me/sites/*')
  await page.getByPlaceholder('어떤 사이트인지').fill('소개')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.reload()
  await expect(title).toHaveValue('저장 실패')
})

test('공개한 사이트의 제목은 비울 수 없다', async ({ page }) => {
  await signUp(page)
  const title = await newBlog(page)
  await title.fill('공개할 제목')
  await page.getByRole('button', { name: '공개하기' }).click()
  await page.getByRole('button', { name: '계속 편집하기' }).click()
  await title.fill('')
  await expect(page.getByRole('alert')).toContainText('제목을 비울 수 없어요')
  await page.waitForTimeout(900) // 자동 저장(0.6초)이 지나도 저장되지 않는다
  await page.reload()
  await expect(title).toHaveValue('공개할 제목')
})

test('서버에 닿지 않을 때 로그아웃해도 다시 로그인되지 않는다', async ({ page }) => {
  await signUp(page)
  await page.goto('/settings')
  await page.route('**/auth/logout', (r) => r.abort())
  await page.getByRole('button', { name: '로그아웃' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/')
  await expect(page).toHaveURL(/\/(login|welcome)$/)

  // 다시 연결되면 서버의 로그인도 끝낸다
  await page.unroute('**/auth/logout')
  const done = page.waitForResponse((r) => r.url().endsWith('/auth/logout') && r.ok())
  await page.goto('/')
  await done
  await expect.poll(async () => (await page.context().cookies()).some((c) => c.name === 'vibe_rt')).toBe(false)
})

test('글 상세에서 뒤로 가면 보던 글과 위치가 그대로다', async ({ page, playwright, baseURL }) => {
  const friend = await apiMember(playwright, baseURL)
  await signUp(page)
  for (let i = 1; i <= 27; i++) await friend.write(`글 ${i}번`)
  await page.goto(`/users/${friend.id}`)

  // 프로필 글 수는 불러온 20개가 아니라 전체
  const count = postCountOf(page)
  await expect(count).toHaveText('27')

  await page.getByRole('button', { name: '더 불러오기' }).click()
  const card = page.getByRole('link', { name: '상대님의 글 보기' }).filter({ hasText: '글 4번' })
  await card.scrollIntoViewIfNeeded()
  await card.getByRole('button', { name: '좋아요' }).click()
  await expect(card.getByRole('button', { name: '좋아요' })).toHaveAttribute('aria-pressed', 'true')
  const before = (await card.boundingBox()).y

  await card.getByText('글 4번').click()
  await expect(page).toHaveURL(/\/posts\//)
  await expect(page.getByRole('heading', { name: '게시물 상세' })).toBeAttached()
  await page.goBack()

  await expect(card).toBeVisible()
  await expect.poll(async () => Math.abs((await card.boundingBox()).y - before)).toBeLessThan(5)
  await expect(card.getByRole('button', { name: '좋아요' })).toHaveAttribute('aria-pressed', 'true') // 방금 누른 것도 남는다
  await expect(count).toHaveText('27')
})

test('"이전 메시지 보기"를 두 번 눌러도 겹치지 않는다', async ({ page, playwright, baseURL }) => {
  const friend = await apiMember(playwright, baseURL)
  const { handle } = await signUp(page)
  const me = await friend.find(handle)
  for (let i = 1; i <= 120; i++) await friend.send(me, `번호${i}`)
  await page.goto(`/messages/${friend.id}`)
  await page.route('**/messages?before*', async (r) => {
    await new Promise((done) => setTimeout(done, 300)) // 느린 서버
    await r.continue()
  })
  const bubbles = page.getByText(/^번호\d+$/)
  await expect(bubbles).toHaveCount(50)
  await page.getByRole('button', { name: '이전 메시지 보기' }).dblclick()
  await expect(page.getByText('번호21', { exact: true })).toBeVisible()
  await page.waitForTimeout(500) // 두 번째 요청이 있었다면 도착할 시간
  const texts = await bubbles.allTextContents()
  expect(texts).toHaveLength(100)
  expect(new Set(texts).size).toBe(100)
})

test('불러오지 못하면 "없어요"가 아니라 다시 시도를 보여 준다', async ({ page }) => {
  await signUp(page)
  const failed = page.getByRole('alert').filter({ hasText: '불러오지 못했어요' })
  const retry = page.getByRole('button', { name: '다시 시도' })

  for (const [path, api, shown] of [
    ['/posts/post-6', '**/api/v1/posts/post-6', 'AI랑 같이 그림'],
    ['/search?q=AI&tab=posts', '**/api/v1/posts/search*', '점프하는 고양이'],
    ['/users/haneul', '**/api/v1/members/haneul', '@haneul'],
    ['/sites', '**/api/v1/members/me/sites', '아직 만든 사이트가 없어요'],
  ]) {
    await page.route(api, (r) => r.abort())
    if (path === '/users/haneul') await page.route('**/api/v1/members', (r) => r.abort())
    await page.goto(path)
    await expect(failed, path).toBeVisible()
    await expect(page.getByText(/찾을 수 없어요|결과가 없어요|아직 만든 사이트가 없어요/), path).toHaveCount(0)
    await page.unrouteAll()
    await retry.click()
    await expect(page.getByText(shown).first(), path).toBeVisible()
    await expect(failed, path).toHaveCount(0)
  }
})

test('내 글을 지우면 어디에서도 보이지 않는다', async ({ page, playwright, baseURL }) => {
  const friend = await apiMember(playwright, baseURL)
  const { handle } = await signUp(page)
  await page.goto('/compose')
  await page.getByLabel('글 내용').fill('지울 글')
  await page.getByRole('button', { name: '게시', exact: true }).click()
  await expect(page.getByText('게시했어요')).toBeVisible()

  // 친구가 내 글을 인용하고, 나는 그 글을 친구에게 DM으로 공유해 둔다
  await page.goto('/profile')
  await expect(postCountOf(page)).toHaveText('1')
  const mine = page.getByRole('link', { name: '테스트님의 글 보기' }).filter({ hasText: '@' + handle })
  await mine.getByText('지울 글').click()
  await expect(page).toHaveURL(/\/posts\/p-/)
  const postId = page.url().split('/').pop()
  const quote = await friend.write('인용한 글', postId)

  // 남의 글에는 삭제 메뉴가 없다
  await page.goto(`/posts/${quote.id}`)
  await expect(page.getByText('인용한 글', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '글 더 보기' })).toHaveCount(0)

  // 취소하면 그대로, 삭제를 누르면 사라진다
  await page.goto('/profile')
  await mine.getByRole('button', { name: '글 더 보기' }).click()
  await page.getByRole('button', { name: '삭제', exact: true }).click()
  await page.getByRole('button', { name: '취소' }).click()
  await expect(mine).toBeVisible()
  await mine.getByRole('button', { name: '글 더 보기' }).click()
  await page.getByRole('button', { name: '삭제', exact: true }).click()
  await page.getByRole('button', { name: '완전히 삭제' }).click()
  await expect(mine).toHaveCount(0)
  await expect(postCountOf(page)).toHaveText('0')
  await page.reload()
  await expect(page.getByText('아직 쓴 글이 없어요')).toBeVisible()

  await page.goto(`/posts/${quote.id}`)
  await expect(page.getByText('삭제된 글이에요')).toBeVisible()
  await page.goto(`/posts/${postId}`)
  await expect(page.getByText('글을 찾을 수 없어요')).toBeVisible()
})
