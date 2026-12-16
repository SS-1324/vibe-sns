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

    /** 같은 회원의 사이트 만들기가 동시에 들어와도 한도를 넘지 않도록 회원 줄을 잠근다 */
    Long lockOwner(@Param("ownerId") Long ownerId);

    void insert(SiteInsert site);

    void update(@Param("siteId") Long siteId, @Param("title") String title,
                @Param("description") String description, @Param("coverImage") String coverImage);

    void publish(@Param("siteId") Long siteId);

    void delete(@Param("siteId") Long siteId);

    Long findMainSiteId(@Param("ownerId") Long ownerId);

    void updateMainSite(@Param("ownerId") Long ownerId, @Param("siteId") Long siteId);

    void deleteAllOf(@Param("ownerId") Long ownerId);
}
