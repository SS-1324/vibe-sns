package com.vibesns.member.controller;

import com.vibesns.common.response.ApiResponse;
import com.vibesns.common.security.RefreshTokenCookie;
import com.vibesns.member.dto.AuthResponse;
import com.vibesns.member.dto.HandleChangeRequest;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.dto.PasswordChangeRequest;
import com.vibesns.member.dto.ProfileUpdateRequest;
import com.vibesns.member.dto.WithdrawRequest;
import com.vibesns.member.service.IssuedTokens;
import com.vibesns.member.service.MemberService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** 회원 정보 API (/api/v1/members/**). /me 아래는 로그인 필요, 다른 사람 프로필 조회는 공개 */
@RestController
@RequestMapping("/api/v1/members")
public class MemberController {

    private final MemberService memberService;
    private final RefreshTokenCookie cookie;

    public MemberController(MemberService memberService, RefreshTokenCookie cookie) {
        this.memberService = memberService;
        this.cookie = cookie;
    }

    @GetMapping("/me")
    public ApiResponse<MemberResponse> me(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(memberService.me(memberId));
    }

    @PatchMapping("/me")
    public ApiResponse<MemberResponse> updateProfile(@AuthenticationPrincipal Long memberId,
                                                     @RequestBody ProfileUpdateRequest request) {
        return ApiResponse.ok(memberService.updateProfile(memberId, request));
    }

    @PatchMapping("/me/handle")
    public ApiResponse<MemberResponse> changeHandle(@AuthenticationPrincipal Long memberId,
                                                    @RequestBody HandleChangeRequest request) {
        return ApiResponse.ok(memberService.changeHandle(memberId, request.handle()));
    }

    /** 다른 기기의 로그인은 끝나고, 지금 기기는 새 토큰(본문 + 쿠키)으로 이어진다 */
    @PatchMapping("/me/password")
    public ApiResponse<AuthResponse> changePassword(@AuthenticationPrincipal Long memberId,
                                                    @RequestBody PasswordChangeRequest request,
                                                    HttpServletResponse response) {
        IssuedTokens tokens = memberService.changePassword(memberId, request);
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.create(tokens.refreshToken()));
        return ApiResponse.ok(tokens.body());
    }

    // 본문(비밀번호)을 보내야 해서 DELETE 대신 POST를 쓴다
    @PostMapping("/me/withdraw")
    public ApiResponse<Void> withdraw(@AuthenticationPrincipal Long memberId, @RequestBody WithdrawRequest request,
                                      HttpServletResponse response) {
        memberService.withdraw(memberId, request.password());
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.clear());
        return ApiResponse.ok();
    }

    /** multipart 항목 이름: image (JPG · PNG, 5MB, 4096px 이하) */
    @PutMapping("/me/profile-image")
    public ApiResponse<MemberResponse> changeAvatar(@AuthenticationPrincipal Long memberId,
                                                    @RequestPart("image") MultipartFile image) {
        return ApiResponse.ok(memberService.changeAvatar(memberId, image));
    }

    @DeleteMapping("/me/profile-image")
    public ApiResponse<MemberResponse> removeAvatar(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(memberService.removeAvatar(memberId));
    }

    /** 회원 목록 · 검색(q) (공개) */
    @GetMapping
    public ApiResponse<java.util.List<MemberResponse>> list(@RequestParam(required = false) String q) {
        return ApiResponse.ok(memberService.list(q));
    }

    @GetMapping("/{id}")
    public ApiResponse<MemberResponse> profile(@PathVariable String id) {
        return ApiResponse.ok(memberService.profile(id));
    }
}
