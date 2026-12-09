import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import styled, { css } from "styled-components";
import { getConversation } from "../api/messages.js";
import { getPosts } from "../api/posts.js";
import { getUsers } from "../api/users.js";
import BackBar from "../components/BackBar.jsx";
import Icon from "../components/Icon.jsx";
import SharedPostCard from "../components/SharedPostCard.jsx";
import UserAvatar from "../components/UserAvatar.jsx";
import { useAuthStore } from "../store/useAuthStore.js";
import {
  mergeConversation,
  useMessageStore,
} from "../store/useMessageStore.js";
import { usePostStore } from "../store/usePostStore.js";

// S21 대화방: 말풍선(내 것은 오른쪽), 글 보내기, 가짜 사진 보내기.
// 사진은 실제 파일을 올리지 않고 예시 이미지를 보낸다 (글쓰기와 같은 방식).
const SAMPLE_PHOTOS = Array.from(
  { length: 12 },
  (_, i) => `/mock/photos/p${i + 1}.svg`,
);
const MAX_LENGTH = 500;

// 상대 이름 줄은 스크롤해도 위에 붙어 있게 (상단 바 56px 아래)
const Sticky = styled.div`
  position: sticky;
  top: 56px;
  z-index: 5;
  background: ${({ theme }) => theme.colors.background};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

const Title = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  font-weight: 700;
`;

const List = styled.ol`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.xs};
  /* 대화가 짧아도 입력창이 화면 맨 아래에 오도록: 화면 높이 - (상단 바 + 이름 줄 + 입력창 + 하단 탭 자리) */
  min-height: calc(100dvh - 226px);

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    min-height: calc(100dvh - 162px);
  }
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  list-style: none;
`;

const Day = styled.li`
  align-self: center;
  margin: ${({ theme }) => theme.layout.space.sm} 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: 12px;
`;

const Line = styled.li`
  display: flex;
  align-items: flex-end;
  gap: 6px;
  flex-direction: ${({ $mine }) => ($mine ? "row-reverse" : "row")};

  time {
    flex-shrink: 0;
    color: ${({ theme }) => theme.colors.subText};
    font-size: 11px;
  }
`;

const Bubble = styled.div`
  max-width: 72%;
  padding: 9px 13px;
  border-radius: 18px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;

  ${({ $mine, theme }) =>
    $mine
      ? css`
          border-bottom-right-radius: 4px;
          background: ${theme.colors.point};
          color: ${theme.colors.onPoint};
        `
      : css`
          border-bottom-left-radius: 4px;
          background: ${theme.colors.surface};
          color: ${theme.colors.text};
        `}
`;

const Photo = styled.img`
  width: 200px;
  max-width: 72%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 18px;
`;

const Composer = styled.form`
  position: sticky;
  bottom: calc(64px + env(safe-area-inset-bottom));
  z-index: 5;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.sm}
    ${({ theme }) => theme.layout.space.md};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.background};

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    bottom: 0;
  }

  input {
    flex: 1;
    min-width: 0;
    min-height: 42px;
    padding: 0 ${({ theme }) => theme.layout.space.md};
    border: 0;
    border-radius: ${({ theme }) => theme.layout.radius.full};
    outline: none;
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
  }
`;

const IconBtn = styled.button`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 50%;
  background: ${({ $primary, theme }) => ($primary ? theme.colors.point : "transparent")};
  color: ${({ $primary, theme }) => ($primary ? theme.colors.onPoint : theme.colors.subText)};

  &:disabled {
    opacity: 0.4;
  }
`;

const clock = new Intl.DateTimeFormat("ko-KR", {
  hour: "numeric",
  minute: "2-digit",
});
const dayFmt = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  weekday: "short",
});

function Chat() {
  const { userId } = useParams();
  const me = useAuthStore((s) => s.user);
  const myPosts = usePostStore((s) => s.myPosts);
  const sent = useMessageStore((s) => s.sent);
  const read = useMessageStore((s) => s.read);
  const send = useMessageStore((s) => s.send);
  const markRead = useMessageStore((s) => s.markRead);
  const [result, setResult] = useState({ key: null });
  const [text, setText] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    Promise.all([getConversation(userId), getUsers(), getPosts()]).then(
      ([conv, users, posts]) => {
        if (ignore) return;
        setResult({
          key: userId,
          conv,
          users: Object.fromEntries(users.map((u) => [u.id, u])),
          posts: Object.fromEntries(posts.map((p) => [p.id, p])),
        });
      },
    );
    markRead(userId);
    return () => {
      ignore = true;
    };
  }, [userId, markRead]);

  const ready = result.key === userId;
  const partner = ready ? result.users[userId] : null;
  const messages = ready
    ? mergeConversation(result.conv, sent, read).messages
    : [];
  const postOf = (id) => myPosts.find((p) => p.id === id) ?? result.posts?.[id];

  // 새 메시지가 생기면 맨 아래로
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  if (ready && !partner) {
    return (
      <>
        <BackBar title="DM" fallback="/messages" />
        <p style={{ padding: 16 }}>대화 상대를 찾을 수 없어요.</p>
      </>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    send(userId, me.id, "text", value);
    setText("");
  };

  const sendPhoto = () =>
    send(
      userId,
      me.id,
      "photo",
      SAMPLE_PHOTOS[messages.length % SAMPLE_PHOTOS.length],
    );

  const dayOf = (m) => (m ? dayFmt.format(new Date(m.time)) : null);
  return (
    <>
      <Sticky>
        <BackBar
          title={
            partner && (
              <Title to={`/users/${userId}`}>
                <UserAvatar src={partner.avatar} size={28} />
                {partner.name}
              </Title>
            )
          }
          fallback="/messages"
        />
      </Sticky>
      <h1
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
        }}
      >
        {partner?.name}님과의 대화
      </h1>

      <List aria-label="메시지">
        {ready && messages.length === 0 && (
          <Day>{partner.name}님에게 첫 메시지를 보내 보세요.</Day>
        )}
        {messages.map((m, i) => {
          const mine = m.sender === me.id;
          const day = dayOf(m);
          const showDay = day !== dayOf(messages[i - 1]); // 날짜가 바뀌는 곳에 구분선
          const post = m.kind === "post" ? postOf(m.content) : null;
          return [
            showDay && <Day key={`d-${m.id}`}>{day}</Day>,
            <Line key={m.id} $mine={mine}>
              {m.kind === "text" && <Bubble $mine={mine}>{m.content}</Bubble>}
              {m.kind === "photo" && <Photo src={m.content} alt="보낸 사진" />}
              {m.kind === "post" && (
                <SharedPostCard
                  post={post}
                  author={
                    post &&
                    (post.authorId === me.id ? me : result.users[post.authorId])
                  }
                />
              )}
              <time dateTime={m.time}>{clock.format(new Date(m.time))}</time>
            </Line>,
          ];
        })}
        <li ref={endRef} aria-hidden="true" />
      </List>

      <Composer onSubmit={submit}>
        <IconBtn
          type="button"
          aria-label="사진 보내기 (예시 이미지)"
          onClick={sendPhoto}
          disabled={!ready}
        >
          <Icon name="image" size={22} />
        </IconBtn>
        <input
          aria-label="메시지 입력"
          placeholder="메시지 보내기"
          value={text}
          maxLength={MAX_LENGTH}
          onChange={(e) => setText(e.target.value)}
        />
        <IconBtn
          type="submit"
          $primary
          aria-label="보내기"
          disabled={!ready || !text.trim()}
        >
          <Icon name="dm" size={20} />
        </IconBtn>
      </Composer>
    </>
  );
}

export default Chat;
