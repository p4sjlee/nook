export interface Note {
  id: number;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface NotesApi {
  create(): Promise<Note>;
  list(): Promise<Note[]>;
  update(id: number, title: string, content: string): Promise<void>;
  remove(id: number): Promise<void>;
  search(query: string): Promise<Note[]>;
}
