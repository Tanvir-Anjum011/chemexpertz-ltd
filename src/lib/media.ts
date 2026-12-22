/** The looping clips and their still pictures. */
import aboutClip from '../assets/media/about.mp4';
import aboutStill from '../assets/media/about.webp';
import apiClip from '../assets/media/api.mp4';
import apiStill from '../assets/media/api.webp';
import dairyClip from '../assets/media/dairy.mp4';
import dairyStill from '../assets/media/dairy.webp';
import packagingClip from '../assets/media/packaging.mp4';
import packagingStill from '../assets/media/packaging.webp';
import textileClip from '../assets/media/textile.mp4';
import textileStill from '../assets/media/textile.webp';

export const media = {
  about: { clip: aboutClip, still: aboutStill },
  api: { clip: apiClip, still: apiStill },
  dairy: { clip: dairyClip, still: dairyStill },
  packaging: { clip: packagingClip, still: packagingStill },
  textile: { clip: textileClip, still: textileStill },
} as const;

export type MediaName = keyof typeof media;
