import { describe, expect, it } from 'vitest'
import { disabledFor } from '../disabledFor'

describe('disabledFor', () => {
  it('greys the button out and shows the reason on hover', () => {
    expect(disabledFor('Not enough copper')).toEqual({ disabled: true, title: 'Not enough copper' })
  })

  it('leaves the button working, with no hover text, when there is no reason', () => {
    expect(disabledFor(null)).toEqual({ disabled: false, title: undefined })
  })
})
