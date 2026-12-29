import { expect, onTestFinished, test } from "bun:test"

import type { Scope } from "effect"
import { Effect, Fiber, Layer } from "effect"
import { TestClock, TestConsole } from "effect/testing"

const services = Layer.mergeAll(TestClock.layer(), TestConsole.layer)

const effect = <A, E>(name: string, body: () => Effect.Effect<A, E, Scope.Scope>): void => {
  test(name, () => {
    expect.hasAssertions()
    const testEnded = new AbortController()
    const fiber = Effect.runFork(Effect.suspend(body).pipe(Effect.scoped, Effect.provide(services)), {
      signal: testEnded.signal
    })
    const finalizersDone = fiber.pipe(Fiber.await, Effect.asVoid)
    const resultUnlessBunStoppedTheTest = fiber.pipe(
      Fiber.await,
      Effect.flatMap((exit) => (testEnded.signal.aborted ? Effect.void : Effect.asVoid(exit)))
    )
    onTestFinished(() => {
      testEnded.abort()
      return Effect.runPromise(finalizersDone)
    })
    return Effect.runPromise(resultUnlessBunStoppedTheTest)
  })
}

export const it = { effect }
