package com.vibesns.theme.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.id.PublicIds;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.theme.dto.MyThemesResponse;
import com.vibesns.theme.dto.TemplateResponse;
import com.vibesns.theme.dto.ThemeResponse;
import com.vibesns.theme.mapper.TemplateRow;
import com.vibesns.theme.mapper.ThemeMapper;
import com.vibesns.theme.mapper.ThemeRow;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 테마 마켓 · 템플릿 · 요금제 · 받은 테마 · 적용 테마 (PRD F17).
 * 결제는 가짜다: 돈은 오가지 않고 기록만 남긴다. 권한(유료 테마 · 적용)은 서버가 검사한다.
 */
@Service
public class ThemeService {

    public static final String DEFAULT_ID = "default";
    public static final String DEFAULT_NAME = "기본";
    private static final String OFFICIAL = "official";
    private static final Set<String> METHODS = Set.of("card", "easy", "phone");

    private final ThemeMapper themeMapper;
    private final ThemeDesignSanitizer sanitizer;
    private final PublicIds publicIds;

    public ThemeService(ThemeMapper themeMapper, ThemeDesignSanitizer sanitizer, PublicIds publicIds) {
        this.themeMapper = themeMapper;
        this.sanitizer = sanitizer;
        this.publicIds = publicIds;
    }

    // ── 마켓 ──

    /** 마켓: 심사를 통과한 테마만. category: all · official · creator · free · paid, sort: popular · newest */
    public List<ThemeResponse> market(String category, String sort) {
        Predicate<ThemeRow> filter = switch (category == null ? "all" : category) {
            case "official" -> ThemeRow::official;
            case "creator" -> t -> !t.official();
            case "free" -> t -> t.price() == 0;
            case "paid" -> t -> t.price() > 0;
            default -> t -> true;
        };
        Comparator<ThemeRow> order = "newest".equals(sort)
                ? Comparator.comparing(ThemeRow::createdAt).reversed()
                : Comparator.comparingInt(ThemeRow::sales).reversed();
        return themeMapper.findThemes("approved", null).stream().filter(filter).sorted(order).map(this::toResponse).toList();
    }

    /** 만든 사람의 테마. 심사 대기 · 반려는 만든 사람 자신에게만 보인다 */
    public List<ThemeResponse> byCreator(String creator, Long viewerId) {
        Long creatorId = publicIds.memberId(creator);
        String status = creatorId.equals(viewerId) ? null : "approved";
        return themeMapper.findThemes(status, creatorId).stream().map(this::toResponse).toList();
    }

    /** 테마 하나. 심사를 통과하지 않은 테마는 만든 사람만 볼 수 있다 */
    public ThemeResponse get(String id, Long viewerId) {
        ThemeRow row = themeMapper.findTheme(id);
        if (row == null || (!"approved".equals(row.status()) && !java.util.Objects.equals(row.creatorId(), viewerId))) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        return toResponse(row);
    }

    public List<TemplateResponse> templates() {
        return themeMapper.findTemplates().stream().map(ThemeService::toResponse).toList();
    }

    public TemplateResponse template(String id) {
        TemplateRow row = themeMapper.findTemplate(id);
        if (row == null) throw new ApiException(ErrorCode.NOT_FOUND);
        return toResponse(row);
    }

    // ── 내 요금제 · 테마 ──

    public MyThemesResponse mine(Long memberId) {
        String appliedId = themeMapper.findAppliedThemeId(memberId);
        ThemeRow applied = appliedId == null ? null : themeMapper.findTheme(appliedId);
        return new MyThemesResponse(themeMapper.findPlan(memberId), themeMapper.findOwnedIds(memberId),
                applied == null ? DEFAULT_ID : applied.themeId(), applied == null ? DEFAULT_NAME : applied.name(),
                applied == null ? null : sanitizer.sanitize(applied.designJson()));
    }

    /** 받기(무료) · 구매(유료, 가짜 결제). 이미 받은 테마면 그대로 */
    @Transactional
    public MyThemesResponse acquire(Long memberId, String themeId, String method) {
        ThemeRow theme = themeMapper.findTheme(themeId);
        if (theme == null || !"approved".equals(theme.status())) throw new ApiException(ErrorCode.NOT_FOUND);
        themeMapper.lockMember(memberId);
        if (themeMapper.owns(memberId, themeId)) return mine(memberId);
        if (theme.price() > 0) {
            themeMapper.insertPayment(memberId, "theme", themeId, theme.price(), checkMethod(method));
        }
        themeMapper.insertOwned(memberId, themeId);
        return mine(memberId);
    }

    /** 적용: 받은 테마만. null · "default"면 기본 테마 */
    @Transactional
    public MyThemesResponse apply(Long memberId, String themeId) {
        if (themeId == null || themeId.isBlank() || DEFAULT_ID.equals(themeId)) {
            themeMapper.updateAppliedTheme(memberId, null);
            return mine(memberId);
        }
        if (!themeMapper.owns(memberId, themeId)) {
            throw new ApiException(ErrorCode.THEME_NOT_OWNED,
                    Map.of("themeId", ErrorCode.THEME_NOT_OWNED.getDefaultMessage()));
        }
        themeMapper.updateAppliedTheme(memberId, themeId);
        return mine(memberId);
    }

    /** 프리미엄 시작 (가짜 결제) */
    @Transactional
    public MyThemesResponse upgrade(Long memberId, String method) {
        themeMapper.lockMember(memberId);
        if (Plans.PREMIUM.equals(themeMapper.findPlan(memberId))) return mine(memberId);
        themeMapper.insertPayment(memberId, "plan", Plans.PREMIUM, Plans.of(Plans.PREMIUM).price(), checkMethod(method));
        themeMapper.updatePlan(memberId, Plans.PREMIUM);
        return mine(memberId);
    }

    /** 시연을 처음부터 다시 하기 위한 "무료로 되돌리기" */
    @Transactional
    public MyThemesResponse downgrade(Long memberId) {
        themeMapper.updatePlan(memberId, Plans.FREE);
        return mine(memberId);
    }

    public String planOf(Long memberId) {
        return themeMapper.findPlan(memberId);
    }

    /** 개인 웹페이지에 입힐 테마: 받은 테마만 */
    public boolean owns(Long memberId, String themeId) {
        return themeMapper.owns(memberId, themeId);
    }

    /** 안전 검사를 마친 테마 (이름 · 디자인). 심사 상태와 상관없이 이미 입힌 페이지에 쓴다 */
    public ThemeResponse themeOf(String themeId) {
        return toResponse(themeMapper.findTheme(themeId));
    }

    /** 탈퇴할 때 */
    public void forget(Long memberId) {
        themeMapper.updateAppliedTheme(memberId, null);
        themeMapper.updatePlan(memberId, Plans.FREE);
        themeMapper.deleteOwnedOf(memberId);
        themeMapper.deletePaymentsOf(memberId);
    }

    private static String checkMethod(String method) {
        if (method == null || !METHODS.contains(method)) {
            throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("method", "결제 방법을 골라 주세요."));
        }
        return method;
    }

    private ThemeResponse toResponse(ThemeRow row) {
        String creator = row.official() || row.creatorId() == null ? OFFICIAL
                : MemberResponse.publicId(row.creatorId(), row.creatorKey());
        return new ThemeResponse(row.themeId(), row.name(), creator, row.official(), row.price(), row.sales(),
                row.status(), row.rejectReason(), row.createdAt().toString(), row.description(), sanitizer.sanitize(row.designJson()));
    }

    private static TemplateResponse toResponse(TemplateRow row) {
        return new TemplateResponse(row.templateId(), row.name(), row.kind(), row.thumbnail(), row.tier(),
                row.description());
    }
}
