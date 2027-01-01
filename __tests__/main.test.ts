import * as cp from 'child_process'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import {afterEach, beforeEach, describe, expect, test} from '@jest/globals'

const action = path.join(__dirname, '..', 'dist', 'main.js')
let workspace: string

beforeEach(() => {
  workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'json-to-file-'))
})

afterEach(() => {
  fs.rmSync(workspace, {recursive: true, force: true})
})

// Runs the bundled action the way the runner does: inputs as environment
// variables, and everything it prints ends up in the build log.
function runAction(
  json: string,
  filename: string
): {status: number | null; output: string} {
  const result = cp.spawnSync(process.execPath, [action], {
    cwd: workspace,
    encoding: 'utf8',
    env: {...process.env, INPUT_JSON: json, INPUT_FILENAME: filename}
  })
  return {status: result.status, output: result.stdout + result.stderr}
}

function readFile(filename: string): string {
  return fs.readFileSync(path.join(workspace, filename), 'utf8')
}

describe('writing the file', () => {
  test.each([
    ['compact', '{"foo":"bar"}'],
    ['unusual formatting', '{ "b" :1,\n\n   "a":  [1,2 ],"n": 1.0 }'],
    ['quotes and escapes', `{"a": "it's \\"quoted\\" \\u00e9 $HOME \`x\`"}`],
    ['duplicate keys', '{"a": 1, "a": 2}'],
    ['a top level array', '[1, 2, 3]'],
    ['a top level null', 'null']
  ])('keeps the original text: %s', (_name, json) => {
    const {status} = runAction(json, 'test.json')

    expect(status).toBe(0)
    expect(readFile('test.json')).toBe(json)
  })

  test('creates missing parent folders', () => {
    const {status} = runAction('{"foo": "bar"}', 'some/new/folder/test.json')

    expect(status).toBe(0)
    expect(readFile('some/new/folder/test.json')).toBe('{"foo": "bar"}')
  })

  test('overwrites an existing file', () => {
    fs.writeFileSync(path.join(workspace, 'test.json'), 'old and longer text')

    expect(runAction('{}', 'test.json').status).toBe(0)
    expect(readFile('test.json')).toBe('{}')
  })
})

describe('logging', () => {
  test('logs the file name and the size in bytes, not the content', () => {
    // é is two bytes in UTF-8
    const json = '{"password": "s3cr3t-é"}'
    const {status, output} = runAction(json, 'test.json')

    expect(status).toBe(0)
    expect(output).toContain('test.json (25 bytes)')
    expect(output).not.toContain('s3cr3t')
    expect(output).not.toContain('password')
  })
})

describe('failures', () => {
  test.each([
    ['an unquoted value', '{"password": s3cr3t}'],
    ['plain text', 's3cr3t'],
    ['a missing bracket', '{"password": "s3cr3t"'],
    ['text after the JSON', '{"password": 1} s3cr3t'],
    ['only whitespace', '  ']
  ])('fails on invalid JSON without showing it: %s', (_name, json) => {
    const {status, output} = runAction(json, 'folder/test.json')

    expect(status).toBe(1)
    expect(output).toContain(`::error::The 'json' input is not valid JSON`)
    expect(output).not.toContain('s3cr3t')
    expect(output).not.toContain('password')
    expect(fs.existsSync(path.join(workspace, 'folder'))).toBe(false)
  })

  test('does not touch an existing file when the JSON is invalid', () => {
    fs.writeFileSync(path.join(workspace, 'test.json'), '{"old": true}')

    expect(runAction('{invalid', 'test.json').status).toBe(1)
    expect(readFile('test.json')).toBe('{"old": true}')
  })

  test('fails without showing the content when the file cannot be written', () => {
    fs.writeFileSync(path.join(workspace, 'blocked'), '')
    const {status, output} = runAction(
      '{"password": "s3cr3t"}',
      'blocked/test.json'
    )

    expect(status).toBe(1)
    expect(output).toContain('::error::')
    expect(output).not.toContain('s3cr3t')
  })

  test.each([
    ['json', '', 'test.json'],
    ['filename', '{}', '']
  ])('fails when %s is missing', (input, json, filename) => {
    const {status, output} = runAction(json, filename)

    expect(status).toBe(1)
    expect(output).toContain(`Input required and not supplied: ${input}`)
  })
})
