package com.vibesns.common.image;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import java.nio.file.Path;
import java.time.Duration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** 저장한 이미지 조회 (공개). 파일 이름이 무작위라 주소를 바꿔 다른 파일을 찾을 수 없다. */
@RestController
public class ImageController {

    private final ImageStorage storage;

    public ImageController(ImageStorage storage) {
        this.storage = storage;
    }

    @GetMapping("/api/v1/images/{folder}/{name}")
    public ResponseEntity<Resource> image(@PathVariable String folder, @PathVariable String name) {
        Path file = storage.resolve(folder, name);
        if (file == null) throw new ApiException(ErrorCode.NOT_FOUND);
        MediaType type = name.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok()
                .contentType(type)
                // 같은 주소의 파일은 바뀌지 않는다 (바꾸면 새 이름으로 저장)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
                .header("X-Content-Type-Options", "nosniff")
                .body(new FileSystemResource(file));
    }
}
