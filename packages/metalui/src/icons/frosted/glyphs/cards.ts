import { box } from '../shapes'
import type { Icon } from '../types'

// two cards: a dark one behind, a glass one in front with two lines of text
export const icon: Icon = {
  drawing: {
      back: [box(9.5, 3, 11.5, 14.5, 3.5)],
      glass: box(3, 8, 11.5, 13.5, 3.5),
      marks: [{ d: 'M6.6 12.9H11', w: 1.7 }, { d: 'M6.6 16.1H8.8', w: 1.7 }],
    },
}
