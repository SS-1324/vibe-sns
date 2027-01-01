package com.vibesns.site.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface SiteMapper {

    /** publishedOnly면 공개한 사이트만. slot 순서 */
    List<SiteRow> findByOwner(@Param("ownerId") Long ownerId, @Param("publishedOnly") boolean publishedOnly);

    SiteRow findById(@Param("siteId") Long siteId);

    Long findIdByExampleKey(@Param("exampleKey") String exampleKey);

    List<Integer> findSlots(@Param("ownerId") Long ownerId);

    /** 같은 회원의 사이트 요청은 회원 줄을 잠가 하나씩 처리한다 (사이트 수 · 사진 수 한도를 넘지 않게) */
    Long lockOwner(@Param("ownerId") Long ownerId);

    void insert(SiteInsert site);

    void update(@Param("siteId") Long siteId, @Param("title") String title,
                @Param("description") String description, @Param("coverImage") String coverImage,
                @Param("blocks") String blocks, @Param("themeId") String themeId);

    /** 작성 중인 내용을 공개본으로 복사한다 */
    void publish(@Param("siteId") Long siteId);

    void unpublish(@Param("siteId") Long siteId);

    /** 공개한 사이트를 주소(아이디 + 몇 번째)로 찾는다 */
    SiteRow findPublished(@Param("handle") String handle, @Param("slot") int slot);

    // ── 올린 사진 ──

    void insertImage(@Param("siteId") Long siteId, @Param("url") String url);

    List<String> findImages(@Param("siteId") Long siteId);

    /** 올린 지 1분이 지난 사진 (방금 올린 사진은 아직 내용에 저장되기 전일 수 있다) */
    List<String> findSettledImages(@Param("siteId") Long siteId);

    void deleteImage(@Param("url") String url);

    List<String> findImagesOfOwner(@Param("ownerId") Long ownerId);

    void delete(@Param("siteId") Long siteId);

    Long findMainSiteId(@Param("ownerId") Long ownerId);

    void updateMainSite(@Param("ownerId") Long ownerId, @Param("siteId") Long siteId);

    void deleteAllOf(@Param("ownerId") Long ownerId);
}
