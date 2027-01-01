import { useRef, useState } from 'react'
import styled from 'styled-components'
import { messageOf } from '../api/http.js'
import { SITE_LIMITS } from '../api/siteBlocks.js'
import { canUploadSitePhotos, uploadSitePhoto } from '../api/sites.js'
import BottomSheet from './BottomSheet.jsx'
import Button from './Button.jsx'

// 사이트에 넣을 사진 고르기: 내 사진 올리기(서버 로그인) 또는 예시 이미지.
// 고르거나 올릴 때마다 onPick(주소)을 부른다. max가 1보다 크면 여러 장을 한 번에 올릴 수 있다.
const SAMPLES = Array.from({ length: 12 }, (_, i) => `/mock/photos/p${i + 1}.svg`)

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;

  button {
    padding: 0;
    border: 0;
    border-radius: ${({ theme }) => theme.layout.radius.sm};
    overflow: hidden;
  }

  img {
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
  }
`

const ErrorText = styled.p`
  && {
    color: #d64545;
  }
`

function PhotoPicker({ siteId, max = 1, extra = [], onPick, onClose }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const upload = async (e) => {
    const files = [...e.target.files]
    e.target.value = '' // 같은 사진을 다시 골라도 반응하게
    if (files.length === 0) return
    setBusy(true)
    setError('')
    try {
      // 한 장씩: 올린 사진을 내용에 넣고 저장한 뒤 다음 장을 올린다
      for (const file of files.slice(0, max)) onPick(await uploadSitePhoto(siteId, file))
      if (files.length > max) {
        setError(`${max}장까지만 넣었어요.`)
        setBusy(false)
        return
      }
      onClose()
    } catch (err) {
      setError(messageOf(err))
      setBusy(false)
    }
  }

  return (
    <BottomSheet label="사진 고르기" onClose={onClose}>
      <h2>사진 고르기</h2>
      {canUploadSitePhotos() && (
        <>
          <Button type="button" disabled={busy} onClick={() => input.current.click()}>
            {busy ? '올리는 중…' : '내 사진 올리기'}
          </Button>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png"
            multiple={max > 1}
            hidden
            aria-label="올릴 사진 고르기"
            onChange={upload}
          />
          <p>JPG · PNG, 한 장에 {SITE_LIMITS.photoBytes / 1024 / 1024}MB까지. 사이트마다 {SITE_LIMITS.photos}장까지 올릴 수 있어요.</p>
        </>
      )}
      {error && <ErrorText role="alert">{error}</ErrorText>}
      <p>예시 이미지</p>
      <Grid>
        {[...extra, ...SAMPLES].map((src, i) => (
          <button
            key={src}
            type="button"
            aria-label={`예시 이미지 ${i + 1}`}
            disabled={busy}
            onClick={() => {
              onPick(src)
              onClose()
            }}
          >
            <img src={src} alt="" />
          </button>
        ))}
      </Grid>
      <Button type="button" $variant="secondary" onClick={onClose}>
        닫기
      </Button>
    </BottomSheet>
  )
}

export default PhotoPicker
