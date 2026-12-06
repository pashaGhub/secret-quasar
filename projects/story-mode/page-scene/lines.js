// The residents' conversation at the 'what' stop, the one source for the page markup (the lines as real text),
// the scene (overhead chat, gestures: residents.js) and the sound (voices.js). Our own lines, not game dialogue.
//
// Voice clips: drop `<who>.mp3` (or .m4a / .ogg) into public/projects/story-mode/voices/ (e.g. aggie.mp3). The
// page lists the files that exist when it is built (StoryModePage: voiceManifest), so a missing clip is simply no
// sound for that line, and no request is made for it.

/** @typedef {{ who: 'aggie' | 'ned' | 'martin', name: string, text: string, gesture: string, at: number | 'end' }} Line */

/**
 * In order. `gesture` plays with the line: `at` = s after the line starts, or 'end' = as it ends (Aggie cackles
 * after hers).
 * @type {Line[]}
 */
export const LINES = [
  { who: 'aggie', name: 'Aggie', text: 'A hundred years they walked straight past me. Now they stop and listen.', gesture: 'sit_laugh', at: 'end' },
  { who: 'ned', name: 'Ned', text: 'Forty years at sea, and at last somebody asks.', gesture: 'sit_nod', at: 0.15 },
  { who: 'martin', name: 'Martin the Master Gardener', text: 'Mind the marigolds. They have feelings too, you know.', gesture: 'shrug', at: 0.35 },
];

/**
 * The sentence that stands on the road beside the residents (the section's heading), in rows. Nobody casts it: it
 * appears by itself, letter by letter in reading order, from `at` s after the camera arrives, over `len` s (the
 * page's CSS letter delays and the scene's sparks, spell.js, both follow it).
 */
export const SPELL = {
  rows: ['NPCs Suddenly', 'Become Characters', 'With Their Own', 'Personalities!'],
  at: 0.6,
  len: 3.2,
};

/** where the voice clips live (public URL) and the file types looked for, in order of preference */
export const VOICE_DIR = '/projects/story-mode/voices';
export const VOICE_EXTS = ['.mp3', '.m4a', '.ogg'];
