package com.vibesns.post.mapper;

import java.time.LocalDateTime;

/** 글 한 줄 + 작성자 + 숫자(좋아요 · 리포스트) + 보는 사람 기준 표시(눌렀는지) */
public class PostRow {

    private Long postId;
    private Long memberId;
    private String text;
    private String quoteOf;
    private LocalDateTime createdAt;
    private int likeCount;
    private int repostCount;
    private boolean likedByMe;
    private boolean repostedByMe;
    private String authorHandle;
    private String authorName;
    private String authorAvatar;
    private String authorBio;
    private String authorExampleKey;
    private String exampleKey;
    private String videoThumbnail;
    private String videoDuration;

    public Long getPostId() { return postId; }
    public void setPostId(Long postId) { this.postId = postId; }
    public Long getMemberId() { return memberId; }
    public void setMemberId(Long memberId) { this.memberId = memberId; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public String getQuoteOf() { return quoteOf; }
    public void setQuoteOf(String quoteOf) { this.quoteOf = quoteOf; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public int getLikeCount() { return likeCount; }
    public void setLikeCount(int likeCount) { this.likeCount = likeCount; }
    public int getRepostCount() { return repostCount; }
    public void setRepostCount(int repostCount) { this.repostCount = repostCount; }
    public boolean isLikedByMe() { return likedByMe; }
    public void setLikedByMe(boolean likedByMe) { this.likedByMe = likedByMe; }
    public boolean isRepostedByMe() { return repostedByMe; }
    public void setRepostedByMe(boolean repostedByMe) { this.repostedByMe = repostedByMe; }
    public String getAuthorHandle() { return authorHandle; }
    public void setAuthorHandle(String authorHandle) { this.authorHandle = authorHandle; }
    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }
    public String getAuthorAvatar() { return authorAvatar; }
    public void setAuthorAvatar(String authorAvatar) { this.authorAvatar = authorAvatar; }
    public String getAuthorExampleKey() { return authorExampleKey; }
    public void setAuthorExampleKey(String authorExampleKey) { this.authorExampleKey = authorExampleKey; }
    public String getExampleKey() { return exampleKey; }
    public void setExampleKey(String exampleKey) { this.exampleKey = exampleKey; }
    public String getVideoThumbnail() { return videoThumbnail; }
    public void setVideoThumbnail(String videoThumbnail) { this.videoThumbnail = videoThumbnail; }
    public String getVideoDuration() { return videoDuration; }
    public void setVideoDuration(String videoDuration) { this.videoDuration = videoDuration; }
    public String getAuthorBio() { return authorBio; }
    public void setAuthorBio(String authorBio) { this.authorBio = authorBio; }
}
