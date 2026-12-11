export interface MT15ColorVariant {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: 'factory' | 'custom';
  isOfficial: boolean;
  editionLabel: string;
  disclaimer?: string;
  primaryHex: string;
  secondaryHex: string;
  rimHex: string;
  forkHex: string;
  ambientHex: string;
  tankFinish: string;
  maskFinish: string;
  wheelFinish: string;
  forkFinish: string;
  graphicsFinish: string;
  recolorWheels: boolean;
  studioWebp: string;
  transparentPng: string;
}

/**
 * Optional drop-in GLB path when a verified, licensed Yamaha MT-15 V2 mesh
 * is placed at `public/models/mt15/mt15.glb`. Kept `null` when unavailable
 * so zero browser 404 requests or substitute generic meshes occur.
 */
export const AUTHENTIC_GLB_MODEL_URL: string | null = null;

export interface SpinAngleSpec {
  code: string;
  deg: number;
  label: string;
}

export const SPIN_ANGLES: SpinAngleSpec[] = [
  { code: '000', deg: 0, label: 'FRONT' },
  { code: '045', deg: 45, label: '3/4 LEFT' },
  { code: '090', deg: 90, label: 'LEFT' },
  { code: '135', deg: 135, label: 'REAR-L' },
  { code: '180', deg: 180, label: 'REAR' },
  { code: '210', deg: 210, label: 'EXHAUST' },
  { code: '270', deg: 270, label: 'RIGHT' },
  { code: '315', deg: 315, label: '3/4 RIGHT' },
];

export function wrap360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function getClosestSpinAngle(deg: number): SpinAngleSpec {
  const norm = wrap360(deg);
  let best = SPIN_ANGLES[0];
  let bestDist = 360;
  for (const ang of SPIN_ANGLES) {
    const rawDiff = Math.abs(norm - ang.deg);
    const circDiff = Math.min(rawDiff, 360 - rawDiff);
    if (circDiff < bestDist) {
      bestDist = circDiff;
      best = ang;
    }
  }
  return best;
}

export function getSpinFrameUrl(colorId: string, angleCode: string): string {
  return `/bikes/spin/${colorId}/${angleCode}.webp`;
}

export const MT15_COLORS: MT15ColorVariant[] = [
  {
    id: 'metallic-black',
    code: '01',
    name: 'METALLIC BLACK',
    shortName: 'METALLIC BLACK',
    category: 'factory',
    isOfficial: true,
    editionLabel: 'FACTORY EDITION // STANDARD & DLX',
    primaryHex: '#181A1E',
    secondaryHex: '#35383E',
    rimHex: '#121316',
    forkHex: '#25272C',
    ambientHex: '#8E94A0',
    tankFinish: 'Metallic Black X Gloss & Matte',
    maskFinish: 'Matte Obsidian Twin-Eye Cowl',
    wheelFinish: 'Stealth Matte Black Cast Alloy',
    forkFinish: 'Dark Anodized 37mm USD',
    graphicsFinish: 'Monochrome Tone-on-Tone MT',
    recolorWheels: false,
    studioWebp: '/bikes/mt15/metallic-black.webp',
    transparentPng: '/bikes/transparent/metallic-black.png',
  },
  {
    id: 'silver-cyan',
    code: '02',
    name: 'METALLIC SILVER CYAN',
    shortName: 'SILVER CYAN',
    category: 'factory',
    isOfficial: true,
    editionLabel: 'FACTORY EDITION',
    primaryHex: '#C2C8D0',
    secondaryHex: '#00B8D9',
    rimHex: '#16181C',
    forkHex: '#C59B27',
    ambientHex: '#00B8D9',
    tankFinish: 'Brushed Metallic Silver X',
    maskFinish: 'Metallic Cyan Aero Cowl & Fender',
    wheelFinish: 'Satin Black Cast Alloy',
    forkFinish: 'Gold Anodized 37mm USD',
    graphicsFinish: 'Cyan & Neon Lime Shroud Script',
    recolorWheels: false,
    studioWebp: '/bikes/mt15/silver-cyan.webp',
    transparentPng: '/bikes/transparent/silver-cyan.png',
  },
  {
    id: 'ice-storm',
    code: '03',
    name: 'ICE STORM',
    shortName: 'ICE STORM',
    category: 'factory',
    isOfficial: true,
    editionLabel: 'FACTORY EDITION // DLX',
    primaryHex: '#EEF1F5',
    secondaryHex: '#00A2E8',
    rimHex: '#00A2E8',
    forkHex: '#C59B27',
    ambientHex: '#38B6FF',
    tankFinish: 'Pearl Ice White Matte Coat',
    maskFinish: 'Ice Pearl Cowl & Front Fender',
    wheelFinish: 'Electric Sky-Blue Cast Alloy',
    forkFinish: 'Gold Anodized 37mm USD',
    graphicsFinish: 'Electric Cyan Shroud Insignia',
    recolorWheels: true,
    studioWebp: '/bikes/mt15/ice-storm.webp',
    transparentPng: '/bikes/transparent/ice-storm.png',
  },
  {
    id: 'vivid-violet',
    code: '04',
    name: 'VIVID VIOLET METALLIC',
    shortName: 'VIVID VIOLET',
    category: 'factory',
    isOfficial: true,
    editionLabel: 'FACTORY EDITION // DLX',
    primaryHex: '#5B348B',
    secondaryHex: '#D8DCE2',
    rimHex: '#1A1B22',
    forkHex: '#C59B27',
    ambientHex: '#7A49B8',
    tankFinish: 'Deep Amethyst Violet Metallic',
    maskFinish: 'Violet Cowl / Pearl Silver Shroud',
    wheelFinish: 'Black Alloy w/ Subtle Rim Accent',
    forkFinish: 'Gold Anodized 37mm USD',
    graphicsFinish: 'Violet & Cyan Split Shroud Motif',
    recolorWheels: false,
    studioWebp: '/bikes/mt15/vivid-violet.webp',
    transparentPng: '/bikes/transparent/vivid-violet.png',
  },
  {
    id: 'ice-fluo-vermillion',
    code: '05',
    name: 'ICE FLUO VERMILLION',
    shortName: 'ICE VERMILLION',
    category: 'factory',
    isOfficial: true,
    editionLabel: 'FACTORY EDITION // DLX',
    primaryHex: '#D2D6DC',
    secondaryHex: '#FF3B1F',
    rimHex: '#FF3B1F',
    forkHex: '#C59B27',
    ambientHex: '#FF4E2A',
    tankFinish: 'Matte Light Ice-Grey Coat',
    maskFinish: 'Stealth Matte Black Cowl',
    wheelFinish: 'Fluorescent Vermillion Red Alloy',
    forkFinish: 'Gold Anodized 37mm USD',
    graphicsFinish: 'Vermillion High-Contrast Decal',
    recolorWheels: true,
    studioWebp: '/bikes/mt15/ice-fluo-vermillion.webp',
    transparentPng: '/bikes/transparent/ice-fluo-vermillion.png',
  },
  {
    id: 'cyber-green',
    code: '06',
    name: 'CYBER GREEN',
    shortName: 'CYBER GREEN',
    category: 'factory',
    isOfficial: true,
    editionLabel: 'FACTORY EDITION // DLX',
    primaryHex: '#2A342C',
    secondaryHex: '#7CFF00',
    rimHex: '#7CFF00',
    forkHex: '#C59B27',
    ambientHex: '#72E600',
    tankFinish: 'Matte Cyber Olive-Charcoal',
    maskFinish: 'Dark Slate Cowl w/ Neon Slashes',
    wheelFinish: 'Fluorescent Cyber-Green Alloy',
    forkFinish: 'Gold Anodized 37mm USD',
    graphicsFinish: 'Neon Cyber-Green Shroud Slash',
    recolorWheels: true,
    studioWebp: '/bikes/mt15/cyber-green.webp',
    transparentPng: '/bikes/transparent/cyber-green.png',
  },
  {
    id: 'racing-blue',
    code: '07',
    name: 'RACING BLUE',
    shortName: 'RACING BLUE',
    category: 'factory',
    isOfficial: true,
    editionLabel: 'FACTORY EDITION',
    primaryHex: '#0D47E8',
    secondaryHex: '#1D2129',
    rimHex: '#0D47E8',
    forkHex: '#C59B27',
    ambientHex: '#2463FF',
    tankFinish: 'Yamaha Deep Racing Blue Coat',
    maskFinish: 'Racing Blue / Charcoal Contrast',
    wheelFinish: 'Deep Racing Blue Cast Alloy',
    forkFinish: 'Gold Anodized 37mm USD',
    graphicsFinish: 'White Motorsport Shroud Lettering',
    recolorWheels: true,
    studioWebp: '/bikes/mt15/racing-blue.webp',
    transparentPng: '/bikes/transparent/racing-blue.png',
  },
  {
    id: 'monster-edition',
    code: '08',
    name: 'MONSTER EDITION',
    shortName: 'MONSTER CONCEPT',
    category: 'custom',
    isOfficial: false,
    editionLabel: 'CUSTOM RACING CONCEPT // TRACK INSPIRED',
    disclaimer: 'Custom visual concept inspired by racing graphics — not claimed as official factory trim',
    primaryHex: '#121417',
    secondaryHex: '#39FF14',
    rimHex: '#16181D',
    forkHex: '#C59B27',
    ambientHex: '#32D74B',
    tankFinish: 'Gloss & Matte Obsidian Carbon',
    maskFinish: 'Black Cowl / Track Scoop Trim',
    wheelFinish: 'Stealth Black w/ Green Pinstripe',
    forkFinish: 'Gold Anodized 37mm USD',
    graphicsFinish: 'Custom Racing Green & Blue Concept',
    recolorWheels: false,
    studioWebp: '/bikes/mt15/monster-edition.webp',
    transparentPng: '/bikes/transparent/monster-edition.png',
  },
];
