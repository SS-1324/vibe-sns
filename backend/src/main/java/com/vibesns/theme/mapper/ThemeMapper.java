package com.vibesns.theme.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface ThemeMapper {

    /** status가 있으면 그 상태만, creatorId가 있으면 그 사람이 만든 것만 */
    List<ThemeRow> findThemes(@Param("status") String status, @Param("creatorId") Long creatorId);

    ThemeRow findTheme(@Param("themeId") String themeId);

    List<TemplateRow> findTemplates();

    TemplateRow findTemplate(@Param("templateId") String templateId);

    List<String> findOwnedIds(@Param("memberId") Long memberId);

    boolean owns(@Param("memberId") Long memberId, @Param("themeId") String themeId);

    /** 결제하기 전에 회원을 잠근다: 동시에 두 번 눌러도 결제는 한 번 */
    Long lockMember(@Param("memberId") Long memberId);

    void insertOwned(@Param("memberId") Long memberId, @Param("themeId") String themeId);

    String findPlan(@Param("memberId") Long memberId);

    void updatePlan(@Param("memberId") Long memberId, @Param("plan") String plan);

    String findAppliedThemeId(@Param("memberId") Long memberId);

    void updateAppliedTheme(@Param("memberId") Long memberId, @Param("themeId") String themeId);

    void insertPayment(@Param("memberId") Long memberId, @Param("itemType") String itemType,
                       @Param("itemId") String itemId, @Param("amount") int amount, @Param("method") String method);

    /** 탈퇴할 때: 받은 테마 · 결제 기록을 지운다 */
    void deleteOwnedOf(@Param("memberId") Long memberId);

    void deletePaymentsOf(@Param("memberId") Long memberId);
}
