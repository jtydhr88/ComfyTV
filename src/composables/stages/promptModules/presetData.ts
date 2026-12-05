export const CAMERA_MOVES: Record<string, string> = {
  static: 'static locked-off camera',
  pushIn: 'slow push-in toward the subject',
  pullOut: 'slow pull-back revealing the scene',
  panLeft: 'camera pans left',
  panRight: 'camera pans right',
  tiltUp: 'camera tilts up',
  tiltDown: 'camera tilts down',
  orbit: 'camera orbits around the subject',
  tracking: 'tracking shot following the subject',
  crane: 'crane shot rising up over the scene',
  handheld: 'handheld camera with natural shake',
  truckLeft: 'camera trucks sideways to the left, keeping the subject in frame',
  truckRight: 'camera trucks sideways to the right, keeping the subject in frame',
  craneDown: 'crane shot descending from high above down to eye level',
  pedestalUp: 'camera rises straight up on a pedestal, level and steady',
  dollyZoom: 'dolly zoom: the camera moves back while the lens zooms in, the background stretches behind the subject',
  arc: 'camera arcs in a smooth half circle around the subject',
  followBehind: 'camera follows close behind the subject as they walk forward',
  aerial: 'high aerial drone shot gliding slowly over the scene',
  fpv: 'fast FPV drone flight weaving low through the scene toward the subject',
}

export const CAMERA_ANGLES: Record<string, string> = {
  birdEye: 'high-angle shot looking down on the subject',
  level: 'eye-level shot',
  overShoulder: 'over-the-shoulder shot',
  wormEye: 'low-angle shot looking up at the subject',
}

export interface Look {
  id: string
  group: string
  prompt: string
}

export const LOOKS: Look[] = [
  { id: 'natural', group: 'photo', prompt: 'natural realism: true-to-life colour and skin, soft daylight from a window, a 35mm lens at eye level, moderate depth of field, sharp clean detail with no stylisation' },
  { id: 'storybook', group: 'photo', prompt: 'storybook symmetry: flat frontal staging, the frame mirrored around its centre, pastel production design with a few saturated accents, even soft light with almost no shadow, a wide lens at deep focus, clean crisp finish' },
  { id: 'noir', group: 'photo', prompt: 'film noir: high-contrast black and white, one hard key light from a low side angle, slatted window-blind shadows across walls and faces, haze and cigarette smoke, inky blacks, deep focus, fine film grain' },
  { id: 'documentary', group: 'photo', prompt: 'observational documentary: natural available light only, handheld 35mm framing that follows the action, unposed moments, true-to-life muted colour, mild grain and slight motion blur' },
  { id: 'coming-of-age', group: 'photo', prompt: 'coming-of-age summer: warm late-afternoon backlight with lens flare and glowing hair, soft pastel-warm grade, 50mm lens at shallow depth, gentle 16mm grain, nostalgic and tender' },
  { id: 'wuxia-epic', group: 'photo', prompt: 'wuxia epic: painterly low-saturation jade and ink tones with one warm accent, drifting mist and backlit haze, wind moving hair and clothes, diffuse overcast light, anamorphic lens with long horizontal flares' },
  { id: 'palace', group: 'photo', prompt: 'palace splendour: rich lacquer red, gold and jade colour scheme, warm low practical light with a soft golden glow, deep falloff into shadow, 85mm portrait lens, glossy opulent finish' },
  { id: 'cloud-realm', group: 'photo', prompt: 'ethereal fantasy look: luminous silk-white and pale cyan palette, soft mist and drifting glowing particles in the air, high-key diffusion with bloom on highlights, airy weightless mood' },
  { id: 'neon-alley', group: 'photo', prompt: '1990s neon alley: wet streets reflecting neon signs, saturated green and magenta spill light on faces, smeared motion blur, wide-angle handheld lens close to the face, heavy film grain' },
  { id: 'shanghai-intrigue', group: 'photo', prompt: 'old Shanghai intrigue: 1930s period suits and qipao, smoky interiors lit by tungsten table lamps, deep shadows, sepia and teal grade, 40mm anamorphic lens, restrained still camera' },
  { id: 'faded-eighties', group: 'photo', prompt: 'faded eighties: warm faded film stock with soft halation, mint green walls and red accents, overcast daylight through net curtains, 35mm film grain, slightly soft vintage glass' },
  { id: 'glass-city', group: 'photo', prompt: 'glass city drama: glass towers and skyline at blue hour, cool steel blue and neutral grade with warm skin tones, clean soft key light, 50mm lens at shallow depth, polished crisp digital image' },
  { id: 'ancestral-horror', group: 'photo', prompt: 'ancestral hall horror: dim candlelit wooden halls, paper charms and faded red lanterns, sickly green-yellow tint, underexposed with crushed shadows, wide lens close to faces, fine grain' },
  { id: 'dust-wasteland', group: 'photo', prompt: 'dust storm wasteland: dust-choked orange sky, bleached sand and rusted metal, harsh hazy top light, desaturated warm grade, long lens compressing heat shimmer, gritty texture' },
  { id: 'cold-scifi', group: 'photo', prompt: 'cold light science fiction: cold cyan-white light from practical light strips, hard clean surfaces, haze in the air, deep clean blacks, symmetrical framing, large-format sharpness' },
  { id: 'cyberpunk', group: 'photo', prompt: 'cyberpunk city: towering megastructures and holographic billboards, rain-soaked streets, saturated magenta and cyan neon against deep blue shadows, volumetric haze, wide anamorphic lens' },
  { id: 'anime-cel', group: 'anime', prompt: 'Japanese cel animation: clean confident line art, flat cel shading with one hard shadow tone, bright saturated colours, painted sky backgrounds, large expressive eyes' },
  { id: 'painted-animation', group: 'anime', prompt: 'hand-painted animation: soft gouache and watercolour backgrounds full of greenery, gentle line art, warm natural palette, cosy and whimsical mood' },
  { id: 'ink-wash', group: 'illustration', prompt: 'ink-wash animation: brush strokes and ink gradients on rice paper, mostly black ink with pale vermilion and indigo washes, flat staging, large areas of empty paper' },
  { id: 'watercolor', group: 'illustration', prompt: 'delicate watercolour: transparent washes bleeding into each other, visible paper texture, soft edges, light pencil underdrawing, airy pastel palette with white paper left showing' },
  { id: 'fantasy-3d', group: 'cg', prompt: '3D fantasy animation feature: stylised characters with detailed hair and cloth, soft subsurface skin, volumetric god rays through haze, saturated fantasy palette, cinematic shallow depth of field' },
  { id: 'family-3d', group: 'cg', prompt: 'family 3D animation: rounded appealing character shapes, soft global illumination and bounce light, saturated cheerful colours, smooth subsurface materials, gentle depth of field' },
  { id: 'claymation', group: 'cg', prompt: 'stop-motion claymation: the characters and props are handmade plasticine models that keep their age, with visible thumbprints, miniature handcrafted sets, warm practical lighting, shallow macro depth of field, slightly uneven tactile textures' },
]
