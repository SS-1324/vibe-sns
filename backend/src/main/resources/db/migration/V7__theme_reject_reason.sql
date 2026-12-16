-- 반려된 테마의 반려 사유 (판매자 대시보드 · 테마 상세에 보인다). 화면 mock themes.json과 같은 값
ALTER TABLE themes ADD COLUMN reject_reason VARCHAR(200) NULL;

UPDATE themes SET reject_reason = '글자와 배경 색 대비가 낮아 읽기 어려워요.' WHERE theme_id = 'glitch';
