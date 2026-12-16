package com.vibesns.theme.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * 테마 디자인 값 안전 검사 — 화면 src/themes/sanitizeDesign.js와 같은 규칙.
 * 테마는 남이 만든 데이터라서, 정해진 모양의 값만 통과시키고 나머지는 기본 테마 값으로 바꾼다.
 * (스크립트 · CSS 주입 · 외부 이미지 불가)
 */
@Component
public class ThemeDesignSanitizer {

    private static final Pattern COLOR = Pattern.compile("^#[0-9A-Fa-f]{6}$");
    // 폰트 이름: 글자 · 숫자 · 공백 · 쉼표 · 작은따옴표 · 하이픈만
    private static final Pattern FONT_FAMILY = Pattern.compile("^[A-Za-z0-9가-힣\\s,'-]{1,200}$");
    // 이미지는 우리 서비스 안의 경로만 (외부 주소, data:, javascript: 불가)
    private static final Pattern LOCAL_IMAGE = Pattern.compile("^/mock/[a-z0-9-]+/[a-z0-9-]+\\.(svg|png|jpg|webp)$");
    private static final List<String> ICON_STYLES = List.of("line", "filled", "rounded");
    private static final List<String> NAV_ICON_KEYS = List.of("home", "search", "theme", "create", "dm", "site", "profile");

    /** 기본 테마 (화면 src/themes/defaultTheme.js와 같은 값) */
    private static final Map<String, String> DEFAULT_COLORS = orderedColors();
    private static final String DEFAULT_FONT =
            "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
    private static final String DEFAULT_ICON_STYLE = "line";

    private final ObjectMapper objectMapper;

    public ThemeDesignSanitizer(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /** 저장된 디자인(JSON 글자) → 검사를 통과한 값만 담은 디자인. 읽을 수 없으면 기본 테마 값 */
    public Map<String, Object> sanitize(String designJson) {
        JsonNode d = parse(designJson);

        Map<String, Object> colors = new LinkedHashMap<>();
        DEFAULT_COLORS.forEach((key, fallback) -> colors.put(key, pick(d.path("colors").get(key), COLOR, fallback)));

        Map<String, Object> design = new LinkedHashMap<>();
        design.put("colors", colors);
        design.put("font", Map.of("family", pick(d.path("font").get("family"), FONT_FAMILY, DEFAULT_FONT)));
        Map<String, Object> background = new LinkedHashMap<>();
        background.put("image", pick(d.path("background").get("image"), LOCAL_IMAGE, null));
        design.put("background", background);
        String iconStyle = text(d.get("iconStyle"));
        design.put("iconStyle", iconStyle != null && ICON_STYLES.contains(iconStyle) ? iconStyle : DEFAULT_ICON_STYLE);
        design.put("character", pick(d.get("character"), LOCAL_IMAGE, null));
        design.put("composeButton", pick(d.get("composeButton"), LOCAL_IMAGE, null));
        design.put("defaultAvatar", pick(d.get("defaultAvatar"), LOCAL_IMAGE, null));
        design.put("navIcons", navIcons(d.get("navIcons")));
        return design;
    }

    private JsonNode parse(String designJson) {
        JsonNode node;
        try {
            node = designJson == null ? null : objectMapper.readTree(designJson);
        } catch (RuntimeException e) {
            node = null;
        }
        return node != null && node.isObject() ? node : objectMapper.createObjectNode();
    }

    // 메뉴 아이콘: 정해진 일곱 자리 중 올바른 이미지 경로만 남긴다. 하나도 없으면 null
    private static Map<String, String> navIcons(JsonNode value) {
        if (value == null || !value.isObject()) return null;
        Map<String, String> icons = new LinkedHashMap<>();
        for (String key : NAV_ICON_KEYS) {
            String path = pick(value.get(key), LOCAL_IMAGE, null);
            if (path != null) icons.put(key, path);
        }
        return icons.isEmpty() ? null : icons;
    }

    private static String pick(JsonNode value, Pattern valid, String fallback) {
        String text = text(value);
        return text != null && valid.matcher(text).matches() ? text : fallback;
    }

    private static String text(JsonNode value) {
        return value != null && value.isString() ? value.stringValue() : null;
    }

    private static Map<String, String> orderedColors() {
        Map<String, String> colors = new LinkedHashMap<>();
        colors.put("background", "#FFFFFF");
        colors.put("surface", "#F6F5FB");
        colors.put("text", "#17151F");
        colors.put("subText", "#6B6880");
        colors.put("border", "#E7E5F0");
        colors.put("point", "#6D5BFF");
        colors.put("onPoint", "#FFFFFF");
        return java.util.Collections.unmodifiableMap(colors);
    }
}
