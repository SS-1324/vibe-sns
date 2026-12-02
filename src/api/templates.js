import templates from '../mocks/templates.json'
import { respond, respondOne } from './client.js'

export const getTemplates = () => respond(templates)

export const getTemplate = (id) => respondOne(templates, id)
