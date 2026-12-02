import posts from '../mocks/posts.json'
import { respond, respondOne } from './client.js'

// 글쓰기 제한 (PRD: 글 최대 200자, 사진 최대 16장, 영상 최대 1개)
export const POST_LIMITS = { maxText: 200, maxPhotos: 16, maxVideos: 1 }

const newestFirst = (a, b) => b.createdAt.localeCompare(a.createdAt)

export const getPosts = () => respond([...posts].sort(newestFirst))

export const getPost = (id) => respondOne(posts, id)

export const getPostsByUser = (userId) =>
  respond(posts.filter((p) => p.authorId === userId).sort(newestFirst))
