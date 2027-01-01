import { randomUUID } from 'node:crypto'
import { expect } from '@playwright/test'

// 테스트마다 새 계정으로 가입한다. 아이디 · 비밀번호는 그때그때 만들고 어디에도 저장하지 않는다.
export async function signUp(page) {
  const handle = `t${randomUUID().replaceAll('-', '').slice(0, 12)}`
  const password = `a1${randomUUID()}`

  await page.goto('/signup')
  await page.getByLabel('아이디').fill(handle)
  await page.getByLabel('이름').fill('테스트')
  await page.getByLabel('비밀번호', { exact: false }).first().fill(password)
  await page.getByLabel('비밀번호 확인').fill(password)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: '가입하기' }).click()

  await expect(page.getByText('가입을 환영해요!')).toBeVisible()
  await expect(page).toHaveURL('/')
  return { handle }
}

// DM 상대 · 글쓴이로 쓸 계정을 화면 없이 API로 만든다 (page의 로그인 쿠키를 건드리지 않게 따로 요청한다)
export async function apiMember(playwright, baseURL) {
  const request = await playwright.request.newContext({ baseURL })
  const handle = `u${randomUUID().replaceAll('-', '').slice(0, 12)}`
  const password = `a1${randomUUID()}`
  await request.post('/api/v1/auth/signup', { data: { handle, name: '상대', password, agreeTerms: true } })
  const login = await request.post('/api/v1/auth/login', { data: { handle, password } })
  const { accessToken, member } = (await login.json()).data
  const headers = { Authorization: `Bearer ${accessToken}` }
  return {
    id: member.id,
    handle,
    write: async (text, quoteOf) => {
      const res = await request.post('/api/v1/posts', { headers, multipart: { text, ...(quoteOf ? { quoteOf } : {}) } })
      return (await res.json()).data
    },
    send: (to, content) => request.post(`/api/v1/dm/${to}/messages`, { headers, data: { kind: 'text', content } }),
    // 아이디로 회원 id를 찾는다
    find: async (q) => (await (await request.get(`/api/v1/members?q=${q}`)).json()).data[0].id,
  }
}
