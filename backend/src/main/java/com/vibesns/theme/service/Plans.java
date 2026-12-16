package com.vibesns.theme.service;

import com.vibesns.theme.dto.PlansResponse;
import java.util.List;

/** 요금제 (화면 mock plans.json과 같은 값). 사이트 수 한도는 서버도 이 값으로 검사한다 */
public final class Plans {

    public static final String FREE = "free";
    public static final String PREMIUM = "premium";

    public static final PlansResponse TABLE = new PlansResponse(true,
            List.of(new PlansResponse.Plan(FREE, "무료", 0, "월", 1),
                    new PlansResponse.Plan(PREMIUM, "프리미엄", 4900, "월", 5)),
            List.of(new PlansResponse.Compare("내 웹사이트", "1개", "5개"),
                    new PlansResponse.Compare("템플릿", "기본 2종", "전체 4종"),
                    new PlansResponse.Compare("주소", "아이디.vibe-sns.app", "내 도메인 연결"),
                    new PlansResponse.Compare("저장 용량", "500MB", "10GB"),
                    new PlansResponse.Compare("코드 편집", "—", "가능"),
                    new PlansResponse.Compare("방문 통계", "—", "가능")));

    private Plans() {
    }

    public static PlansResponse.Plan of(String id) {
        return TABLE.plans().stream().filter(p -> p.id().equals(id)).findFirst().orElse(TABLE.plans().get(0));
    }
}
