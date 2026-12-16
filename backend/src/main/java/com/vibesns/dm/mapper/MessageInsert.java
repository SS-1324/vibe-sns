package com.vibesns.dm.mapper;

/** 메시지 저장 (messageId는 저장한 뒤 채워진다) */
public class MessageInsert {

    private Long messageId;
    private final Long conversationId;
    private final Long senderId;
    private final String kind;
    private final String content;
    private final Long postId;

    public MessageInsert(Long conversationId, Long senderId, String kind, String content, Long postId) {
        this.conversationId = conversationId;
        this.senderId = senderId;
        this.kind = kind;
        this.content = content;
        this.postId = postId;
    }

    public Long getMessageId() { return messageId; }

    public void setMessageId(Long messageId) { this.messageId = messageId; }

    public Long getConversationId() { return conversationId; }

    public Long getSenderId() { return senderId; }

    public String getKind() { return kind; }

    public String getContent() { return content; }

    public Long getPostId() { return postId; }
}
