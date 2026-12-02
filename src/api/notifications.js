import notifications from '../mocks/notifications.json'
import { respond } from './client.js'

export const getNotifications = () =>
  respond([...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
