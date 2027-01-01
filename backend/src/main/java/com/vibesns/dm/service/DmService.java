package com.vibesns.dm.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.id.PublicIds;
import com.vibesns.dm.dto.ConversationResponse;
import com.vibesns.dm.dto.MessageResponse;
import com.vibesns.dm.dto.MessagesResponse;
import com.vibesns.dm.mapper.ConversationRow;
import com.vibesns.dm.mapper.DmMapper;
import com.vibesns.dm.mapper.MessageInsert;
import com.vibesns.dm.mapper.MessageRow;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import com.vibesns.post.dto.PostResponse;
import com.vibesns.post.service.PostService;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 1:1 DM (PRD F7 · F19). 대화는 "나와 상대" 짝으로만 찾는다 → 주소에 남의 id를 넣어도 내 대화만 보인다.
 * 사진은 예시 이미지 경로만 (실제 업로드는 아직 없음).
 */
@Service
public class DmService {

    public static final String ID_PREFIX = "d-";
    private static final int TEXT_MAX = 500;
    private static final int PAGE = 50;
    private static final int LIST_LIMIT = 100;
    private static final Pattern EXAMPLE_PHOTO = Pattern.compile("^/mock/photos/p[0-9]{1,2}\\.svg$");
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private final DmMapper dmMapper;
    private final MemberMapper memberMapper;
    private final PostService postService;
    private final PublicIds publicIds;

    public DmService(DmMapper dmMapper, MemberMapper memberMapper, PostService postService, PublicIds publicIds) {
        this.dmMapper = dmMapper;
        this.memberMapper = memberMapper;
        this.postService = postService;
        this.publicIds = publicIds;
    }

    /** 내 대화 목록 (최근 순) */
    public List<ConversationResponse> conversations(Long memberId) {
        List<ConversationRow> rows = dmMapper.findConversations(memberId, LIST_LIMIT);
        List<Long> lastIds = rows.stream().map(ConversationRow::lastMessageId).toList();
        Map<Long, MessageRow> last = lastIds.isEmpty() ? Map.of()
                : dmMapper.findMessagesByIds(lastIds).stream().collect(Collectors.toMap(MessageRow::messageId, Function.identity()));
        return rows.stream()
                .map(c -> new ConversationResponse(MemberResponse.publicId(c.partnerId(), c.partnerKey()), c.unread(),
                        toResponse(last.get(c.lastMessageId()))))
                .toList();
    }

    /** 대화방 메시지. after: 그보다 새 것을 오래된 쪽부터(확인용, hasMore면 이어서), before: 그보다 오래된 것(이전 메시지 보기), 둘 다 없으면 최근 것 */
    public MessagesResponse messages(Long memberId, String partner, String after, String before) {
        Long conversationId = dmMapper.findConversation(Math.min(memberId, partnerId(memberId, partner)),
                Math.max(memberId, partnerId(memberId, partner)));
        if (conversationId == null) return new MessagesResponse(List.of(), false);
        Long afterId = messageId(after);
        Long beforeId = messageId(before);
        List<MessageRow> rows = dmMapper.findMessages(conversationId, afterId, beforeId, PAGE + 1);
        boolean hasMore = rows.size() > PAGE;
        // 한 칸 더 읽은 것은 뺀다: after는 이어질 쪽(가장 새 것), 나머지는 가장 오래된 것
        List<MessageRow> page = !hasMore ? rows : afterId != null ? rows.subList(0, PAGE) : rows.subList(1, rows.size());
        return new MessagesResponse(page.stream().map(DmService::toResponse).toList(), hasMore);
    }

    @Transactional
    public MessageResponse send(Long memberId, String partner, String kind, String content) {
        Long partnerId = partnerId(memberId, partner);
        String text = null;
        Long postId = null;
        switch (kind == null ? "" : kind) {
            case "text" -> {
                text = content == null ? "" : content.strip();
                if (text.isEmpty()) throw invalid("content", "메시지를 적어 주세요.");
                if (text.length() > TEXT_MAX) throw invalid("content", "메시지는 " + TEXT_MAX + "자까지예요.");
            }
            case "photo" -> {
                if (content == null || !EXAMPLE_PHOTO.matcher(content).matches()) {
                    throw invalid("content", "사진은 예시 이미지만 보낼 수 있어요.");
                }
                text = content;
            }
            case "post" -> {
                PostResponse post = postService.get(content, memberId); // 없거나 보이지 않는 글이면 404
                postId = publicIds.postId(post.id());
            }
            default -> throw invalid("kind", "보낼 수 없는 종류예요.");
        }
        Long conversationId = conversationOf(memberId, partnerId);
        MessageInsert insert = new MessageInsert(conversationId, memberId, kind, text, postId);
        dmMapper.insertMessage(insert);
        dmMapper.markRead(conversationId, memberId); // 내가 보낸 것까지는 읽은 것
        return toResponse(dmMapper.findMessagesByIds(List.of(insert.getMessageId())).get(0));
    }

    /** 대화방을 열면 상대 메시지를 모두 읽음으로 */
    @Transactional
    public void read(Long memberId, String partner) {
        Long partnerId = partnerId(memberId, partner);
        Long conversationId = dmMapper.findConversation(Math.min(memberId, partnerId), Math.max(memberId, partnerId));
        if (conversationId != null) dmMapper.markRead(conversationId, memberId);
    }

    /** 탈퇴할 때 */
    public void forget(Long memberId) {
        dmMapper.deleteMessagesOf(memberId);
        dmMapper.deleteConversationsOf(memberId);
    }

    // ── 도우미 ──

    private Long conversationOf(Long memberId, Long partnerId) {
        Long a = Math.min(memberId, partnerId);
        Long b = Math.max(memberId, partnerId);
        Long found = dmMapper.findConversation(a, b);
        if (found != null) return found;
        try {
            dmMapper.insertConversation(a, b);
        } catch (DuplicateKeyException e) {
            // 둘이 동시에 첫 메시지를 보냈으면 먼저 만들어진 대화를 쓴다
        }
        return dmMapper.findConversation(a, b);
    }

    /** 상대: 보이는 회원이고 나 자신이 아니어야 한다 */
    private Long partnerId(Long memberId, String partner) {
        Long partnerId = publicIds.memberId(partner);
        MemberRow row = memberMapper.findById(partnerId);
        if (row == null || !row.isVisible()) throw new ApiException(ErrorCode.NOT_FOUND);
        if (partnerId.equals(memberId)) throw invalid("partner", "자기 자신에게는 DM을 보낼 수 없어요.");
        return partnerId;
    }

    private static Long messageId(String id) {
        if (id == null || id.isBlank()) return null;
        if (!id.startsWith(ID_PREFIX)) throw invalid("after", "메시지 id가 올바르지 않아요.");
        try {
            return Long.parseLong(id.substring(ID_PREFIX.length()));
        } catch (NumberFormatException e) {
            throw invalid("after", "메시지 id가 올바르지 않아요.");
        }
    }

    private static MessageResponse toResponse(MessageRow row) {
        if (row == null) return null;
        String content = "post".equals(row.kind()) ? PostResponse.publicId(row.postId(), row.postKey()) : row.content();
        return new MessageResponse(ID_PREFIX + row.messageId(), MemberResponse.publicId(row.senderId(), row.senderKey()),
                row.kind(), content, row.createdAt().atZone(ZoneId.systemDefault()).withZoneSameInstant(SEOUL)
                        .toOffsetDateTime().toString());
    }

    private static ApiException invalid(String field, String message) {
        return new ApiException(ErrorCode.INVALID_INPUT, Map.of(field, message));
    }
}
