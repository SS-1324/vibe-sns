package com.vibesns.dm.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface DmMapper {

    /** a < b로 정렬한 짝의 대화 번호. 없으면 null */
    Long findConversation(@Param("a") Long a, @Param("b") Long b);

    /** 대화를 만든다. 둘이 동시에 만들어 이미 있으면 그대로 둔다 */
    void insertConversation(@Param("a") Long a, @Param("b") Long b);

    /** 메시지를 넣기 전에 대화를 잠근다: 둘이 동시에 보내면 한 명씩 차례로 (교착 방지) */
    Long lockConversation(@Param("conversationId") Long conversationId);

    /** 내 대화 목록 (메시지가 있는 것만, 상대가 보이는 회원인 것만, 최근 순) */
    List<ConversationRow> findConversations(@Param("memberId") Long memberId, @Param("limit") int limit);

    /** 그 대화의 메시지. afterId가 있으면 그보다 새 것, beforeId가 있으면 그보다 오래된 것. afterId가 있으면 바로 다음 limit개, 없으면 최신 limit개. 언제나 오래된 순으로 */
    List<MessageRow> findMessages(@Param("conversationId") Long conversationId, @Param("afterId") Long afterId,
                                  @Param("beforeId") Long beforeId, @Param("limit") int limit);

    List<MessageRow> findMessagesByIds(@Param("ids") List<Long> ids);

    void insertMessage(MessageInsert message);

    /** 읽음 위치를 그 대화의 마지막 메시지로 (뒤로 가지는 않는다) */
    void markRead(@Param("conversationId") Long conversationId, @Param("memberId") Long memberId);

    /** 탈퇴할 때: 그 회원이 들어간 대화와 메시지를 지운다 */
    void deleteMessagesOf(@Param("memberId") Long memberId);

    void deleteConversationsOf(@Param("memberId") Long memberId);
}
