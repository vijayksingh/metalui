'use client';

import * as React from 'react';
import type { FrostedIconName } from './catalog.generated';
import { FrostedGlyph, type FrostedIconProps } from './FrostedGlyph';
import { FROSTED_GLYPHS } from './glyphs.generated';
import type { Icon } from './types';
import { known } from '../../text/values';

/** What an unknown name draws: nothing, in the icon's own place. */
const BLANK: Icon = { drawing: { back: [], glass: '', marks: [] } };

/** A frosted icon by name, for when the name comes from data. It carries the whole set; a named import ships one icon. */
export const FrostedIcon = React.forwardRef<SVGSVGElement, FrostedIconProps & { name: FrostedIconName }>(function FrostedIcon({ name, ...props }, ref) {
  return <FrostedGlyph ref={ref} glyph={known(FROSTED_GLYPHS, name, BLANK, 'frosted icon')} {...props} />;
});
