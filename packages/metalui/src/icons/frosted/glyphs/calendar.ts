import { box } from '../shapes'
import type { Icon } from '../types'

// a calendar: the dark top bar with its two rings, the page in front with the date
export const icon: Icon = {
  drawing: {
      back: [box(3, 4.5, 18, 11, 3.5), box(7, 2.5, 1.8, 4, 0.9), box(15.2, 2.5, 1.8, 4, 0.9)],
      glass: box(3, 7.5, 18, 14, 3.5),
      marks: [{ d: 'M8 13.4L9.9 12.1V18.6', w: 2.2 }, { d: 'M12.8 12.3H16.6L13.9 18.6', w: 2.2 }],
    },
}
