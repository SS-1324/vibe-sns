package com.vibesns.site.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import com.vibesns.site.dto.MySitesResponse;
import com.vibesns.site.dto.SiteResponse;
import com.vibesns.site.dto.UpdateSiteRequest;
import com.vibesns.site.mapper.SiteInsert;
import com.vibesns.site.mapper.SiteMapper;
import com.vibesns.site.mapper.SiteRow;
import com.vibesns.theme.dto.TemplateResponse;
import com.vibesns.theme.service.Plans;
import com.vibesns.theme.service.ThemeService;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 웹사이트 만들기 · 편집 · 공개 · 대표 사이트 · 삭제 (PRD F18).
 * 무료 한도(사이트 수)와 프리미엄 템플릿은 화면이 아니라 여기서 검사한다.
 */
@Service
public class SiteService {

    public static final String DOMAIN = "vibe-sns.app";
    private static final String ID_PREFIX = "s-";
    private static final int TITLE_MAX = 40;
    private static final int DESCRIPTION_MAX = 100;
    // 표지 이미지: 우리 서비스 안의 예시 이미지 경로만 (테마 이미지와 같은 규칙)
    private static final Pattern LOCAL_IMAGE = Pattern.compile("^/mock/[a-z0-9-]+/[a-z0-9-]+\\.(svg|png|jpg|webp)$");
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private final SiteMapper siteMapper;
    private final MemberMapper memberMapper;
    private final ThemeService themeService;

    public SiteService(SiteMapper siteMapper, MemberMapper memberMapper, ThemeService themeService) {
        this.siteMapper = siteMapper;
        this.memberMapper = memberMapper;
        this.themeService = themeService;
    }

    // ── 조회 ──

    public MySitesResponse mine(Long memberId) {
        Long mainId = siteMapper.findMainSiteId(memberId);
        List<SiteResponse> sites = siteMapper.findByOwner(memberId, false).stream().map(SiteService::toResponse).toList();
        SiteRow main = mainId == null ? null : siteMapper.findById(mainId);
        return new MySitesResponse(sites, main == null ? null : publicId(main));
    }

    /** 다른 사람의 사이트: 공개한 것만. 본인이면 작성 중인 것도 */
    public List<SiteResponse> byOwner(Long ownerId, Long viewerId) {
        return siteMapper.findByOwner(ownerId, !ownerId.equals(viewerId)).stream().map(SiteService::toResponse).toList();
    }

    // ── 만들기 · 편집 ──

    @Transactional
    public SiteResponse create(Long memberId, String templateId) {
        if (templateId == null || templateId.isBlank()) throw invalid("templateId", "템플릿을 골라 주세요.");
        TemplateResponse template;
        try {
            template = themeService.template(templateId);
        } catch (ApiException e) {
            throw invalid("templateId", "없는 템플릿이에요.");
        }
        siteMapper.lockOwner(memberId);
        String plan = themeService.planOf(memberId);
        if ("premium".equals(template.tier()) && !Plans.PREMIUM.equals(plan)) {
            throw new ApiException(ErrorCode.PREMIUM_TEMPLATE);
        }
        List<Integer> used = siteMapper.findSlots(memberId);
        if (used.size() >= Plans.of(plan).maxSites()) throw new ApiException(ErrorCode.SITE_LIMIT);
        int slot = 1;
        while (used.contains(slot)) slot++;

        MemberRow me = memberMapper.findById(memberId);
        String title = cut(me.getName() + "의 " + template.name(), TITLE_MAX);
        SiteInsert insert = new SiteInsert(memberId, slot, template.id(), title, template.thumbnail());
        siteMapper.insert(insert);
        return toResponse(siteMapper.findById(insert.getSiteId()));
    }

    @Transactional
    public SiteResponse update(Long memberId, String siteId, UpdateSiteRequest body) {
        SiteRow site = own(memberId, siteId);
        String title = body.title() == null ? site.title() : body.title().strip();
        String description = body.description() == null ? site.description() : body.description().strip();
        String cover = body.coverImage() == null ? site.coverImage() : body.coverImage();
        if (site.published() && title.isBlank()) throw invalid("title", "공개한 사이트는 제목을 비울 수 없어요.");
        if (title.length() > TITLE_MAX) throw invalid("title", "제목은 " + TITLE_MAX + "자까지예요.");
        if (description.length() > DESCRIPTION_MAX) throw invalid("description", "소개는 " + DESCRIPTION_MAX + "자까지예요.");
        if (cover != null && !LOCAL_IMAGE.matcher(cover).matches()) throw invalid("coverImage", "고를 수 있는 이미지만 쓸 수 있어요.");
        siteMapper.update(site.siteId(), title, description, cover);
        return toResponse(siteMapper.findById(site.siteId()));
    }

    @Transactional
    public SiteResponse publish(Long memberId, String siteId) {
        SiteRow site = own(memberId, siteId);
        if (site.title().isBlank()) throw invalid("title", "제목을 적어야 공개할 수 있어요.");
        siteMapper.publish(site.siteId());
        return toResponse(siteMapper.findById(site.siteId()));
    }

    @Transactional
    public MySitesResponse setMain(Long memberId, String siteId) {
        siteMapper.updateMainSite(memberId, siteId == null ? null : own(memberId, siteId).siteId());
        return mine(memberId);
    }

    @Transactional
    public MySitesResponse delete(Long memberId, String siteId) {
        SiteRow site = own(memberId, siteId);
        if (site.siteId().equals(siteMapper.findMainSiteId(memberId))) siteMapper.updateMainSite(memberId, null);
        siteMapper.delete(site.siteId());
        return mine(memberId);
    }

    /** 탈퇴할 때 */
    public void forget(Long memberId) {
        siteMapper.updateMainSite(memberId, null);
        siteMapper.deleteAllOf(memberId);
    }

    // ── 도우미 ──

    /** 내 사이트만. 없거나 남의 사이트면 404 (있는지도 알려 주지 않는다) */
    private SiteRow own(Long memberId, String id) {
        Long siteId = siteId(id);
        SiteRow site = siteId == null ? null : siteMapper.findById(siteId);
        if (site == null || !Objects.equals(site.ownerId(), memberId)) throw new ApiException(ErrorCode.NOT_FOUND);
        return site;
    }

    private Long siteId(String id) {
        if (id == null) return null;
        if (id.startsWith(ID_PREFIX)) {
            try {
                return Long.parseLong(id.substring(ID_PREFIX.length()));
            } catch (NumberFormatException e) {
                return null;
            }
        }
        return siteMapper.findIdByExampleKey(id);
    }

    private static String publicId(SiteRow row) {
        return row.exampleKey() != null ? row.exampleKey() : ID_PREFIX + row.siteId();
    }

    /** 주소: 첫 사이트는 아이디, 두 번째부터 아이디-번호 */
    public static String subdomain(String handle, int slot) {
        return slot == 1 ? handle : handle + "-" + slot;
    }

    private static SiteResponse toResponse(SiteRow row) {
        return new SiteResponse(publicId(row), MemberResponse.publicId(row.ownerId(), row.ownerKey()), row.templateId(),
                row.title(), row.description(), row.coverImage(), subdomain(row.ownerHandle(), row.slot()),
                row.published(), row.updatedAt().atZone(ZoneId.systemDefault()).withZoneSameInstant(SEOUL)
                        .toOffsetDateTime().toString());
    }

    private static String cut(String text, int max) {
        return text.length() <= max ? text : text.substring(0, max);
    }

    private static ApiException invalid(String field, String message) {
        return new ApiException(ErrorCode.INVALID_INPUT, Map.of(field, message));
    }
}
