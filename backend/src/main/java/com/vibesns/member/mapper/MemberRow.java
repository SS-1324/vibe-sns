package com.vibesns.member.mapper;

import java.time.LocalDateTime;

/** members 테이블 한 줄. 비밀번호 해시는 서버 안에서만 쓰고 응답에 넣지 않는다. */
public class MemberRow {

    private Long memberId;
    private String handle;
    private String passwordHash;
    private String name;
    private String bio;
    private String avatarUrl;
    private String status;
    private int failedLoginCount;
    private LocalDateTime lockedUntil;
    private LocalDateTime createdAt;
    private String exampleKey;
    private String plan;

    /** 로그인할 수 있는 회원 (예시 회원 · 탈퇴 회원은 아님) */
    public boolean isActive() {
        return "ACTIVE".equals(status);
    }

    /** 프로필 · 글이 보이는 회원: 활동 회원 + 예시 회원 */
    public boolean isVisible() {
        return "ACTIVE".equals(status) || "EXAMPLE".equals(status);
    }

    public String getExampleKey() { return exampleKey; }

    public String getPlan() { return plan; }

    public void setPlan(String plan) { this.plan = plan; }
    public void setExampleKey(String exampleKey) { this.exampleKey = exampleKey; }

    public Long getMemberId() { return memberId; }
    public void setMemberId(Long memberId) { this.memberId = memberId; }
    public String getHandle() { return handle; }
    public void setHandle(String handle) { this.handle = handle; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getFailedLoginCount() { return failedLoginCount; }
    public void setFailedLoginCount(int failedLoginCount) { this.failedLoginCount = failedLoginCount; }
    public LocalDateTime getLockedUntil() { return lockedUntil; }
    public void setLockedUntil(LocalDateTime lockedUntil) { this.lockedUntil = lockedUntil; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
