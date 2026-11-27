import test from 'node:test';
import assert from 'node:assert/strict';
import type { HostClient } from '@openchamber/sdk';
import { hostFiles, FileOperationError } from '../src/platform/host-files.ts';
import { TARGET_PATH, STATE_PATH } from '../src/core/types.ts';

test('opaque file errors do not claim a Chinese-directory defect; failed writes remain uncertain', async () => {
  const cause = Object.assign(new Error('Extension operation failed.'), { code: 'HOST_REJECTED' });
  const files = hostFiles({
    async readFile() { throw cause; },
    async writeFile() { throw cause; },
  } as unknown as HostClient);
  await assert.rejects(files.read(TARGET_PATH), (error) => {
    assert.ok(error instanceof FileOperationError);
    assert.equal(error.cause, cause);
    assert.match(error.message, /未提供具体原因/);
    assert.doesNotMatch(error.message, /目录含中文|触发/);
    return true;
  });
  await assert.rejects(files.write(STATE_PATH, 'synthetic'), /覆盖状态失败.*勿直接重复写入/);
});

test('missing files remain absent, permission failures remain errors', async () => {
  const mock = (code: string) => ({ async readFile() { throw { code }; } }) as unknown as HostClient;
  assert.equal(await hostFiles(mock('NOT_FOUND')).read(TARGET_PATH), null);
  await assert.rejects(hostFiles(mock('DENIED')).read(TARGET_PATH), /文件权限不足/);
});
