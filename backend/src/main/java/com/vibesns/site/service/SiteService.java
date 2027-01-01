package com.vibesns.site.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.image.ImageCleaner;
import com.vibesns.common.image.ImageKind;
import com.vibesns.common.image.ImageStorage;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import com.vibesns.post.service.PostService;
import com.vibesns.site.dto.MySitesResponse;
import com.vibesns.site.dto.PageResponse;
import com.vibesns.site.dto.SiteResponse;
import com.vibesns.site.dto.UpdateSiteRequest;
import com.vibesns.site.mapper.SiteInsert;
import com.vibesns.site.mapper.SiteMapper;
import com.vibesns.site.mapper.SiteRow;
import com.vibesns.theme.dto.TemplateResponse;
import com.vibesns.theme.dto.ThemeResponse;
import com.vibesns.theme.service.Plans;
import com.vibesns.theme.service.ThemeService;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Predicate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * 웹사이트 만들기 · 편집 · 공개 · 대표 사이트 · 삭제 (PRD F18).
 * 무료 한도(사이트 수)와 프리미엄 템플릿은 화면이 아니라 여기서 검사한다.
 * 작성 중인 내용과 공개본을 따로 둔다 (PRD F21): 고친 내용은 "공개하기"를 다시 눌러야 방문자에게 보인다.
 */
@Service
public class SiteService {

    private static final int MAX_IMAGES = 20;
    private static final int PAGE_POSTS = 3;
    private static final Pattern NUMBERED = Pattern.compile("^(.+)-([2-5])$");
    private static final String ID_PREFIX = "s-";
    private static final int TITLE_MAX = 40;
    private static final int DESCRIPTION_MAX = 100;
    // 표지 이미지: 우리 서비스 안의 예시 이미지 경로만 (테마 이미지와 같은 규칙)
    private static final Pattern LOCAL_IMAGE = Pattern.compile("^/mock/[a-z0-9-]+/[a-z0-9-]+\\.(svg|png|jpg|webp)$");
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private final SiteMapper siteMapper;
    private final MemberMapper memberMapper;
    private final ThemeService themeService;
    private final PostService postService;
    private final SiteBlocks siteBlocks;
    private final ImageStorage imageStorage;

    public SiteService(SiteMapper siteMapper, MemberMapper memberMapper, ThemeService themeService,
                       PostService postService, SiteBlocks siteBlocks, ImageStorage imageStorage) {
        this.siteMapper = siteMapper;
        this.memberMapper = memberMapper;
        this.themeService = themeService;
        this.postService = postService;
        this.siteBlocks = siteBlocks;
        this.imageStorage = imageStorage;
    }

    // ── 조회 ──

    public MySitesResponse mine(Long memberId) {
        Long mainId = siteMapper.findMainSiteId(memberId);
        List<SiteResponse> sites = siteMapper.findByOwner(memberId, false).stream().map(this::draft).toList();
        SiteRow main = mainId == null ? null : siteMapper.findById(mainId);
        return new MySitesResponse(sites, main == null ? null : publicId(main));
    }

    /** 다른 사람의 사이트: 공개한 것만, 공개된 내용으로. 본인이면 작성 중인 것도 */
    public List<SiteResponse> byOwner(Long ownerId, Long viewerId) {
        boolean mine = ownerId.equals(viewerId);
        return siteMapper.findByOwner(ownerId, !mine).stream().map(row -> mine ? draft(row) : live(row)).toList();
    }

    /** 공개 페이지. 없는 주소 · 공개하지 않은 사이트 · 탈퇴한 회원은 똑같이 404 */
    public PageResponse page(String address) {
        String key = address.toLowerCase(Locale.ROOT);
        SiteRow site = siteMapper.findPublished(key, 1);
        Matcher numbered = NUMBERED.matcher(key);
        if (site == null && numbered.matches()) {
            site = siteMapper.findPublished(numbered.group(1), Integer.parseInt(numbered.group(2)));
        }
        if (site == null) throw new ApiException(ErrorCode.NOT_FOUND);
        List<PageResponse.Post> posts = !siteBlocks.has(site.liveBlocks(), "posts") ? List.of()
                : postService.recentOf(site.ownerId(), PAGE_POSTS).stream()
                        .map(p -> new PageResponse.Post(p.id(), p.text(), p.photos(), p.createdAt())).toList();
        return new PageResponse(live(site), new PageResponse.Owner(site.ownerHandle(), site.ownerName()), posts);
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
        SiteInsert insert = new SiteInsert(memberId, slot, template.id(), title, template.thumbnail(),
                siteBlocks.starterOf(template.id()));
        siteMapper.insert(insert);
        return draft(siteMapper.findById(insert.getSiteId()));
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
        Set<String> uploaded = Set.copyOf(siteMapper.findImages(site.siteId()));
        Predicate<String> canUse = url -> LOCAL_IMAGE.matcher(url).matches() || uploaded.contains(url);
        if (cover != null && !canUse.test(cover)) throw invalid("coverImage", "고를 수 있는 이미지만 쓸 수 있어요.");
        String blocks = body.blocks() == null || body.blocks().isNull() ? site.blocks() : siteBlocks.clean(body.blocks(), canUse);
        String themeId = body.themeId() == null ? site.themeId() : checkTheme(memberId, body.themeId(), site.themeId());
        siteMapper.update(site.siteId(), title, description, cover, blocks, themeId);
        return draft(siteMapper.findById(site.siteId()));
    }

    @Transactional
    public SiteResponse publish(Long memberId, String siteId) {
        SiteRow site = own(memberId, siteId);
        if (site.title().isBlank()) throw invalid("title", "제목을 적어야 공개할 수 있어요.");
        siteBlocks.checkLinks(site.blocks());
        siteMapper.publish(site.siteId());
        return tidied(site.siteId());
    }

    /** 공개 취소: 작성 중인 내용은 남는다 */
    @Transactional
    public SiteResponse unpublish(Long memberId, String siteId) {
        SiteRow site = own(memberId, siteId);
        siteMapper.unpublish(site.siteId());
        return tidied(site.siteId());
    }

    /** 사진 올리기. 내용에 넣는 것은 그다음 저장(update)이 한다 */
    @Transactional
    public String addImage(Long memberId, String siteId, MultipartFile file) {
        ImageCleaner.CleanImage image = ImageCleaner.clean(file, ImageKind.SITE);
        SiteRow site = own(memberId, siteId);
        dropUnusedImages(site);
        if (siteMapper.findImages(site.siteId()).size() >= MAX_IMAGES) {
            String message = "사진은 사이트마다 " + MAX_IMAGES + "장까지 올릴 수 있어요.";
            throw new ApiException(ErrorCode.INVALID_IMAGE, message, Map.of("image", message));
        }
        String url = imageStorage.save(image, ImageKind.SITE);
        siteMapper.insertImage(site.siteId(), url);
        return url;
    }

    private SiteResponse tidied(Long siteId) {
        SiteRow site = siteMapper.findById(siteId);
        dropUnusedImages(site);
        return draft(site);
    }

    // 작성 중인 내용에서도 공개본에서도 쓰지 않는 사진을 지운다
    private void dropUnusedImages(SiteRow site) {
        Set<String> used = new HashSet<>(siteBlocks.images(site.blocks()));
        used.addAll(siteBlocks.images(site.liveBlocks()));
        used.add(site.coverImage());
        used.add(site.liveCoverImage());
        for (String url : siteMapper.findSettledImages(site.siteId())) {
            if (used.contains(url)) continue;
            siteMapper.deleteImage(url);
            imageStorage.deleteLater(url);
        }
    }

    // 지금 받은 테마, 또는 이미 입혀 둔 테마만
    private String checkTheme(Long memberId, String themeId, String current) {
        if (themeId.isBlank() || ThemeService.DEFAULT_ID.equals(themeId)) return null;
        if (!themeId.equals(current) && !themeService.owns(memberId, themeId)) throw new ApiException(ErrorCode.THEME_NOT_OWNED);
        return themeId;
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
        siteMapper.findImages(site.siteId()).forEach(imageStorage::deleteLater);
        siteMapper.delete(site.siteId()); // 사진 기록은 함께 지워진다 (ON DELETE CASCADE)
        return mine(memberId);
    }

    /** 탈퇴할 때 */
    public void forget(Long memberId) {
        siteMapper.updateMainSite(memberId, null);
        siteMapper.findImagesOfOwner(memberId).forEach(imageStorage::deleteLater);
        siteMapper.deleteAllOf(memberId);
    }

    // ── 도우미 ──

    /** 내 사이트만. 없거나 남의 사이트면 404 (있는지도 알려 주지 않는다) */
    private SiteRow own(Long memberId, String id) {
        siteMapper.lockOwner(memberId);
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

    /** 주인이 보는 작성 중인 내용 */
    private SiteResponse draft(SiteRow row) {
        boolean changed = row.published() && !(Objects.equals(row.title(), row.liveTitle())
                && Objects.equals(row.description(), row.liveDescription())
                && Objects.equals(row.coverImage(), row.liveCoverImage())
                && Objects.equals(row.blocks(), row.liveBlocks())
                && Objects.equals(row.themeId(), row.liveThemeId()));
        return toResponse(row, row.title(), row.description(), row.coverImage(), row.blocks(), row.themeId(), changed);
    }

    /** 방문자가 보는 공개본 */
    private SiteResponse live(SiteRow row) {
        return toResponse(row, row.liveTitle(), row.liveDescription(), row.liveCoverImage(), row.liveBlocks(),
                row.liveThemeId(), false);
    }

    private SiteResponse toResponse(SiteRow row, String title, String description, String cover, String blocks,
                                    String themeId, boolean changed) {
        ThemeResponse theme = themeId == null ? null : themeService.themeOf(themeId);
        return new SiteResponse(publicId(row), MemberResponse.publicId(row.ownerId(), row.ownerKey()), row.templateId(),
                title, description, cover, siteBlocks.read(blocks), themeId, theme == null ? null : theme.name(),
                theme == null ? null : theme.design(), subdomain(row.ownerHandle(), row.slot()),
                row.published(), changed, row.updatedAt().atZone(ZoneId.systemDefault()).withZoneSameInstant(SEOUL)
                        .toOffsetDateTime().toString());
    }

    private static String cut(String text, int max) {
        return text.length() <= max ? text : text.substring(0, max);
    }

    private static ApiException invalid(String field, String message) {
        return new ApiException(ErrorCode.INVALID_INPUT, Map.of(field, message));
    }
}
