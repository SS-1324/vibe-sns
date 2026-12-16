package com.vibesns.member.dto;

/** 회원가입 요청. 형식 검사는 AccountRules로 서비스에서 한다 (화면과 같은 문구를 쓰기 위해). */
public record SignupRequest(String handle, String name, String password) {
}
