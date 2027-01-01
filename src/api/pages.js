import { orNull, request } from './http.js'

// 공개한 개인 웹페이지 (PRD F21). 방문자 화면이 쓰는 파일이라, 앱의 다른 api 파일은 불러오지 않는다.

// 주소: 아이디 또는 아이디-번호. 실제 도메인(아이디.도메인)은 배포 때 정한다
export const pagePath = (subdomain) => `/w/${subdomain}`
export const toSiteUrl = (subdomain) => `${window.location.host}${pagePath(subdomain)}`

// { site, owner: { handle, name }, posts }. 없는 주소 · 공개하지 않은 사이트면 null, 서버에 닿지 못하면 ApiError
export const getPage = (address) => orNull(request(`/pages/${encodeURIComponent(address)}`, { anonymous: true }))
