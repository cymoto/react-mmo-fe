/**
 * The error boundary (ErrorBoundary.tsx): the safety net that keeps a drawing error in one
 * screen from blanking the whole page. React's server drawing (renderToStaticMarkup) doesn't
 * catch errors with boundaries, so the steps React takes are called here by hand instead.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary, errorText } from '../ErrorBoundary'

/** A boundary as React would leave it after a child threw `error`. */
const caught = (error: unknown, props: Partial<ConstructorParameters<typeof ErrorBoundary>[0]> = {}) => {
  const boundary = new ErrorBoundary({ children: <p>fine</p>, ...props })
  boundary.state = ErrorBoundary.getDerivedStateFromError(error)
  return boundary
}

describe('the error boundary', () => {
  it('draws its children as they are while nothing has gone wrong', () => {
    expect(renderToStaticMarkup(<ErrorBoundary>{<p>fine</p>}</ErrorBoundary>)).toBe('<p>fine</p>')
  })

  it('draws a message saying the game is safe, with the error, once a child has thrown', () => {
    const html = renderToStaticMarkup(<>{caught(new Error('path[-1] is undefined')).render()}</>)
    expect(html).toContain('Something went wrong')
    expect(html).toContain('path[-1] is undefined')
  })

  it('draws the fallback it was given instead (even nothing at all)', () => {
    expect(renderToStaticMarkup(<>{caught(new Error('x'), { fallback: null }).render()}</>)).toBe('')
  })

  it('tells onError about the error, once it has caught it', () => {
    const onError = vi.fn()
    const error = new Error('x')
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    caught(error, { onError }).componentDidCatch(error, { componentStack: '' })
    quiet.mockRestore()
    expect(onError).toHaveBeenCalledWith(error)
  })
})

describe('errorText', () => {
  it("is an error's message, or the thrown thing as text", () => {
    expect(errorText(new Error('boom'))).toBe('boom')
    expect(errorText('boom')).toBe('boom')
    expect(errorText(undefined)).toBe('undefined')
  })
})

describe('the error boundary when something odd is thrown', () => {
  it('still draws the message when a child throws null', () => {
    expect(renderToStaticMarkup(<>{caught(null).render()}</>)).toContain('Something went wrong')
  })
})
