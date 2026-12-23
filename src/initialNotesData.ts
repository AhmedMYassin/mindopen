import { NotesData } from './types';
import { DEFAULT_NOTES_TITLE } from './constants';

/** Default mind notes document: an empty canvas with no notes or connectors. */
export const INITIAL_NOTES_DATA: NotesData = {
  title: DEFAULT_NOTES_TITLE,
  items: [],
  connectors: [],
};
