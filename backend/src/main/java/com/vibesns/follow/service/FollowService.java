package com.vibesns.follow.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.id.PublicIds;
import com.vibesns.follow.dto.FollowEdge;
import com.vibesns.follow.dto.FollowResponse;
import com.vibesns.follow.mapper.FollowMapper;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import com.vibesns.notification.service.NotificationService;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 팔로우 (PRD F15). 자기 자신은 팔로우할 수 없고, 같은 사람을 여러 번 팔로우해도 한 번만 센다. */
@Service
public class FollowService {

    /** 한 번에 돌려주는 팔로우 관계 수 (시연 규모. 늘어나면 사람별 목록 API로 나눈다) */
    public static final int MAX_EDGES = 5000;

    private final FollowMapper followMapper;
    private final MemberMapper memberMapper;
    private final PublicIds publicIds;
    private final NotificationService notificationService;

    public FollowService(FollowMapper followMapper, MemberMapper memberMapper, PublicIds publicIds,
                         NotificationService notificationService) {
        this.notificationService = notificationService;
        this.followMapper = followMapper;
        this.memberMapper = memberMapper;
        this.publicIds = publicIds;
    }

    public List<FollowEdge> all() {
        return followMapper.findAll(MAX_EDGES).stream()
                .map(r -> new FollowEdge(MemberResponse.publicId(r.followerId(), r.followerKey()),
                        MemberResponse.publicId(r.followeeId(), r.followeeKey())))
                .toList();
    }

    @Transactional
    public FollowResponse follow(Long memberId, String targetId, boolean on) {
        Long target = visible(targetId);
        if (target.equals(memberId)) {
            throw new ApiException(ErrorCode.SELF_FOLLOW, Map.of("userId", ErrorCode.SELF_FOLLOW.getDefaultMessage()));
        }
        if (on) {
            if (!followMapper.exists(memberId, target)) {
                try {
                    followMapper.insert(memberId, target);
                    notificationService.notify(target, memberId, NotificationService.FOLLOW, null);
                } catch (DuplicateKeyException e) {
                    // 동시에 두 번 눌러도 기본 키가 막는다 — 한 번만 센다
                }
            }
        } else {
            followMapper.delete(memberId, target);
            notificationService.withdraw(target, memberId, NotificationService.FOLLOW, null);
        }
        return new FollowResponse(on, followMapper.countFollowers(target));
    }

    // 없거나 탈퇴한 회원이면 404
    private Long visible(String id) {
        Long memberId = publicIds.memberId(id);
        MemberRow member = memberMapper.findById(memberId);
        if (member == null || !member.isVisible()) throw new ApiException(ErrorCode.NOT_FOUND);
        return memberId;
    }
}
