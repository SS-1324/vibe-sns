package com.vibesns.member.policy;

import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * 아이디 · 비밀번호 · 이름 규칙. 화면(src/api/account.js)과 같은 규칙을 서버에서도 검사한다.
 * 화면 검사는 편의용이고, 실제로 막는 것은 서버 검사다.
 */
public final class AccountRules {

    // 아이디(@핸들)는 사이트 주소(아이디.vibe-sns.app)에도 쓰이므로 주소에 쓸 수 있는 글자만
    private static final Pattern HANDLE = Pattern.compile("^[a-z][a-z0-9-]{2,19}$");
    private static final Pattern NUMBER_TAIL = Pattern.compile("-[0-9]+$");
    public static final String HANDLE_RULE = "영문 소문자로 시작하고, 영문 소문자·숫자·하이픈(-)으로 3~20자여야 해요.";

    // 서비스 이름과 겹치거나 화면의 예시(mock) 사용자와 헷갈릴 수 있는 아이디는 쓰지 못하게 한다
    private static final Set<String> RESERVED = Set.of(
            "admin", "root", "api", "www", "help", "support", "settings", "vibe", "vibe-sns",
            "haneul", "minji", "doyun", "sora", "jiho", "pixelbear");

    public static final int PASSWORD_MIN = 8;
    public static final int PASSWORD_MAX = 64;
    // 비밀번호 해시(BCrypt)가 받을 수 있는 최대 길이. 한글은 한 글자가 3바이트다
    public static final int PASSWORD_MAX_BYTES = 72;
    public static final int NAME_MAX = 30;
    public static final int BIO_MAX = 160;

    private AccountRules() {
    }

    /** 형식이 틀리면 안내 문구, 맞으면 null */
    public static String checkHandle(String handle) {
        if (handle == null || !HANDLE.matcher(handle).matches()) return HANDLE_RULE;
        if (handle.endsWith("-") || handle.contains("--")) return "하이픈(-)은 끝에 오거나 두 번 연속 쓸 수 없어요.";
        // 두 번째 사이트부터 주소가 "아이디-2"라서, 다른 회원의 아이디가 같은 모양이면 주소가 겹친다
        if (NUMBER_TAIL.matcher(handle).find()) return "‘-숫자’로 끝나는 아이디는 쓸 수 없어요.";
        return null;
    }

    public static boolean isReserved(String handle) {
        return RESERVED.contains(handle);
    }

    public static String checkPassword(String password) {
        if (password == null || password.length() < PASSWORD_MIN || password.length() > PASSWORD_MAX) {
            return "비밀번호는 8~64자여야 해요.";
        }
        if (!password.chars().anyMatch(c -> (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'))
                || !password.chars().anyMatch(Character::isDigit)) {
            return "영문과 숫자를 모두 넣어 주세요.";
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > PASSWORD_MAX_BYTES) {
            return "비밀번호가 너무 길어요. 한글 · 이모지를 줄여 주세요.";
        }
        return null;
    }

    public static String checkName(String name) {
        if (name == null || name.isBlank()) return "이름을 입력해 주세요.";
        if (name.strip().length() > NAME_MAX) return "이름은 30자까지 쓸 수 있어요.";
        return null;
    }
}
