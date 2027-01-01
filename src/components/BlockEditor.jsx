import { useState } from 'react'
import styled from 'styled-components'
import { BLOCK_TYPES, blockName, isSafeLink, newBlock, SITE_LIMITS, tidyLink } from '../api/siteBlocks.js'
import { editBlocks } from '../api/sites.js'
import Button from './Button.jsx'
import Icon from './Icon.jsx'
import PhotoPicker from './PhotoPicker.jsx'

// 블록 편집기: 더하기 · 지우기(되돌리기) · 위아래로 옮기기 · 내용 적기. 고칠 때마다 자동 저장된다.
const List = styled.ol`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  margin: 0;
  padding: 0;
  list-style: none;
`

const Card = styled.li`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.background};

  input,
  textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.layout.radius.sm};
    background: ${({ theme }) => theme.colors.background};
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
  }

  textarea {
    min-height: 96px;
    resize: vertical;
  }

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }
`

const Head = styled.div`
  display: flex;
  align-items: center;

  strong {
    flex: 1;
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 0;
    border-radius: ${({ theme }) => theme.layout.radius.full};
    background: transparent;
    color: ${({ theme }) => theme.colors.subText};
  }

  button:last-child {
    margin-right: -12px;
  }

  button:disabled {
    cursor: default;
    opacity: 0.3;
  }
`

const Photos = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;

  > div {
    position: relative;
  }

  img {
    width: 100%;
    aspect-ratio: 1;
    border-radius: ${({ theme }) => theme.layout.radius.sm};
    object-fit: cover;
  }

  button {
    position: absolute;
    top: 2px;
    right: 2px;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.6);
    color: #ffffff;
  }
`

const Undo = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  button {
    min-height: 40px;
    border: 0;
    background: transparent;
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const Add = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  button {
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.layout.radius.full};
    background: transparent;
    color: ${({ theme }) => theme.colors.text};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 700;
  }

  button:disabled {
    opacity: 0.4;
  }
`

const Note = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const Warning = styled.p`
  && {
    color: #d64545;
  }
`

function Fields({ block, change, openPicker }) {
  const field = (key) => ({ value: block[key], onChange: (e) => change({ [key]: e.target.value }) })
  switch (block.type) {
    case 'heading':
      return <input {...field('text')} maxLength={60} placeholder="제목" aria-label="제목 블록" />
    case 'text':
      return <textarea {...field('text')} maxLength={1000} placeholder="글을 적어 주세요 (1000자까지)" aria-label="글 블록" />
    case 'image':
      return (
        <>
          {block.src && (
            <Photos>
              <div>
                <img src={block.src} alt="" />
              </div>
            </Photos>
          )}
          <Button type="button" $variant="ghost" onClick={openPicker}>
            {block.src ? '사진 바꾸기' : '사진 고르기'}
          </Button>
          <input {...field('caption')} maxLength={80} placeholder="사진 설명 (선택)" aria-label="사진 설명" />
        </>
      )
    case 'gallery':
      return (
        <>
          {block.images.length > 0 && (
            <Photos>
              {block.images.map((src, i) => (
                <div key={`${i}-${src}`}>
                  <img src={src} alt="" />
                  <button
                    type="button"
                    aria-label={`${i + 1}번째 사진 빼기`}
                    onClick={() => change((b) => ({ images: b.images.filter((_, n) => n !== i) }))}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
              ))}
            </Photos>
          )}
          <Button type="button" $variant="ghost" disabled={block.images.length >= SITE_LIMITS.gallery} onClick={openPicker}>
            사진 넣기 {block.images.length}/{SITE_LIMITS.gallery}
          </Button>
        </>
      )
    case 'link':
      return (
        <>
          <input {...field('label')} maxLength={30} placeholder="버튼 이름" aria-label="버튼 이름" />
          <input
            {...field('url')}
            type="url"
            inputMode="url"
            maxLength={500}
            placeholder="https://"
            aria-label="링크 주소"
            onBlur={() => change((b) => ({ url: tidyLink(b.url).slice(0, 500) }))}
          />
          {block.url && !isSafeLink(block.url) && <Warning>https://로 시작하는 주소만 공개할 수 있어요.</Warning>}
        </>
      )
    case 'posts':
      return <p>내가 쓴 최근 글 3개가 자동으로 보여요.</p>
    default:
      return null
  }
}

function BlockEditor({ site }) {
  const [pickingId, setPickingId] = useState(null)
  const [removed, setRemoved] = useState(null) // { block, index }
  const blocks = site.blocks ?? []
  const full = blocks.length >= SITE_LIMITS.blocks
  const picking = blocks.find((b) => b.id === pickingId)

  // changes: 바꿀 칸, 또는 지금 블록을 받아 바꿀 칸을 돌려주는 함수
  const change = (id, changes) =>
    editBlocks(site.id, (list) =>
      list.map((b) => (b.id === id ? { ...b, ...(typeof changes === 'function' ? changes(b) : changes) } : b)),
    )
  const move = (index, step) =>
    editBlocks(site.id, (list) => {
      const next = [...list]
      next.splice(index + step, 0, ...next.splice(index, 1))
      return next
    })
  const remove = (index) => {
    setRemoved({ block: blocks[index], index })
    editBlocks(site.id, (list) => list.filter((_, i) => i !== index))
  }
  const undo = () => {
    editBlocks(site.id, (list) => list.toSpliced(removed.index, 0, removed.block))
    setRemoved(null)
  }
  const add = (type) => {
    setRemoved(null)
    editBlocks(site.id, (list) => [...list, newBlock(type)])
  }
  const pick = (src) =>
    change(picking.id, (b) => (b.type === 'gallery' ? { images: [...b.images, src].slice(0, SITE_LIMITS.gallery) } : { src }))

  return (
    <>
      <List aria-label="블록 목록">
        {blocks.map((block, i) => {
          const name = `${i + 1}번째 ${blockName(block.type)}`
          return (
            <Card key={block.id} data-block={block.type}>
              <Head>
                <strong>{blockName(block.type)}</strong>
                <button type="button" aria-label={`${name} 위로`} disabled={i === 0} onClick={() => move(i, -1)}>
                  ↑
                </button>
                <button type="button" aria-label={`${name} 아래로`} disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>
                  ↓
                </button>
                <button type="button" aria-label={`${name} 지우기`} onClick={() => remove(i)}>
                  <Icon name="close" size={18} />
                </button>
              </Head>
              <Fields block={block} change={(c) => change(block.id, c)} openPicker={() => setPickingId(block.id)} />
            </Card>
          )
        })}
      </List>

      {removed && (
        <Undo role="status">
          {blockName(removed.block.type)} 블록을 지웠어요.
          <button type="button" disabled={full} onClick={undo}>
            되돌리기
          </button>
        </Undo>
      )}

      <Add role="group" aria-label="블록 더하기">
        {BLOCK_TYPES.map(({ type, name }) => (
          <button key={type} type="button" disabled={full} onClick={() => add(type)}>
            + {name}
          </button>
        ))}
      </Add>
      <Note>
        블록 {blocks.length}/{SITE_LIMITS.blocks}개{full && ' · 더 넣으려면 다른 블록을 지워 주세요.'}
      </Note>

      {picking && (
        <PhotoPicker
          siteId={site.id}
          max={picking.type === 'gallery' ? SITE_LIMITS.gallery - picking.images.length : 1}
          onPick={pick}
          onClose={() => setPickingId(null)}
        />
      )}
    </>
  )
}

export default BlockEditor
