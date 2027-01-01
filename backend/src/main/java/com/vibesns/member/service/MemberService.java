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
import com.vibesns.post.service.PostService;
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
import java.util.Locale;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** 마이페이지: 내 정보 · 다른 사람 프로필 · 프로필 편집 · 아이디 · 비밀번호 변경 · 탈퇴 */
@Service
public class MemberService {

    private static final int MAX_SEARCH = 50;
    private static final int SEARCH_LIMIT = 50;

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
    private final PostService postService;

    public MemberService(MemberMapper memberMapper, PasswordEncoder passwordEncoder, AuthService authService, PublicIds publicIds,
                         ImageStorage imageStorage, FollowMapper followMapper,
                         NotificationService notificationService, ThemeService themeService,
                         SiteService siteService, DmService dmService, PostService postService) {
        this.postService = postService;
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

    /** 다른 사람 프로필 (활동 회원 · 예시 회원). id는 "m-12" 또는 예시 이름표 */
    public MemberResponse profile(String id) {
        MemberRow member = memberMapper.findById(publicIds.memberId(id));
        if (member == null || !member.isVisible()) throw new ApiException(ErrorCode.NOT_FOUND);
        return MemberResponse.from(member);
    }

    /** 검색어가 있으면 이름 · 아이디 · 소개로 찾은 회원(최대 50명), 없으면 먼저 가입한 200명 */
    public List<MemberResponse> list(String query) {
        String q = query == null ? "" : query.strip().toLowerCase(Locale.ROOT);
        if (q.length() > MAX_SEARCH) {
            throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("q", "검색어는 " + MAX_SEARCH + "자까지 쓸 수 있어요."));
        }
        if (!q.isEmpty()) {
            String pattern = q.replace("!", "!!").replace("%", "!%").replace("_", "!_");
            return memberMapper.search(pattern, SEARCH_LIMIT).stream().map(MemberResponse::from).toList();
        }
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
        requireUnlocked(member);
        String newPassword = request.newPassword();
        String ruleError = AccountRules.checkPassword(newPassword);
        if (ruleError != null) throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("newPassword", ruleError));

        String current = request.currentPassword() == null ? "" : request.currentPassword();
        confirmPassword(member, current, "currentPassword");
        if (current.equals(newPassword)) {
            throw new ApiException(ErrorCode.SAME_PASSWORD,
                    Map.of("newPassword", ErrorCode.SAME_PASSWORD.getDefaultMessage()));
        }

        memberMapper.resetFailedLogin(memberId);
        memberMapper.updatePassword(memberId, passwordEncoder.encode(newPassword));
        authService.logoutEverywhere(memberId);
        return authService.issue(memberMapper.findById(memberId));
    }

    /**
     * 탈퇴: 비밀번호를 한 번 더 확인하고(틀린 횟수는 로그인과 함께 센다), 상태를 바꾸고 모든 기기의 로그인을 끝낸다.
     * 글은 숨긴 채 남기고(다른 사람의 인용 · DM 기록이 깨지지 않게) 올린 사진은 지운다.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public void withdraw(Long memberId, String password) {
        MemberRow member = active(memberId);
        requireUnlocked(member);
        confirmPassword(member, password == null ? "" : password, "password");
        memberMapper.withdraw(memberId);
        followMapper.deleteAllOf(memberId);
        notificationService.forget(memberId);
        dmService.forget(memberId);
        siteService.forget(memberId);
        themeService.forget(memberId);
        postService.forgetPhotos(memberId);
        imageStorage.deleteLater(member.getAvatarUrl());
        authService.logoutEverywhere(memberId);
    }

    private static void requireUnlocked(MemberRow member) {
        if (member.getLockedUntil() != null && member.getLockedUntil().isAfter(LocalDateTime.now())) {
            throw new ApiException(ErrorCode.ACCOUNT_LOCKED);
        }
    }

    /** 지금 비밀번호 확인. 틀리면 로그인 실패와 같은 횟수로 세고, 잠기면 잠금 안내 · 아니면 field에 "맞지 않아요" */
    private void confirmPassword(MemberRow member, String password, String field) {
        if (passwordEncoder.matches(password, member.getPasswordHash())) return;
        try {
            authService.recordFailure(member.getMemberId(), LocalDateTime.now());
        } catch (ApiException e) {
            if (e.getErrorCode() == ErrorCode.ACCOUNT_LOCKED) throw e;
            throw new ApiException(ErrorCode.WRONG_PASSWORD,
                    Map.of(field, ErrorCode.WRONG_PASSWORD.getDefaultMessage()));
        }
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
