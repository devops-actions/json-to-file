[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/devops-actions/json-to-file/badge)](https://api.securityscorecards.dev/projects/github.com/devops-actions/json-to-file)
[![build-test](https://github.com/devops-actions/json-to-file/actions/workflows/test.yml/badge.svg)](https://github.com/devops-actions/json-to-file/actions/workflows/test.yml)


# Purpose
Write JSON from to a file, without having to worry about string escaping on a bash script.

# Usage
``` yaml
- uses: devops-actions/json-to-file@v2.0.0
  with:
    json: '{"test": "test"}'
    filename: 'test.json'
```

# Behavior
These points apply to releases after `v2.0.0`:

- **The JSON has to be valid.** The action fails on invalid or empty JSON and does not write the file. `v2.0.0` and older wrote any text to the file.
- **The text is not reformatted.** Spacing, key order and escapes stay the way you passed them in. Only whitespace before and after the JSON is removed, the same as in older versions.
- **Missing folders are created**, so `filename: 'some/new/folder/test.json'` works. An existing file is overwritten.
- **The action does not log the JSON.** It only logs the file name and the size, and error messages do not contain the content either.

## Sensitive values
The GitHub runner itself prints the inputs of every step in the log, under `with:`. The action cannot prevent that. Values from `secrets` are masked there automatically. Mask any other sensitive value with [`::add-mask::`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands#masking-a-value-in-a-log) in an earlier step, before you pass it to this action.
