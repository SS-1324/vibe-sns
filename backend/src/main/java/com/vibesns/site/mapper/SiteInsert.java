package com.vibesns.site.mapper;

/** 사이트 만들기 (siteId는 저장한 뒤 채워진다) */
public class SiteInsert {

    private Long siteId;
    private final Long ownerId;
    private final int slot;
    private final String templateId;
    private final String title;
    private final String coverImage;
    private final String blocks;

    public SiteInsert(Long ownerId, int slot, String templateId, String title, String coverImage,
                      String blocks) {
        this.ownerId = ownerId;
        this.slot = slot;
        this.templateId = templateId;
        this.title = title;
        this.coverImage = coverImage;
        this.blocks = blocks;
    }

    public Long getSiteId() { return siteId; }

    public void setSiteId(Long siteId) { this.siteId = siteId; }

    public Long getOwnerId() { return ownerId; }

    public int getSlot() { return slot; }

    public String getTemplateId() { return templateId; }

    public String getTitle() { return title; }

    public String getCoverImage() { return coverImage; }

    public String getBlocks() { return blocks; }
}
