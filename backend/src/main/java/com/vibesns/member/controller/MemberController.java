package com.vibesns.member.controller;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.response.ApiResponse;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 회원 정보 API (/api/v1/members/**) */
@RestController
@RequestMapping("/api/v1/members")
public class MemberController {

    private final MemberMapper memberMapper;

    public MemberController(MemberMapper memberMapper) {
        this.memberMapper = memberMapper;
    }

    /** 내 정보. 토큰 필터가 넣어 둔 회원 번호로 찾는다 */
    @GetMapping("/me")
    public ApiResponse<MemberResponse> me(@AuthenticationPrincipal Long memberId) {
        MemberRow member = memberMapper.findById(memberId);
        if (member == null) throw new ApiException(ErrorCode.NOT_FOUND);
        return ApiResponse.ok(MemberResponse.from(member));
    }
}
