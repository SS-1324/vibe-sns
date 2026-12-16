package com.vibesns.dm.controller;

import com.vibesns.common.response.ApiResponse;
import com.vibesns.dm.dto.ConversationResponse;
import com.vibesns.dm.dto.MessageResponse;
import com.vibesns.dm.dto.MessagesResponse;
import com.vibesns.dm.dto.SendMessageRequest;
import com.vibesns.dm.service.DmService;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** DM (/api/v1/dm). 모두 로그인 필요, 내 대화만 보인다 */
@RestController
@RequestMapping("/api/v1/dm")
public class DmController {

    private final DmService dmService;

    public DmController(DmService dmService) {
        this.dmService = dmService;
    }

    @GetMapping
    public ApiResponse<List<ConversationResponse>> conversations(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(dmService.conversations(memberId));
    }

    @GetMapping("/{partner}/messages")
    public ApiResponse<MessagesResponse> messages(@AuthenticationPrincipal Long memberId, @PathVariable String partner,
                                                  @RequestParam(required = false) String after,
                                                  @RequestParam(required = false) String before) {
        return ApiResponse.ok(dmService.messages(memberId, partner, after, before));
    }

    @PostMapping("/{partner}/messages")
    public ApiResponse<MessageResponse> send(@AuthenticationPrincipal Long memberId, @PathVariable String partner,
                                             @RequestBody SendMessageRequest body) {
        return ApiResponse.ok(dmService.send(memberId, partner, body.kind(), body.content()));
    }

    @PostMapping("/{partner}/read")
    public ApiResponse<Map<String, Integer>> read(@AuthenticationPrincipal Long memberId, @PathVariable String partner) {
        dmService.read(memberId, partner);
        return ApiResponse.ok(Map.of("unread", 0));
    }
}
