import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import { createPost, POST_LIMITS } from '../api/posts.js'
import BackBar from '../components/BackBar.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import QuoteCard from '../components/QuoteCard.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { useAuthStore } from '../store/useAuthStore.js'
import { usePostStore } from '../store/usePostStore.js'

// S5 글쓰기: 글(최대 200자) + 사진(최대 10장)
// 주소에 ?quote=글id가 있으면 "인용하기": 원래 글 카드가 아래에 붙는다 (200자는 내 글에만 적용)
// - 서버 로그인: 실제 사진 파일(JPG · PNG, 한 장 10MB)을 골라 서버에 올린다. 영상은 이번 범위가 아니다.
// - 데모 둘러보기: 실제 파일을 고르지 않는다. 누를 때마다 예시 사진/영상이 하나씩 붙고 브라우저에만 저장한다.
const SAMPLE_PHOTOS = Array.from({ length: 12 }, (_, i) => `/mock/photos/p${i + 1}.svg`)
const SAMPLE_VIDEO = { thumbnail: '/mock/photos/p8.svg', duration: '0:30' }

const MESSAGES = {
  maxPhotos: `사진은 최대 ${POST_LIMITS.maxPhotos}장까지 올릴 수 있어요.`,
  maxVideos: `영상은 최대 ${POST_LIMITS.maxVideos}개까지 올릴 수 있어요.`,
  mixed: '사진과 영상은 함께 올릴 수 없어요. 하나만 골라 주세요.',
  type: 'JPG · PNG 사진만 올릴 수 있어요.',
  size: '사진은 한 장에 10MB까지 올릴 수 있어요.',
}

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
`

const HiddenTitle = styled.h1`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
`

const Writer = styled.div`
  display: grid;
  grid-template-columns: 44px 1fr;
  gap: ${({ theme }) => theme.layout.space.md};

  img {
    width: 44px;
    height: 44px;
    border-radius: 50%;
  }
`

const TextArea = styled.textarea`
  width: 100%;
  min-height: 140px;
  padding: ${({ theme }) => theme.layout.space.sm} 0;
  border: 0;
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  font-size: ${({ theme }) => theme.layout.fontSize.lg};
  line-height: 1.6;
  resize: vertical;

  &::placeholder {
    color: ${({ theme }) => theme.colors.subText};
  }

  &:focus {
    outline: none;
  }
`

const Counter = styled.p`
  margin: 0;
  text-align: right;
  color: ${({ $full, theme }) => ($full ? theme.colors.point : theme.colors.subText)};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: ${({ $full }) => ($full ? 700 : 400)};
`

const Thumbs = styled.ul`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
`

const Thumb = styled.li`
  position: relative;
  aspect-ratio: ${({ $video }) => ($video ? '16 / 10' : '1')};
  grid-column: ${({ $video }) => ($video ? 'span 4' : 'auto')};
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  overflow: hidden;
  background: ${({ theme }) => theme.colors.surface};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`

const Remove = styled.button`
  position: absolute;
  top: 4px;
  right: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
`

const Duration = styled.span`
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
`

const Notice = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.point};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding-top: ${({ theme }) => theme.layout.space.md};
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  span {
    flex: 1;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    white-space: nowrap;
  }
`

const Attach = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 40px;
  padding: 0 12px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
  white-space: nowrap;
`

function Compose() {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const isServer = useAuthStore((s) => s.mode === 'server')
  const addPost = usePostStore((s) => s.addPost)
  const fileInput = useRef(null)
  const [files, setFiles] = useState([]) // 서버 로그인: [{ file, url(미리보기) }]
  const [busy, setBusy] = useState(false)
  const [searchParams] = useSearchParams()
  const quoteOf = searchParams.get('quote')
  const [text, setText] = useState('')
  const [photos, setPhotos] = useState([])
  const [video, setVideo] = useState(null)
  const [notice, setNotice] = useState('')

  // 미리보기 주소는 화면을 떠날 때 정리한다
  const previews = useRef([])
  useEffect(() => {
    previews.current = files.map((f) => f.url)
  }, [files])
  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), [])

  // 서버 로그인: 고른 파일을 형식 · 용량 · 장수 확인 후 붙인다 (서버가 다시 검사한다)
  const onPickFiles = (e) => {
    const picked = [...(e.target.files ?? [])]
    e.target.value = ''
    let message = ''
    const room = POST_LIMITS.maxPhotos - files.length
    const ok = []
    for (const file of picked) {
      if (!['image/jpeg', 'image/png'].includes(file.type)) message = MESSAGES.type
      else if (file.size > POST_LIMITS.maxPhotoBytes) message = MESSAGES.size
      else if (ok.length >= room) message = MESSAGES.maxPhotos
      else ok.push({ file, url: URL.createObjectURL(file) })
    }
    setNotice(message)
    if (ok.length) setFiles([...files, ...ok])
  }

  const removeFile = (index) => {
    URL.revokeObjectURL(files[index].url)
    setNotice('')
    setFiles(files.filter((_, i) => i !== index))
  }

  // 사진 한 장 붙이기: 영상이 있거나 10장이 차 있으면 안내만 띄운다
  const addPhoto = () => {
    if (isServer) {
      if (files.length >= POST_LIMITS.maxPhotos) return setNotice(MESSAGES.maxPhotos)
      return fileInput.current?.click()
    }
    if (video) return setNotice(MESSAGES.mixed)
    if (photos.length >= POST_LIMITS.maxPhotos) return setNotice(MESSAGES.maxPhotos)
    setNotice('')
    setPhotos([...photos, SAMPLE_PHOTOS[photos.length % SAMPLE_PHOTOS.length]])
  }

  // 영상 붙이기: 이미 1개 있거나 사진이 있으면 안내만 띄운다
  const addVideo = () => {
    if (video) return setNotice(MESSAGES.maxVideos)
    if (photos.length) return setNotice(MESSAGES.mixed)
    setNotice('')
    setVideo(SAMPLE_VIDEO)
  }

  const removePhoto = (index) => {
    setNotice('')
    setPhotos(photos.filter((_, i) => i !== index))
  }

  const removeVideo = () => {
    setNotice('')
    setVideo(null)
  }

  const canPost = text.trim().length > 0 || photos.length > 0 || files.length > 0 || Boolean(video) || Boolean(quoteOf)

  const submit = async (e) => {
    e.preventDefault()
    if (!canPost || busy) return
    const toast = quoteOf ? '인용해서 게시했어요' : '게시했어요'
    if (isServer) {
      setBusy(true)
      try {
        await createPost({ text: text.trim(), quoteOf, files: files.map((f) => f.file) })
        navigate('/', { state: { toast } })
      } catch (error) {
        setNotice(error.fieldErrors?.images ?? error.fieldErrors?.text ?? error.message)
        setBusy(false)
      }
      return
    }
    addPost({ authorId: me.id, text: text.trim(), photos, video, ...(quoteOf ? { quoteOf } : {}) })
    navigate('/', { state: { toast } })
  }

  return (
    <>
      <BackBar title={quoteOf ? '인용하기' : '글쓰기'} fallback="/" />
      <Form onSubmit={submit}>
        <HiddenTitle>글쓰기</HiddenTitle>
        <Writer>
          <UserAvatar src={me?.avatar} size={44} />
          <div>
            <TextArea
              aria-label="글 내용"
              placeholder={quoteOf ? '이 글에 한마디 붙이기' : '오늘 무엇을 보여 줄까요?'}
              value={text}
              maxLength={POST_LIMITS.maxText}
              // 붙여넣기·한글 조합 중에도 200자를 넘지 않도록 한 번 더 자른다
              onChange={(e) => setText(e.target.value.slice(0, POST_LIMITS.maxText))}
            />
            <Counter $full={text.length >= POST_LIMITS.maxText} aria-live="polite">
              {text.length}/{POST_LIMITS.maxText}
            </Counter>
          </div>
        </Writer>

        {quoteOf && <QuoteCard postId={quoteOf} />}

        {photos.length > 0 && (
          <Thumbs aria-label="첨부한 사진">
            {photos.map((src, i) => (
              <Thumb key={i}>
                <img src={src} alt={`첨부 사진 ${i + 1}`} />
                <Remove type="button" aria-label={`사진 ${i + 1} 빼기`} onClick={() => removePhoto(i)}>
                  <Icon name="close" size={16} />
                </Remove>
              </Thumb>
            ))}
          </Thumbs>
        )}

        {files.length > 0 && (
          <Thumbs aria-label="첨부한 사진">
            {files.map((f, i) => (
              <Thumb key={f.url}>
                <img src={f.url} alt={`첨부 사진 ${i + 1}`} />
                <Remove type="button" aria-label={`사진 ${i + 1} 빼기`} onClick={() => removeFile(i)}>
                  <Icon name="close" size={16} />
                </Remove>
              </Thumb>
            ))}
          </Thumbs>
        )}

        {video && (
          <Thumbs aria-label="첨부한 영상">
            <Thumb $video>
              <img src={video.thumbnail} alt="첨부 영상" />
              <Duration>{video.duration}</Duration>
              <Remove type="button" aria-label="영상 빼기" onClick={removeVideo}>
                <Icon name="close" size={16} />
              </Remove>
            </Thumb>
          </Thumbs>
        )}

        {notice && <Notice role="alert">{notice}</Notice>}

        <Toolbar>
          <Attach type="button" onClick={addPhoto}>
            <Icon name="image" size={18} /> 사진
          </Attach>
          {!isServer && (
            <Attach type="button" onClick={addVideo}>
              <Icon name="video" size={18} /> 영상
            </Attach>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png"
            multiple
            hidden
            aria-label="올릴 사진 고르기"
            onChange={onPickFiles}
          />
          <span>
            {video
              ? `영상 1/${POST_LIMITS.maxVideos}`
              : `사진 ${isServer ? files.length : photos.length}/${POST_LIMITS.maxPhotos}`}
          </span>
          <Button type="submit" disabled={!canPost || busy}>
            {busy ? '올리는 중…' : '게시'}
          </Button>
        </Toolbar>
      </Form>
    </>
  )
}

export default Compose
