/**
 * Embedded word list for passphrase mode.
 *
 * SECURITY: the entropy figure for a passphrase is only honest if the list is
 * public and the words are chosen uniformly. This list is embedded in the
 * bundle on purpose — `log2(list.length)` bits per word assumes the attacker
 * has exactly this list. A secret list would be "security by obscurity" and
 * would break if the bundle were ever downloaded.
 *
 * Words are lower-case, 3–8 letters, and chosen to be distinct from each other
 * in spelling so they survive being written down from memory.
 */
const RAW_WORDS: readonly string[] = [
  'acorn', 'amber', 'anchor', 'animal', 'apple', 'apricot', 'arrow', 'atlas',
  'autumn', 'badge', 'bamboo', 'basket', 'beacon', 'beetle', 'birch', 'blanket',
  'blossom', 'bottle', 'boulder', 'bridge', 'bronze', 'bubble', 'bucket', 'butter',
  'button', 'cabin', 'cactus', 'camera', 'candle', 'canoe', 'canyon', 'caramel',
  'carpet', 'carrot', 'castle', 'cavern', 'cedar', 'cello', 'chalk', 'cherry',
  'chisel', 'cider', 'circle', 'clay', 'cliff', 'closet', 'clover', 'cobalt',
  'cocoa', 'comet', 'compass', 'copper', 'coral', 'cosmos', 'cotton', 'cradle',
  'crane', 'crater', 'crayon', 'cricket', 'crimson', 'crystal', 'daisy', 'dance',
  'danger', 'delta', 'denim', 'desert', 'diamond', 'dolphin', 'domino', 'donkey',
  'dragon', 'drift', 'drum', 'eagle', 'echo', 'elbow', 'ember', 'emerald',
  'engine', 'ethics', 'fable', 'falcon', 'feather', 'fence', 'fern', 'ferry',
  'fiddle', 'fig', 'finch', 'flannel', 'flint', 'flute', 'forest', 'fossil',
  'fountain', 'fox', 'frame', 'frost', 'galaxy', 'garden', 'garlic', 'gecko',
  'ginger', 'glacier', 'glove', 'golden', 'granite', 'grape', 'gravel', 'green',
  'guitar', 'hammer', 'harbor', 'hazel', 'helmet', 'hermit', 'hickory', 'hollow',
  'honey', 'horizon', 'horse', 'hound', 'hunter', 'iceberg', 'indigo', 'ink',
  'iris', 'island', 'ivory', 'jacket', 'jaguar', 'jasmine', 'jelly', 'jersey',
  'jewel', 'jigsaw', 'jungle', 'juniper', 'kayak', 'kettle', 'kite', 'kitten',
  'koala', 'ladder', 'lagoon', 'lamp', 'lantern', 'lark', 'lattice', 'lava',
  'leaf', 'lemon', 'lentil', 'leopard', 'lilac', 'linen', 'lion', 'lizard',
  'lobster', 'lotus', 'lumber', 'lunar', 'magnet', 'mango', 'maple', 'marble',
  'marsh', 'meadow', 'melon', 'mentor', 'mermaid', 'meteor', 'mint', 'mirror',
  'mitten', 'monsoon', 'moose', 'mosaic', 'moss', 'mountain', 'muffin', 'mulberry',
  'mustard', 'napkin', 'nectar', 'needle', 'nickel', 'noodle', 'north', 'nutmeg',
  'oak', 'oasis', 'ocean', 'olive', 'onion', 'opal', 'orbit', 'orchid',
  'ostrich', 'otter', 'owl', 'paddle', 'palace', 'panda', 'pansy', 'papaya',
  'parrot', 'pastel', 'peach', 'pebble', 'pelican', 'pencil', 'pepper', 'petal',
  'pewter', 'pillow', 'pine', 'piston', 'planet', 'plaza', 'plum', 'pocket',
  'pollen', 'pond', 'poppy', 'portal', 'prairie', 'prism', 'puddle', 'pumpkin',
  'puzzle', 'quartz', 'quill', 'quince', 'rabbit', 'radish', 'raft', 'rainbow',
  'raven', 'ribbon', 'ridge', 'river', 'robin', 'rocket', 'rose', 'ruby',
  'rudder', 'saddle', 'saffron', 'sail', 'salmon', 'sand', 'sapphire', 'satchel',
  'scarf', 'scooter', 'shadow', 'shell', 'shelter', 'silk', 'silver', 'sketch',
  'slate', 'sleigh', 'slipper', 'smoke', 'snail', 'snow', 'socket', 'solstice',
  'sparrow', 'spice', 'spindle', 'spiral', 'spruce', 'squash', 'squirrel', 'stable',
  'star', 'statue', 'steam', 'stone', 'straw', 'stream', 'summit', 'sunset',
  'swallow', 'swan', 'sweater', 'table', 'tanager', 'tapestry', 'teapot', 'tempo',
  'tern', 'thistle', 'thunder', 'ticket', 'tiger', 'timber', 'toffee', 'tomato',
  'torch', 'tortoise', 'tower', 'tractor', 'trail', 'trapeze', 'trout', 'trumpet',
  'tulip', 'tundra', 'tunnel', 'turtle', 'twig', 'umbrella', 'unicorn', 'valley',
  'vanilla', 'velvet', 'vessel', 'vine', 'violet', 'volcano', 'voyage', 'wagon',
  'walnut', 'walrus', 'wander', 'wasabi', 'water', 'weasel', 'whale', 'wheat',
  'willow', 'window', 'winter', 'wolf', 'wonder', 'wren', 'yacht', 'yellow',
  'yonder', 'zebra', 'zenith', 'zephyr', 'zinc',
]

/** De-duplicated so `log2(WORD_LIST.length)` is an exact measure of the keyspace. */
export const WORD_LIST: readonly string[] = [...new Set(RAW_WORDS)]

export const WORD_LIST_SIZE = WORD_LIST.length
