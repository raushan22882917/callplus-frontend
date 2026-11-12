import { apiClient } from "@/lib/api/client"

export interface KnowledgeDocument {
  id: string
  title: string
  source: "text" | "upload"
  chunk_count: number
  status: string
  error: string | null
  url: string | null
  source_id: string | null
  created_at: string
}

export interface KnowledgeSource {
  id: string
  kind: string
  url: string
  status: string
  page_limit: number
  pages_found: number
  pages_done: number
  error: string | null
  resync_weekly: boolean
  last_synced_at: string | null
  created_at: string
}

export const KNOWLEDGE_FILE_TYPES = ".txt,.md,.markdown,.csv,.html,.htm,.docx,.pdf"
export const KNOWLEDGE_MAX_BYTES = 10_000_000

export const apiListKnowledgeDocuments = async () =>
  (await apiClient.get<KnowledgeDocument[]>("/knowledge/documents", { params: { limit: 200 } })).data

export const apiCreateKnowledgeDocument = async (title: string, content: string) =>
  (await apiClient.post<KnowledgeDocument>("/knowledge/documents", { title, content })).data

export const apiUploadKnowledgeDocument = async (file: File, title?: string) => {
  const form = new FormData()
  form.append("file", file)
  return (
    await apiClient.post<KnowledgeDocument>("/knowledge/documents/upload", form, {
      params: title ? { title } : undefined,
      headers: { "Content-Type": undefined },
    })
  ).data
}

export const apiDeleteKnowledgeDocument = async (id: string) => {
  await apiClient.delete(`/knowledge/documents/${id}`)
}

export const apiListKnowledgeSources = async () =>
  (await apiClient.get<KnowledgeSource[]>("/knowledge/sources")).data

export const apiCreateKnowledgeSource = async (url: string, pageLimit: number) =>
  (await apiClient.post<KnowledgeSource>("/knowledge/sources", { url, page_limit: pageLimit, resync_weekly: true })).data

export const apiUpdateKnowledgeSource = async (id: string, resyncWeekly: boolean) =>
  (await apiClient.patch<KnowledgeSource>(`/knowledge/sources/${id}`, { resync_weekly: resyncWeekly })).data

export const apiResyncKnowledgeSource = async (id: string) =>
  (await apiClient.post<KnowledgeSource>(`/knowledge/sources/${id}/resync`)).data

export const apiDeleteKnowledgeSource = async (id: string) => {
  await apiClient.delete(`/knowledge/sources/${id}`)
}

export interface KnowledgeSearchHit {
  document_id: string
  chunk_id: string | null
  chunk_index: number | null
  title: string
  content: string
  score: number
  match: number | null
  via: "text" | "vector" | "both" | null
}

/** Ask the library a question the way the AI would, to see which passages it finds. */
export const apiSearchKnowledge = async (query: string, limit = 5) =>
  (await apiClient.post<KnowledgeSearchHit[]>("/knowledge/search", { query, limit })).data

/** Embeds every passage again, for documents added before vector search was on. */
export const apiReindexKnowledge = async () =>
  (await apiClient.post<{ passages_embedded: number; vector_search: boolean }>("/knowledge/reindex")).data
