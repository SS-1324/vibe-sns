package com.vibesns.member.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.member.dto.HandleAvailability;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.dto.SignupRequest;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import com.vibesns.member.policy.AccountRules;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SignupService {

    private final MemberMapper memberMapper;
    private final PasswordEncoder passwordEncoder;

    public SignupService(MemberMapper memberMapper, PasswordEncoder passwordEncoder) {
        this.memberMapper = memberMapper;
        this.passwordEncoder = passwordEncoder;
    }

    /** 아이디 중복 확인. 형식이 틀려도 오류 대신 "쓸 수 없음 + 이유"로 알려 준다. */
    public HandleAvailability checkHandle(String handle) {
        String formatError = AccountRules.checkHandle(handle);
        if (formatError != null) return new HandleAvailability(false, formatError);
        if (AccountRules.isReserved(handle) || memberMapper.existsByHandle(handle)) {
            return new HandleAvailability(false, ErrorCode.HANDLE_TAKEN.getDefaultMessage());
        }
        return new HandleAvailability(true, "쓸 수 있는 아이디예요.");
    }

    @Transactional
    public MemberResponse signup(SignupRequest request) {
        String handle = request.handle() == null ? null : request.handle().strip();
        String name = request.name() == null ? null : request.name().strip();

        Map<String, String> errors = new LinkedHashMap<>();
        putIfError(errors, "handle", AccountRules.checkHandle(handle));
        putIfError(errors, "name", AccountRules.checkName(name));
        putIfError(errors, "password", AccountRules.checkPassword(request.password()));
        if (!Boolean.TRUE.equals(request.agreeTerms())) errors.put("agreeTerms", "약관에 동의해 주세요.");
        if (!errors.isEmpty()) throw new ApiException(ErrorCode.INVALID_INPUT, errors);

        if (AccountRules.isReserved(handle) || memberMapper.existsByHandle(handle)) {
            throw handleTaken();
        }

        MemberRow member = new MemberRow();
        member.setHandle(handle);
        member.setName(name);
        member.setPasswordHash(passwordEncoder.encode(request.password()));
        try {
            memberMapper.insert(member);
        } catch (DuplicateKeyException e) {
            // 위 확인과 저장 사이에 다른 사람이 같은 아이디로 가입한 경우: DB 고유 제약이 막는다
            throw handleTaken();
        }
        return MemberResponse.from(memberMapper.findById(member.getMemberId()));
    }

    private static ApiException handleTaken() {
        return new ApiException(ErrorCode.HANDLE_TAKEN, Map.of("handle", ErrorCode.HANDLE_TAKEN.getDefaultMessage()));
    }

    private static void putIfError(Map<String, String> errors, String field, String message) {
        if (message != null) errors.put(field, message);
    }
}
