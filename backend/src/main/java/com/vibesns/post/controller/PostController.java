package com.vibesns.post.controller;

import com.vibesns.common.response.ApiResponse;
import com.vibesns.post.dto.FeedResponse;
import com.vibesns.post.dto.PostResponse;
import com.vibesns.post.dto.ToggleResponse;
import com.vibesns.post.service.PostService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** 글 API (/api/v1/posts). 조회는 공개(로그인했으면 내가 눌렀는지도 알려 줌), 쓰기 · 누르기는 로그인 필요 */
@RestController
@RequestMapping("/api/v1/posts")
public class PostController {

    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    /** multipart: text(선택), quoteOf(선택), images(0~10장, 한 장 10MB) */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<PostResponse> create(@AuthenticationPrincipal Long memberId,
                                            @RequestParam(required = false) String text,
                                            @RequestParam(required = false) String quoteOf,
                                            @RequestPart(name = "images", required = false) List<MultipartFile> images) {
        return ApiResponse.ok(postService.create(memberId, text, quoteOf, images));
    }

    @GetMapping("/feed")
    public ApiResponse<FeedResponse> feed(@AuthenticationPrincipal Long memberId,
                                          @RequestParam(required = false) String cursor,
                                          @RequestParam(required = false) Integer size,
                                          @RequestParam(required = false) String author,
                                          @RequestParam(defaultValue = "false") boolean following) {
        return ApiResponse.ok(postService.feed(cursor, size, author, following, memberId));
    }

    @GetMapping("/search")
    public ApiResponse<List<PostResponse>> search(@AuthenticationPrincipal Long memberId,
                                                  @RequestParam(required = false) String q) {
        return ApiResponse.ok(postService.search(q, memberId));
    }

    @GetMapping("/{id}")
    public ApiResponse<PostResponse> get(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(postService.get(id, memberId));
    }

    /** 내 글 완전히 지우기 (남의 글이면 403) */
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        postService.delete(memberId, id);
        return ApiResponse.ok();
    }

    @PutMapping("/{id}/like")
    public ApiResponse<ToggleResponse> like(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(postService.like(memberId, id, true));
    }

    @DeleteMapping("/{id}/like")
    public ApiResponse<ToggleResponse> unlike(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(postService.like(memberId, id, false));
    }

    @PutMapping("/{id}/repost")
    public ApiResponse<ToggleResponse> repost(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(postService.repost(memberId, id, true));
    }

    @DeleteMapping("/{id}/repost")
    public ApiResponse<ToggleResponse> unrepost(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(postService.repost(memberId, id, false));
    }
}
