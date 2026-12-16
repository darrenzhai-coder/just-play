export const noteColors = ['yellow', 'pink', 'mint', 'violet'] as const
export type NoteColor = typeof noteColors[number]
export interface Note {
  id: string
  title: string
  body: string
  color: NoteColor
  createdAt: number
  updatedAt: number
}

export function createNote(id: string, now: number, color: NoteColor = 'yellow'): Note {
  return { id, title: '', body: '', color, createdAt: now, updatedAt: now }
}

export function updateNote(
  notes: Note[], id: string,
  patch: Partial<Pick<Note, 'title' | 'body' | 'color'>>, now: number,
): Note[] {
  return notes.map((note) => note.id === id ? { ...note, ...patch, updatedAt: now } : note)
}

export function deleteNote(notes: Note[], id: string): Note[] {
  return notes.filter((note) => note.id !== id)
}

export function isNoteArray(value: unknown): value is Note[] {
  return Array.isArray(value) && value.every((item: unknown) => {
    if (typeof item !== 'object' || item === null) return false
    const note = item as Partial<Note>
    return typeof note.id === 'string' && typeof note.title === 'string' && typeof note.body === 'string'
      && noteColors.includes(note.color as NoteColor)
      && typeof note.createdAt === 'number' && Number.isFinite(note.createdAt)
      && typeof note.updatedAt === 'number' && Number.isFinite(note.updatedAt)
  })
}

export function serializeNotes(notes: Note[]): Note[] {
  return notes.map((note) => ({
    id: note.id, title: note.title, body: note.body, color: note.color,
    createdAt: note.createdAt, updatedAt: note.updatedAt,
  }))
}