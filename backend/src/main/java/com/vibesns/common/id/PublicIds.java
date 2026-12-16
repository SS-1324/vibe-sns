package com.vibesns.common.id;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.post.dto.PostResponse;
import com.vibesns.post.mapper.PostMapper;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * 화면이 쓰는 id ↔ DB 번호.
 * - 회원: "m-12" 또는 예시 회원 이름표("haneul")
 * - 글: "p-3" 또는 예시 글 이름표("post-1")
 * 찾을 수 없으면 404 (NOT_FOUND).
 */
@Component
public class PublicIds {

    private static final Pattern KEY = Pattern.compile("^[a-z][a-z0-9-]{1,19}$");

    private final MemberMapper memberMapper;
    private final PostMapper postMapper;

    public PublicIds(MemberMapper memberMapper, PostMapper postMapper) {
        this.memberMapper = memberMapper;
        this.postMapper = postMapper;
    }

    public Long memberId(String id) {
        Long number = prefixed(id, MemberResponse.ID_PREFIX);
        if (number != null) return number;
        Long found = id != null && KEY.matcher(id).matches() ? memberMapper.findIdByExampleKey(id) : null;
        if (found == null) throw new ApiException(ErrorCode.NOT_FOUND);
        return found;
    }

    public Long postId(String id) {
        Long number = prefixed(id, PostResponse.ID_PREFIX);
        if (number != null) return number;
        Long found = id != null && KEY.matcher(id).matches() ? postMapper.findIdByExampleKey(id) : null;
        if (found == null) throw new ApiException(ErrorCode.NOT_FOUND);
        return found;
    }

    private static Long prefixed(String id, String prefix) {
        if (id == null || !id.startsWith(prefix)) return null;
        String rest = id.substring(prefix.length());
        if (!rest.matches("\\d{1,18}")) return null;
        return Long.valueOf(rest);
    }
}
