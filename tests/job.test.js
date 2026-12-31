import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shops, exits, contract, resolve, score, grade } from '../src/rules.js'
test('a new contract always allows escape, and closes the previous exit', () => {
  for (let i = 0; i < 500; i++) {
    const previous = (i % 5) - 1,
      job = contract(previous)
    assert.ok(shops.includes(job.target))
    assert.notEqual(job.closed, job.out)
    assert.ok(exits.includes(job.exit))
    if (previous >= 0) assert.equal(job.closed, previous)
    assert.deepEqual(job.clue.toSorted(), job.code.toSorted())
    assert.equal(new Set(job.clue).size, 3)
    assert.deepEqual(grade(job.code, job.code), ['hit', 'hit', 'hit'])
  }
})
test('a wrong code and a collision reduce the take', () => {
  assert.equal(score(10, 1, 1), 47500)
  assert.equal(score(0, 45, 99), 0)
  assert.deepEqual(grade([4, 2, 1], [1, 2, 6]), ['move', 'hit', 'miss'])
})
test('all vault doors are passable on foot and block cars', () => {
  for (const { x, z } of shops) {
    let pos = { x, z }
    assert.equal(resolve(pos, false), false)
    assert.equal(resolve(pos, true), true)
    assert.ok(Math.abs(pos.x) < 10)
  }
})
test('every exit can be crossed by car', () => {
  for (const e of exits) assert.equal(resolve({ ...e }, true), false)
})
