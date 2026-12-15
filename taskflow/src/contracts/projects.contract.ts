export type Project = {
  id: string
  name: string
  description: string | null
  createdAt: string
}

export type ProjectInput = Pick<Project, "name"> & {
  description?: string | null
}
