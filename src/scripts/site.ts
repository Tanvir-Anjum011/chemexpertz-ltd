/** Behaviour shared by every page. */
import { startClips } from './clips';
import { startInquiryBar } from './inquiry-bar';
import { startMotionControls } from './motion';
import { startNavigation } from './navigation';
import { startPressEffect } from './press-effect';

startMotionControls();
startNavigation();
startPressEffect();
startClips();
startInquiryBar();
