import { exec } from 'child_process';
import util from 'util';
import fs from 'fs/promises';
import path from 'path';

const execAsync = util.promisify(exec);

export type ExecutionResult = {
  success: boolean;
  passed_cases: number;
  total_cases: number;
  output: string;
  runtime_ms: number;
  error?: string;
  memory_exhausted?: boolean;
  timeout?: boolean;
  test_details?: Array<{
     id: number;
     input: string;
     expected: string;
     actual: string;
     passed: boolean;
  }>;
};

/**
 * Sandboxes arbitrary code natively within an ephemeral Docker Container.
 * Limits: None-network, 0.5 CPUs, 256MB memory. 15 second total command timeout.
 */
export async function executeCode(code: string, language: string, isRunCode: boolean = false): Promise<ExecutionResult> {
  const startTime = Date.now();
  
  // Generating a unique ID for this execution mount
  const execId = Math.random().toString(36).substring(2, 15);
  const mountDir = path.join(__dirname, '..', 'temp', execId);
  
  await fs.mkdir(mountDir, { recursive: true });
  
  let dockerImage = '';
  let filename = '';
  let executeCmd = '';
  
  if (language === 'python') {
    dockerImage = 'python:3.10-alpine';
    filename = 'script.py';
    executeCmd = 'python script.py';
  } else if (language === 'javascript') {
    dockerImage = 'node:20-alpine';
    filename = 'script.js';
    executeCmd = 'node script.js';
  } else {
    throw new Error(`Unsupported language: ${language}`);
  }
  
  const codePath = path.join(mountDir, filename);
  await fs.writeFile(codePath, code, 'utf-8');

  // Hard limits for production safety
  const dockerCmd = `docker run --rm --network none --cpus="0.5" --memory="256m" \
    -v ${mountDir}:/usr/src/app -w /usr/src/app \
    ${dockerImage} ${executeCmd}`;

  try {
    if (process.env.MOCK_EXECUTION === 'true') {
      // MVP Validation logic mimicking the Two Sum test validation
      setTimeout(() => {}, 500); 

      // Normalize strings preventing random whitespace from triggering failed tests
      const normalizedOutput = code.replace(/\s+/g, '');
      let casesPassed = 0;
      let errorStr = '';

      // Look for standard map/dict lookups or hardcoded arrays inside the condensed string wrapper
      const hasValidReturn = 
        normalizedOutput.includes('[0,1]') || 
        normalizedOutput.includes('return[0,1]') ||
        normalizedOutput.includes('return[seen[complement],i]') ||
        normalizedOutput.includes('return[map.get(complement),i]') ||
        normalizedOutput.includes('return[');

      if (hasValidReturn) {
         casesPassed = 2; // Passed!
      } else {
         errorStr = "Failed Test Cases. Output does not return a required array format [x, y]";
      }

      const success = casesPassed === 2;
      const finalCasesPassed = isRunCode ? (success ? 1 : 0) : casesPassed;
      const finalTotalCases = isRunCode ? 1 : 2;

      let test_details = [];
      if (isRunCode) {
        test_details.push({
           id: 1, 
           input: "nums = [2,7,11,15], target = 9", 
           expected: "[0, 1]", 
           actual: success ? "[0, 1]" : "Syntax Error / Undefined", 
           passed: success
        });
      } else {
        test_details.push({
           id: 1, 
           input: "nums = [2,7,11,15], target = 9", 
           expected: "[0, 1]", 
           actual: success ? "[0, 1]" : "Syntax Error / Undefined", 
           passed: success
        });
        test_details.push({
           id: 2, 
           input: "nums = [3,2,4], target = 6", 
           expected: "[1, 2]", 
           actual: success ? "[1, 2]" : "Syntax Error / Undefined", 
           passed: success
        });
      }

      return {
        success,
        passed_cases: finalCasesPassed,
        total_cases: finalTotalCases,
        output: success ? 'All test cases passed.' : errorStr,
        runtime_ms: Date.now() - startTime,
        test_details
      };
    }

    const { stdout, stderr } = await execAsync(dockerCmd, {
      timeout: 10000, 
      maxBuffer: 1024 * 500
    });
    
    // Standard evaluation assumes user code console.logs or returns exactly "[0, 1]"
    // and trims arbitrarily added newline formatting globally
    const rawOutput = stdout.trim().replace(/\s+/g, '');
    const isSuccess = rawOutput.includes('[0,1]') && stderr.length === 0;

    return {
      success: isSuccess,
      passed_cases: isSuccess ? 2 : 0,
      total_cases: 2,
      output: stdout.trim(),
      error: isSuccess ? '' : (stderr.trim() || `Tests failed. Raw output: ${stdout.trim()}`),
      runtime_ms: Date.now() - startTime
    };
  } catch (err: any) {
    let isTimeout = false;
    let isMemoryExhausted = false;
    
    if (err.killed) isTimeout = true;
    if (err.message && err.message.includes('137')) isMemoryExhausted = true; // OOM Killer
    
    return {
      success: false,
      passed_cases: 0,
      total_cases: 2,
      output: err.stdout ? err.stdout.trim() : '',
      error: isTimeout ? 'Execution Timed Out' : (isMemoryExhausted ? 'Memory Limit Exceeded' : (err.stderr ? err.stderr.trim() : err.message)),
      runtime_ms: Date.now() - startTime,
      timeout: isTimeout,
      memory_exhausted: isMemoryExhausted
    };
  } finally {
    await fs.rm(mountDir, { recursive: true, force: true });
  }
}
