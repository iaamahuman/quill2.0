import { type Note } from './schema';

export type NoteWithCloudinary = Omit<Note, 'cloudinaryUrl'> & { cloudinaryUrl: string | null };