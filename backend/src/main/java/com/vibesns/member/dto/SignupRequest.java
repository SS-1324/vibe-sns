package com.vibesns.member.dto;

/**
 * 회원가입 요청. 형식 검사는 AccountRules로 서비스에서 한다 (화면과 같은 문구를 쓰기 위해).
 * agreeTerms: 이용약관 · 개인정보 처리방침에 동의했는지 (true여야 가입된다)
 */
public record SignupRequest(String handle, String name, String password, Boolean agreeTerms) {
}
