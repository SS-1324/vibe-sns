package com.vibesns.common.image;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * 이미지 파일을 서버 폴더(vibe.upload-dir, 기본 backend/uploads)에 저장 · 삭제한다.
 * - 파일 이름은 무작위(UUID) + 확장자. 올린 사람이 정한 이름은 쓰지 않는다.
 * - 주소 → 파일로 바꿀 때 "우리 폴더 안의 파일인지" 확인한다 (../ 같은 경로 조작 차단).
 * - DB 저장이 끝난 뒤에 옛 파일을 지우고, DB 저장이 실패하면 새 파일을 지운다 (DB와 파일이 어긋나지 않게).
 */
@Component
public class ImageStorage {

    public static final String URL_PREFIX = "/api/v1/images/";
    private static final Pattern FILE_NAME = Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png)$");
    private static final Logger log = LoggerFactory.getLogger(ImageStorage.class);

    private final Path root;

    public ImageStorage(@Value("${vibe.upload-dir:uploads}") String uploadDir) {
        this.root = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    /** 저장하고 조회 주소를 돌려준다. 트랜잭션 안이면, 되돌려질 때 이 파일을 지운다. */
    public String save(ImageCleaner.CleanImage image, ImageKind kind) {
        String name = UUID.randomUUID() + "." + image.extension();
        Path folder = root.resolve(kind.folder());
        Path file = folder.resolve(name);
        try {
            Files.createDirectories(folder);
            Files.write(file, image.bytes());
        } catch (IOException e) {
            throw new UncheckedIOException("이미지를 저장하지 못했어요.", e);
        }
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status != STATUS_COMMITTED) deleteQuietly(file);
                }
            });
        }
        return URL_PREFIX + kind.folder() + "/" + name;
    }

    /** 우리가 저장한 주소면 지운다. 트랜잭션 안이면 커밋이 끝난 뒤에 지운다. mock 주소 등은 건드리지 않는다. */
    public void deleteLater(String url) {
        Path file = fromUrl(url);
        if (file == null) return;
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    deleteQuietly(file);
                }
            });
        } else {
            deleteQuietly(file);
        }
    }

    /** 조회용: 종류 폴더 + 파일 이름 → 우리 폴더 안의 실제 파일. 형식이 틀리거나 밖을 가리키면 null */
    public Path resolve(String folder, String name) {
        ImageKind kind = ImageKind.fromFolder(folder);
        if (kind == null || name == null || !FILE_NAME.matcher(name).matches()) return null;
        Path base = root.resolve(kind.folder()).normalize();
        Path file = base.resolve(name).normalize();
        if (!file.startsWith(base) || !Files.isRegularFile(file)) return null;
        return file;
    }

    public Path fromUrl(String url) {
        if (url == null || !url.startsWith(URL_PREFIX)) return null;
        String[] parts = url.substring(URL_PREFIX.length()).split("/");
        return parts.length == 2 ? resolve(parts[0], parts[1]) : null;
    }

    private static void deleteQuietly(Path file) {
        try {
            Files.deleteIfExists(file);
        } catch (IOException e) {
            log.warn("이미지 파일을 지우지 못했어요: {}", file.getFileName());
        }
    }
}
