import { circle, dome } from '../shapes'
import type { Icon } from '../types'

// two people: a dark one behind, a glass one in front
export const icon: Icon = {
  drawing: {
      back: [circle(15.6, 7.4, 3.2), dome(16.5, 19.5, 5.5, 5.8)],
      glass: circle(9.6, 8.9, 3.5) + dome(9.4, 20.5, 6.4, 6.3),
      marks: [],
    },
}
