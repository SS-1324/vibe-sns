package com.vibesns.theme.dto;

import java.util.List;

/** 요금제 표 (가격 · 용량은 발표용 예시값 → isExample: true) */
public record PlansResponse(boolean isExample, List<Plan> plans, List<Compare> compare) {

    public record Plan(String id, String name, int price, String period, int maxSites) {
    }

    public record Compare(String label, String free, String premium) {
    }
}
