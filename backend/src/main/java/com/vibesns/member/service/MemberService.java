package com.vibesns.member.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.id.PublicIds;
import com.vibesns.common.image.ImageCleaner;
import com.vibesns.common.image.ImageKind;
import com.vibesns.common.image.ImageStorage;
import com.vibesns.follow.mapper.FollowMapper;
import com.vibesns.notification.service.NotificationService;
import com.vibesns.dm.service.DmService;
import com.vibesns.site.service.SiteService;
import com.vibesns.theme.service.ThemeService;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.dto.PasswordChangeRequest;
import com.vibesns.member.dto.ProfileUpdateRequest;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import com.vibesns.member.policy.AccountRules;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** 마이페이지: 내 정보 · 다른 사람 프로필 · 프로필 편집 · 아이디 · 비밀번호 변경 · 탈퇴 */
@Service
public class MemberService {

    private final MemberMapper memberMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;
    private final ImageStorage imageStorage;
    private final PublicIds publicIds;
    private final FollowMapper followMapper;
    private final NotificationService notificationService;
    private final ThemeService themeService;
    private final SiteService siteService;
    private final DmService dmService;

    public MemberService(MemberMapper memberMapper, PasswordEncoder passwordEncoder, AuthService authService, PublicIds publicIds,
                         ImageStorage imageStorage, FollowMapper followMapper,
                         NotificationService notificationService, ThemeService themeService,
                         SiteService siteService, DmService dmService) {
        this.siteService = siteService;
        this.dmService = dmService;
        this.themeService = themeService;
        this.notificationService = notificationService;
        this.followMapper = followMapper;
        this.memberMapper = memberMapper;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
        this.imageStorage = imageStorage;
        this.publicIds = publicIds;
    }

    /** 프로필 이미지 바꾸기: 검사 · 새로 저장 → DB 저장 → (커밋 뒤) 옛 파일 삭제 */
    @Transactional
    public MemberResponse changeAvatar(Long memberId, MultipartFile file) {
        MemberRow member = active(memberId);
        String url = imageStorage.save(ImageCleaner.clean(file, ImageKind.PROFILE), ImageKind.PROFILE);
        memberMapper.updateAvatar(memberId, url);
        imageStorage.deleteLater(member.getAvatarUrl());
        return me(memberId);
    }

    @Transactional
    public MemberResponse removeAvatar(Long memberId) {
        MemberRow member = active(memberId);
        memberMapper.updateAvatar(memberId, null);
        imageStorage.deleteLater(member.getAvatarUrl());
        return me(memberId);
    }

    public MemberResponse me(Long memberId) {
        return MemberResponse.from(active(memberId));
    }

    /** 다른 사람 프로필. 화면 id("m-12")로 찾는다. 탈퇴한 회원은 찾을 수 없음 */
    /** 다른 사람 프로필 (활동 회원 · 예시 회원). id는 "m-12" 또는 예시 이름표 */
    public MemberResponse profile(String id) {
        MemberRow member = memberMapper.findById(publicIds.memberId(id));
        if (member == null || !member.isVisible()) throw new ApiException(ErrorCode.NOT_FOUND);
        return MemberResponse.from(member);
    }

    /** 보이는 회원 목록 (검색 · 받을 사람 고르기용, 최대 200명) */
    public List<MemberResponse> list() {
        return memberMapper.findVisible(200).stream().map(MemberResponse::from).toList();
    }

    @Transactional
    public MemberResponse updateProfile(Long memberId, ProfileUpdateRequest request) {
        active(memberId);
        String name = request.name() == null ? null : request.name().strip();
        String bio = request.bio() == null ? "" : request.bio().strip();
        String nameError = AccountRules.checkName(name);
        if (nameError != null) throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("name", nameError));
        if (bio.length() > AccountRules.BIO_MAX) {
            throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("bio", "소개는 160자까지 쓸 수 있어요."));
        }
        memberMapper.updateProfile(memberId, name, bio.isEmpty() ? null : bio);
        return me(memberId);
    }

    @Transactional
    public MemberResponse changeHandle(Long memberId, String rawHandle) {
        MemberRow member = active(memberId);
        String handle = rawHandle == null ? null : rawHandle.strip();
        String formatError = AccountRules.checkHandle(handle);
        if (formatError != null) throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("handle", formatError));
        if (handle.equals(member.getHandle())) {
            throw new ApiException(ErrorCode.SAME_HANDLE, Map.of("handle", ErrorCode.SAME_HANDLE.getDefaultMessage()));
        }
        if (AccountRules.isReserved(handle) || memberMapper.existsByHandle(handle)) throw handleTaken();
        try {
            memberMapper.updateHandle(memberId, handle);
        } catch (DuplicateKeyException e) {
            throw handleTaken();
        }
        return me(memberId);
    }

    /**
     * 비밀번호 변경: 지금 비밀번호를 확인하고(틀리면 로그인 실패와 같은 횟수로 센다),
     * 모든 기기의 로그인을 끝낸 뒤 지금 기기에만 새 토큰을 준다.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public IssuedTokens changePassword(Long memberId, PasswordChangeRequest request) {
        MemberRow member = active(memberId);
        LocalDateTime now = LocalDateTime.now();
        if (member.getLockedUntil() != null && member.getLockedUntil().isAfter(now)) {
            throw new ApiException(ErrorCode.ACCOUNT_LOCKED);
        }
        String newPassword = request.newPassword();
        String ruleError = AccountRules.checkPassword(newPassword);
        if (ruleError != null) throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("newPassword", ruleError));

        String current = request.currentPassword() == null ? "" : request.currentPassword();
        if (!passwordEncoder.matches(current, member.getPasswordHash())) {
            try {
                authService.recordFailure(memberId, now);
            } catch (ApiException e) {
                // 잠기면 잠금 안내, 아니면 "지금 비밀번호가 맞지 않아요"
                if (e.getErrorCode() == ErrorCode.ACCOUNT_LOCKED) throw e;
                throw new ApiException(ErrorCode.WRONG_PASSWORD,
                        Map.of("currentPassword", ErrorCode.WRONG_PASSWORD.getDefaultMessage()));
            }
        }
        if (current.equals(newPassword)) {
            throw new ApiException(ErrorCode.SAME_PASSWORD,
                    Map.of("newPassword", ErrorCode.SAME_PASSWORD.getDefaultMessage()));
        }

        memberMapper.resetFailedLogin(memberId);
        memberMapper.updatePassword(memberId, passwordEncoder.encode(newPassword));
        authService.logoutEverywhere(memberId);
        return authService.issue(memberMapper.findById(memberId));
    }

    /** 탈퇴: 비밀번호를 한 번 더 확인하고, 상태를 바꾸고 모든 기기의 로그인을 끝낸다 */
    @Transactional(noRollbackFor = ApiException.class)
    public void withdraw(Long memberId, String password) {
        MemberRow member = active(memberId);
        if (!passwordEncoder.matches(password == null ? "" : password, member.getPasswordHash())) {
            throw new ApiException(ErrorCode.WRONG_PASSWORD,
                    Map.of("password", ErrorCode.WRONG_PASSWORD.getDefaultMessage()));
        }
        memberMapper.withdraw(memberId);
        followMapper.deleteAllOf(memberId);
        notificationService.forget(memberId);
        dmService.forget(memberId);
        siteService.forget(memberId);
        themeService.forget(memberId);
        imageStorage.deleteLater(member.getAvatarUrl());
        authService.logoutEverywhere(memberId);
    }

    MemberRow active(Long memberId) {
        MemberRow member = memberId == null ? null : memberMapper.findById(memberId);
        if (member == null || !member.isActive()) throw new ApiException(ErrorCode.NOT_FOUND);
        return member;
    }

    private static ApiException handleTaken() {
        return new ApiException(ErrorCode.HANDLE_TAKEN, Map.of("handle", ErrorCode.HANDLE_TAKEN.getDefaultMessage()));
    }
}
