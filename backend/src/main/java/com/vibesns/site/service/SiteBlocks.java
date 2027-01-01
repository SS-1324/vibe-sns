package com.vibesns.site.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;
import java.util.regex.Pattern;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * 개인 웹페이지의 블록 (PRD F21). 화면 src/api/siteBlocks.js와 같은 규칙.
 * 받은 JSON을 그대로 저장하지 않고, 아는 종류의 아는 칸만 골라 새로 만든다 (HTML · 스크립트 · 모르는 칸은 남지 않는다).
 * 아직 비어 있는 칸은 작성 중으로 보고 허용한다. 링크 주소는 공개할 때 검사한다 (치는 도중에는 늘 틀린 주소라서).
 */
@Component
public class SiteBlocks {

    public static final int MAX_BLOCKS = 30;
    public static final int MAX_GALLERY = 12;
    /** 새로고침 직전 저장(keepalive)은 64KB까지만 보낼 수 있다 */
    private static final int MAX_BYTES = 50_000;
    private static final Pattern ID = Pattern.compile("^[a-z0-9-]{1,40}$");

    private final ObjectMapper objectMapper;
    private final JsonNode starters;

    public SiteBlocks(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        try (InputStream in = new ClassPathResource("site-starters.json").getInputStream()) {
            this.starters = objectMapper.readTree(in.readAllBytes());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** 템플릿의 시작 블록 */
    public String starterOf(String templateId) {
        JsonNode blocks = starters.get(templateId);
        return blocks == null ? "[]" : blocks.toString();
    }

    public JsonNode read(String json) {
        return json == null ? objectMapper.createArrayNode() : objectMapper.readTree(json);
    }

    /** 검사하고 저장할 JSON으로. canUseImage: 이 사이트에서 쓸 수 있는 이미지 주소인지 */
    public String clean(JsonNode blocks, Predicate<String> canUseImage) {
        if (!blocks.isArray()) throw invalid("내용을 읽을 수 없어요.");
        if (blocks.size() > MAX_BLOCKS) throw invalid("블록은 " + MAX_BLOCKS + "개까지 넣을 수 있어요.");
        ArrayNode result = objectMapper.createArrayNode();
        Set<String> ids = new HashSet<>();
        for (JsonNode block : blocks) {
            String id = text(block, "id", 40, "블록");
            if (!ID.matcher(id).matches() || !ids.add(id)) throw invalid("내용을 읽을 수 없어요.");
            String type = text(block, "type", 20, "블록");
            ObjectNode clean = result.addObject().put("id", id).put("type", type);
            switch (type) {
                case "heading" -> clean.put("text", text(block, "text", 60, "제목"));
                case "text" -> clean.put("text", text(block, "text", 1000, "글"));
                case "image" -> {
                    clean.put("src", image(block.get("src"), canUseImage));
                    clean.put("caption", text(block, "caption", 80, "사진 설명"));
                }
                case "gallery" -> {
                    JsonNode images = block.get("images");
                    if (images == null || !images.isArray()) throw invalid("내용을 읽을 수 없어요.");
                    if (images.size() > MAX_GALLERY) throw invalid("갤러리에는 사진을 " + MAX_GALLERY + "장까지 넣을 수 있어요.");
                    ArrayNode list = clean.putArray("images");
                    for (JsonNode src : images) {
                        String url = image(src, canUseImage);
                        if (!url.isEmpty()) list.add(url);
                    }
                }
                case "link" -> {
                    clean.put("label", text(block, "label", 30, "버튼 이름"));
                    clean.put("url", text(block, "url", 500, "링크 주소").strip());
                }
                case "posts", "divider" -> { }
                default -> throw invalid("쓸 수 없는 블록이에요.");
            }
        }
        String json = result.toString();
        if (json.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) throw invalid("페이지 내용이 너무 길어요. 글을 조금 줄여 주세요.");
        return json;
    }

    /** 공개하기 전에: 적어 둔 링크는 모두 https 주소여야 한다 (비어 있는 링크는 방문자에게 보이지 않는다) */
    public void checkLinks(String json) {
        for (JsonNode block : read(json)) {
            if (!"link".equals(block.path("type").stringValue(""))) continue;
            String url = block.path("url").stringValue("");
            if (!url.isEmpty() && !isSafeLink(url)) {
                throw invalid("링크 주소는 https://로 시작하는 올바른 주소여야 해요: " + url);
            }
        }
    }

    public boolean has(String json, String type) {
        for (JsonNode block : read(json)) if (type.equals(block.path("type").stringValue(""))) return true;
        return false;
    }

    /** 블록이 쓰는 이미지 주소 모두 */
    public Set<String> images(String json) {
        Set<String> urls = new LinkedHashSet<>();
        for (JsonNode block : read(json)) {
            if (block.hasNonNull("src")) urls.add(block.get("src").stringValue(""));
            for (JsonNode src : block.path("images")) urls.add(src.stringValue(""));
        }
        return urls;
    }

    // "https://은행.com@나쁜곳"처럼 눈을 속이는 주소(아이디가 들어간 주소)도 막는다
    static boolean isSafeLink(String url) {
        try {
            URI uri = new URI(url);
            return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null && uri.getHost().contains(".")
                    && uri.getRawUserInfo() == null;
        } catch (URISyntaxException e) {
            return false;
        }
    }

    private static String image(JsonNode value, Predicate<String> canUseImage) {
        if (value == null || !value.isString()) throw invalid("내용을 읽을 수 없어요.");
        String url = value.stringValue();
        if (!url.isEmpty() && !canUseImage.test(url)) throw invalid("이 사이트에 올린 사진만 쓸 수 있어요.");
        return url;
    }

    private static String text(JsonNode block, String key, int max, String name) {
        JsonNode value = block.get(key);
        if (value == null || !value.isString()) throw invalid("내용을 읽을 수 없어요.");
        String text = value.stringValue();
        if (text.length() > max) throw invalid(name + "은(는) " + max + "자까지 쓸 수 있어요.");
        return text;
    }

    private static ApiException invalid(String message) {
        return new ApiException(ErrorCode.INVALID_INPUT, message, Map.of("blocks", message));
    }
}
