import { describe, expect, it } from 'bun:test'
import { CodexAppServerRendererEventMapper } from './codex-app-server'

function message(id: string, text: string) {
  return [
    { method: 'item/started', params: { item: { id, type: 'agentMessage', text: '', phase: null } } },
    { method: 'item/completed', params: { item: { id, type: 'agentMessage', text, phase: null } } }
  ]
}

function item(id: string, type: string) {
  return [
    { method: 'item/started', params: { item: { id, type } } },
    { method: 'item/completed', params: { item: { id, type } } }
  ]
}

function answerFor(events: unknown[]): string | undefined {
  const mapper = new CodexAppServerRendererEventMapper()
  const output = [
    ...events.flatMap(event => mapper.process(event)),
    ...mapper.process({
      method: 'turn/completed',
      params: { turn: { id: 'turn', status: 'completed', items: [] } }
    }),
    ...mapper.flush()
  ]
  const done = output.find(event => event.type === 'renderer.done')
  return done?.type === 'renderer.done' ? done.answerMarkdown : undefined
}

describe('unphased answers', () => {
  it('keeps the answer when the turn ends with a reasoning item', () => {
    expect(answerFor([...message('a', 'The answer.'), ...item('r', 'reasoning')])).toBe('The answer.')
  })

  it('drops a progress message followed by reasoning and a tool call', () => {
    expect(
      answerFor([
        ...message('a', 'Checking.'),
        ...item('r', 'reasoning'),
        ...item('c', 'commandExecution'),
        ...message('b', 'The answer.')
      ])
    ).toBe('The answer.')
  })

  it('drops a progress message followed by reasoning and another message', () => {
    expect(
      answerFor([
        ...message('a', 'Checking.'),
        ...item('r', 'reasoning'),
        ...message('b', 'The answer.')
      ])
    ).toBe('The answer.')
  })
})
