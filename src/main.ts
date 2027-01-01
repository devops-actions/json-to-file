import * as core from '@actions/core'
import * as fs from 'fs'
import * as path from 'path'

// The errors from JSON.parse can include a piece of the input, so they are
// replaced with a message that never contains the content.
function assertValidJson(json: string): void {
  try {
    JSON.parse(json)
  } catch {
    throw new Error(
      `The 'json' input is not valid JSON, no file was written. The content is not shown because it can contain sensitive values.`
    )
  }
}

async function run(): Promise<void> {
  try {
    const json: string = core.getInput('json', {required: true})
    const fileName: string = core.getInput('filename', {required: true})

    core.info(`Found filename: ${fileName}`)
    assertValidJson(json)

    const filePath = path.resolve(fileName)
    fs.mkdirSync(path.dirname(filePath), {recursive: true})
    fs.writeFileSync(filePath, json)
    core.info(
      `File written successfully: ${fileName} (${Buffer.byteLength(json)} bytes)`
    )
  } catch (error) {
    core.setFailed(error instanceof Error ? error.message : String(error))
  }
}

run()
