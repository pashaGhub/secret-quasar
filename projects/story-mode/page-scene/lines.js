// The residents' conversation at the 'what' stop, the one source for the page markup (the lines as real text),
// the scene (overhead chat, gestures: residents.js) and the sound (voices.js). Our own lines, not game dialogue.
//
// Voice clips: drop `<who>.mp3` (or .m4a / .ogg) into public/projects/story-mode/voices/ (e.g. aggie.mp3). The
// page lists the files that exist when it is built (StoryModePage: voiceManifest), so a missing clip is simply no
// sound for that line, and no request is made for it.

/** @typedef {{ who: 'aggie' | 'ned' | 'martin', name: string, text: string, gesture: string | null, at: number | 'end' }} Line */

/**
 * In order. `gesture` plays with the line (null = none): `at` = s after the line starts, a negative number = that
 * many s before it ends, or 'end' = as it ends. Ned's voice clip ends in a chuckle (from ~4.1 s of 5.3 s), so his
 * seated laugh starts 1.3 s before the end; Aggie's clip has no laugh, so she only listens with her arms crossed.
 * @type {Line[]}
 */
export const LINES = [
  { who: 'aggie', name: 'Aggie', text: 'A hundred years they walked straight past me. Now they stop and listen.', gesture: null, at: 0 },
  { who: 'ned', name: 'Ned', text: 'Forty years at sea, and at last somebody asks.', gesture: 'sit_laugh', at: -1.3 },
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

/**
 * 'How it works': the notice board on the study's west wall (the 'how' stop). One source for the page markup
 * (heading + three passages) and the scene (board.js: a title strip and three pinned notes on the game's board).
 * `box` = [left, top, width, height] as fractions of the board's field (inside the frame), `roll` = how crooked the
 * sheet hangs (degrees, clockwise).
 */
export const BOARD = {
  title: 'How it works',
  titleBox: [0.29, 0.035, 0.42, 0.165],
  titleRoll: -0.6,
  notes: [
    {
      key: 'plugin',
      n: 'I.',
      title: 'The plugin',
      text: 'Natural Speech is a free plugin for RuneLite. Add it from the Plugin Hub and Gielinor starts to talk: every line of dialogue is spoken as it appears.',
      box: [0.03, 0.245, 0.295, 0.725],
      roll: -1.5,
    },
    {
      key: 'elevenlabs',
      n: 'II.',
      title: 'ElevenLabs',
      text: 'The voices come from ElevenLabs, a studio of expressive AI voices. They whisper, laugh and grumble, so every line sounds acted, never just read out. Free to try.',
      box: [0.352, 0.262, 0.295, 0.725],
      roll: 0.7,
    },
    {
      key: 'custom',
      n: 'III.',
      title: 'Custom voices',
      text: 'Every character can sound the way you imagine. Right-click anyone to choose a voice, or design your own. Your own character can even speak in your voice.',
      box: [0.675, 0.24, 0.295, 0.725],
      roll: 1.8,
    },
  ],
};

/**
 * The creators (the last stop, 'credits'): the closing line, then who made what and where to find them. One source
 * for the page's markup; the scene stands the two as their game characters on the market (creators.js), in this
 * order from left to right.
 */
export const CREDITS = {
  title: 'Creators',
  line: 'We made Story Mode to help people make memories and tell their own stories.',
  people: [
    {
      key: 'phyce',
      name: 'Phyce',
      role: 'Plugin author',
      links: [
        { label: 'phyce.dev', href: 'https://phyce.dev/' },
        { label: 'Natural Speech', href: 'https://github.com/phyce/rl-natural-speech' },
      ],
    },
    {
      key: 'dragons-poor',
      name: 'Dragons Poor',
      role: 'Story Mode designer',
      links: [{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/pavel-sucharev/' }],
    },
    {
      key: 'louisgamedev',
      name: 'LouisGameDev',
      role: 'Contributor / developer',
      links: [{ label: 'Twitch', href: 'https://www.twitch.tv/louisgamedev/about' }],
    },
  ],
};
