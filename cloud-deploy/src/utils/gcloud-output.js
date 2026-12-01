import * as exec from '@actions/exec';

import { findExecutable } from '../../../setup-gcloud/src/exec-gcloud.js';
import handleError from './error-handler.js';

/**
 * Execute gcloud and return the standard output.
 * @param {Array<string>} args command line arguments array
 * @param executable alternative executable to use if not gcloud (e.g. gsutil)
 * @param silent flag indicating if execution should be silent, defaults to false
 * @returns {Promise<string>} the trimmed standard output string
 */
const execGcloud = async (
  args,
  executable = 'gcloud',
  silent = true,
  skipErrorHandling = false,
) => {
  let output = '';
  let stderr = '';
  await exec
    .exec(findExecutable(executable), args, {
      silent,
      listeners: {
        stdout: (data) => {
          output += data.toString('utf8');
        },
        stderr: (data) => {
          stderr += data.toString('utf8');
        },
      },
    })
    .catch((err) => {
      if (skipErrorHandling) {
        // Keep gcloud's own message, for example FAILED_PRECONDITION details.
        throw new Error(stderr.trim() || err.message, { cause: err });
      } else {
        const action = `${args[1]} ${args[2]} ${args[3]}`;
        handleError(stderr.trim(), action);
      }
    });
  return output.trim();
};

export default execGcloud;
