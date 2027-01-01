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
