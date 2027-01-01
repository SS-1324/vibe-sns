package com.vibesns.post.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.id.PublicIds;
import com.vibesns.common.image.ImageCleaner;
import com.vibesns.common.image.ImageKind;
import com.vibesns.common.image.ImageStorage;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.notification.service.NotificationService;
import com.vibesns.member.mapper.MemberRow;
import com.vibesns.post.dto.FeedResponse;
import com.vibesns.post.dto.PostResponse;
import com.vibesns.post.dto.ToggleResponse;
import com.vibesns.post.mapper.ActivityRow;
import com.vibesns.post.mapper.PostImageRow;
import com.vibesns.post.mapper.PostMapper;
import com.vibesns.post.mapper.PostRow;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** 글 쓰기 · 피드 · 좋아요 · 리포스트 */
@Service
public class PostService {

    public static final int MAX_TEXT = 200;
    public static final int MAX_IMAGES = 10;
    public static final int DEFAULT_PAGE = 20;
    public static final int MAX_PAGE = 50;
    public static final int SEARCH_LIMIT = 50;
    public static final int MAX_SEARCH = 50;

    private final PostMapper postMapper;
    private final MemberMapper memberMapper;
    private final ImageStorage imageStorage;
    private final PublicIds publicIds;
    private final NotificationService notificationService;

    public PostService(PostMapper postMapper, MemberMapper memberMapper, ImageStorage imageStorage,
                       PublicIds publicIds, NotificationService notificationService) {
        this.notificationService = notificationService;
        this.postMapper = postMapper;
        this.memberMapper = memberMapper;
        this.imageStorage = imageStorage;
        this.publicIds = publicIds;
    }

    @Transactional
    public PostResponse create(Long memberId, String rawText, String rawQuoteOf, List<MultipartFile> files) {
        String text = rawText == null ? "" : rawText.strip();
        String quoteOf = rawQuoteOf == null || rawQuoteOf.isBlank() ? null : rawQuoteOf.strip();
        List<MultipartFile> images = files == null ? List.of() : files.stream().filter(f -> !f.isEmpty()).toList();

        if (text.length() > MAX_TEXT) throw invalid("text", "글은 200자까지 쓸 수 있어요.");
        if (images.size() > MAX_IMAGES) throw invalid("images", "사진은 한 번에 10장까지 올릴 수 있어요.");
        if (text.isEmpty() && images.isEmpty() && quoteOf == null) throw invalid("text", "글이나 사진을 넣어 주세요.");
        Long quotedId = quoteOf == null ? null : checkQuote(quoteOf);

        // 모든 사진을 먼저 검사한 뒤에 저장한다 (중간에 실패해도 일부만 저장되지 않게)
        List<ImageCleaner.CleanImage> cleaned = new ArrayList<>();
        for (MultipartFile file : images) cleaned.add(ImageCleaner.clean(file, ImageKind.POST));

        PostMapper.PostIdHolder holder = new PostMapper.PostIdHolder();
        postMapper.insertPost(memberId, text, quoteOf, holder);
        for (int i = 0; i < cleaned.size(); i++) {
            postMapper.insertImage(holder.getPostId(), imageStorage.save(cleaned.get(i), ImageKind.POST), i);
        }
        // 인용 알림: 인용된 글의 글쓴이에게, 새 인용 글을 가리킨다
        if (quotedId != null) {
            notificationService.notify(authorOf(quotedId), memberId, NotificationService.QUOTE, holder.getPostId());
        }
        return get(holder.getPostId(), memberId);
    }

    /**
     * 내 글 완전히 지우기: 글 · 좋아요 · 리포스트 · 이 글을 가리키는 알림 · 올린 사진 파일.
     * 인용한 글과 DM 메시지는 남고, 화면이 "삭제된 글"로 보여 준다.
     */
    @Transactional
    public void delete(Long memberId, String id) {
        Long postId = publicIds.postId(id);
        Long author = lock(postId);
        if (!author.equals(memberId)) throw new ApiException(ErrorCode.FORBIDDEN, "내가 쓴 글만 지울 수 있어요.", Map.of());
        postMapper.findImageUrlsOfPost(postId).forEach(imageStorage::deleteLater);
        notificationService.forgetPost(postId);
        postMapper.detachFromMessages(postId);
        postMapper.deletePost(postId); // 사진 기록 · 좋아요 · 리포스트는 함께 지워진다 (ON DELETE CASCADE)
    }

    public PostResponse get(String id, Long viewerId) {
        return get(publicIds.postId(id), viewerId);
    }

    private PostResponse get(Long postId, Long viewerId) {
        List<PostResponse> found = load(List.of(postId), viewerId);
        if (found.isEmpty()) throw new ApiException(ErrorCode.NOT_FOUND);
        return found.get(0);
    }

    /** 그 회원이 쓴 최근 글 (개인 웹페이지의 "내 SNS 글") */
    public List<PostResponse> recentOf(Long memberId, int limit) {
        return load(postMapper.findRecentIds(memberId, limit), null);
    }

    /** 피드 한 쪽. actor가 있으면 그 사람의 글 · 리포스트만 (프로필용) */
    public FeedResponse feed(String cursor, Integer size, String actor, Long viewerId) {
        return feed(cursor, size, actor, false, viewerId);
    }

    /** following이 true면 나 + 내가 팔로우한 사람의 글 · 리포스트만 (로그인 필요) */
    public FeedResponse feed(String cursor, Integer size, String actor, boolean following, Long viewerId) {
        if (following && viewerId == null) throw new ApiException(ErrorCode.AUTH_REQUIRED);
        int limit = size == null ? DEFAULT_PAGE : Math.max(1, Math.min(size, MAX_PAGE));
        Long actorId = actor == null || actor.isBlank() ? null : publicIds.memberId(actor);
        Long followerId = following ? viewerId : null;
        // 한 칸 더 불러와서 다음 쪽이 있는지 본다
        List<ActivityRow> rows = postMapper.findActivities(FeedCursor.decode(cursor), actorId, followerId, limit + 1);
        boolean hasMore = rows.size() > limit;
        if (hasMore) rows = rows.subList(0, limit);

        List<Long> postIds = rows.stream().map(ActivityRow::postId).distinct().toList();
        List<PostResponse> posts = load(postIds, viewerId);

        Map<Long, MemberResponse> reposters = new LinkedHashMap<>();
        for (ActivityRow row : rows) {
            if (row.kind().equals("REPOST") && !reposters.containsKey(row.actorId())) {
                MemberRow member = memberMapper.findById(row.actorId());
                if (member != null) reposters.put(row.actorId(), MemberResponse.from(member));
            }
        }

        List<FeedResponse.Item> items = rows.stream()
                .map(r -> new FeedResponse.Item(r.kind(), PostResponse.publicId(r.postId(), r.postKey()),
                        MemberResponse.publicId(r.actorId(), r.actorKey()), iso(r.actAt())))
                .toList();
        String next = hasMore ? FeedCursor.encode(rows.get(rows.size() - 1)) : null;
        // 프로필의 글 수: 첫 쪽에서만 센다
        Integer postCount = actorId != null && (cursor == null || cursor.isBlank()) ? postMapper.countByMember(actorId) : null;
        return new FeedResponse(items, posts, List.copyOf(reposters.values()), next, postCount);
    }

    // 글 검색 (최근 SEARCH_LIMIT개까지). 대소문자는 가리지 않는다.
    public List<PostResponse> search(String query, Long viewerId) {
        String q = query == null ? "" : query.strip().toLowerCase(java.util.Locale.ROOT);
        if (q.isEmpty()) return List.of();
        if (q.length() > MAX_SEARCH) throw invalid("q", "검색어는 " + MAX_SEARCH + "자까지 쓸 수 있어요.");
        String pattern = q.replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return load(postMapper.searchIds(pattern, SEARCH_LIMIT), viewerId);
    }

    @Transactional
    public ToggleResponse like(Long memberId, String id, boolean on) {
        Long postId = publicIds.postId(id);
        Long author = lock(postId);
        if (on) {
            if (insertOnce(() -> postMapper.existsLike(postId, memberId), () -> postMapper.insertLike(postId, memberId))) {
                notificationService.notify(author, memberId, NotificationService.LIKE, postId);
            }
        } else {
            postMapper.deleteLike(postId, memberId);
            notificationService.withdraw(author, memberId, NotificationService.LIKE, postId);
        }
        PostResponse post = get(postId, memberId);
        return new ToggleResponse(post.likes(), post.likedByMe());
    }

    @Transactional
    public ToggleResponse repost(Long memberId, String id, boolean on) {
        Long postId = publicIds.postId(id);
        Long author = lock(postId);
        if (on) {
            if (insertOnce(() -> postMapper.existsRepost(postId, memberId), () -> postMapper.insertRepost(postId, memberId))) {
                notificationService.notify(author, memberId, NotificationService.REPOST, postId);
            }
        } else {
            postMapper.deleteRepost(postId, memberId);
            notificationService.withdraw(author, memberId, NotificationService.REPOST, postId);
        }
        PostResponse post = get(postId, memberId);
        return new ToggleResponse(post.reposts(), post.repostedByMe());
    }

    /** 탈퇴할 때: 그 회원이 올린 글 사진의 기록을 지우고, 커밋된 뒤 파일도 지운다 */
    public void forgetPhotos(Long memberId) {
        postMapper.findImageUrlsOf(memberId).forEach(imageStorage::deleteLater);
        postMapper.deleteImagesOf(memberId);
    }

    /**
     * 글을 잠그고 글쓴이 번호를 돌려준다 (없거나 보이지 않는 글이면 404). 트랜잭션 안에서만 쓴다.
     * 글을 가리키는 것(좋아요 · 리포스트 · 인용 · 공유)을 새로 만들 때와 지울 때 모두 먼저 잠가서, 지우는 사이에 끼어들지 못하게 한다.
     */
    private Long lock(Long postId) {
        if (postMapper.lockAuthor(postId) == null) throw new ApiException(ErrorCode.NOT_FOUND);
        Long author = authorOf(postId);
        if (author == null) throw new ApiException(ErrorCode.NOT_FOUND);
        return author;
    }

    /** DM으로 공유할 글: 잠그고 글 번호를 돌려준다 (없는 글이면 404) */
    public Long lockForShare(String id) {
        Long postId = publicIds.postId(id);
        lock(postId);
        return postId;
    }

    // 이미 눌렀으면 아무것도 하지 않는다. 동시에 두 번 눌러도 기본 키(글, 회원)가 두 번째를 막는다.
    // 이번에 새로 저장했으면 true (알림은 이때만 만든다)
    private static boolean insertOnce(java.util.function.BooleanSupplier exists, Runnable insert) {
        if (exists.getAsBoolean()) return false;
        try {
            insert.run();
            return true;
        } catch (DuplicateKeyException e) {
            return false; // 이미 저장됨 — 한 번만 센다
        }
    }

    // 글쓴이 회원 번호 (없는 글이면 null)
    private Long authorOf(Long postId) {
        List<PostRow> rows = postMapper.findByIds(List.of(postId), null);
        return rows.isEmpty() ? null : rows.get(0).getMemberId();
    }

    private List<PostResponse> load(List<Long> ids, Long viewerId) {
        if (ids.isEmpty()) return List.of();
        Map<Long, List<String>> photos = postMapper.findImages(ids).stream()
                .collect(Collectors.groupingBy(PostImageRow::postId, LinkedHashMap::new,
                        Collectors.mapping(PostImageRow::url, Collectors.toList())));
        Map<Long, PostRow> rows = postMapper.findByIds(ids, viewerId).stream()
                .collect(Collectors.toMap(PostRow::getPostId, Function.identity()));
        // 요청한 순서를 지킨다 (탈퇴한 회원의 글은 빠진다)
        return new LinkedHashSet<>(ids).stream().filter(rows::containsKey)
                .map(id -> toResponse(rows.get(id), photos.getOrDefault(id, List.of())))
                .toList();
    }

    private static PostResponse toResponse(PostRow row, List<String> photos) {
        MemberResponse author = new MemberResponse(MemberResponse.publicId(row.getMemberId(), row.getAuthorExampleKey()),
                row.getAuthorHandle(), row.getAuthorName(), row.getAuthorBio(), row.getAuthorAvatar());
        PostResponse.Video video = row.getVideoThumbnail() == null ? null
                : new PostResponse.Video(row.getVideoThumbnail(), row.getVideoDuration());
        return new PostResponse(PostResponse.publicId(row.getPostId(), row.getExampleKey()), author.id(), author,
                row.getText(), photos, video, row.getQuoteOf(), row.getLikeCount(), row.getRepostCount(), row.isLikedByMe(),
                row.isRepostedByMe(), iso(row.getCreatedAt()));
    }

    // 인용할 글은 서버에 있어야 한다 (p-번호 또는 예시 글 이름표)
    // 인용할 글이 있는지 보고 그 글 번호를 돌려준다
    private Long checkQuote(String quoteOf) {
        try {
            Long id = publicIds.postId(quoteOf);
            lock(id);
            return id;
        } catch (ApiException e) {
            throw invalid("quoteOf", "인용할 글을 찾을 수 없어요.");
        }
    }

    // 서버 시각을 시간대가 붙은 ISO 문자열로 (화면이 Date.parse로 정확히 비교하도록)
    private static String iso(LocalDateTime time) {
        return time.atZone(ZoneId.systemDefault()).toOffsetDateTime().toString();
    }

    private static ApiException invalid(String field, String message) {
        return new ApiException(ErrorCode.INVALID_INPUT, message, Map.of(field, message));
    }
}
