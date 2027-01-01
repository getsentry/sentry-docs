import {DeleteObjectsCommand} from '@aws-sdk/client-s3';
import {describe, expect, it, vi} from 'vitest';

import {deleteStaleR2Objects, findStaleR2Keys} from './md-export-r2.mjs';

describe('findStaleR2Keys', () => {
  it('returns sorted keys present on R2 but missing from generated output', () => {
    const existing = ['product/explore/metrics.md', 'platforms/python.md', 'ai/mcp.md'];
    const generated = new Set(['platforms/python.md', 'platforms/node.md']);

    expect(findStaleR2Keys(existing, generated)).toEqual([
      'ai/mcp.md',
      'product/explore/metrics.md',
    ]);
  });

  it('returns empty array when generatedKeys is empty (safety guard)', () => {
    const existing = ['platforms/python.md', 'ai/mcp.md'];
    expect(findStaleR2Keys(existing, new Set())).toEqual([]);
  });

  it('returns empty array when all existing keys are still generated', () => {
    const existing = ['a.md', 'b.md'];
    expect(findStaleR2Keys(existing, new Set(['a.md', 'b.md', 'c.md']))).toEqual([]);
  });
});

describe('deleteStaleR2Objects', () => {
  it('does not call S3 when there are no stale keys', async () => {
    const send = vi.fn();
    const result = await deleteStaleR2Objects({
      s3Client: {send},
      bucket: 'sentry-docs',
      existingKeys: ['index.md'],
      generatedKeys: new Set(['index.md']),
    });

    expect(send).not.toHaveBeenCalled();
    expect(result).toEqual({staleCount: 0, deletedCount: 0, errors: []});
  });

  it('deletes stale keys in batches using DeleteObjectsCommand', async () => {
    const send = vi.fn().mockResolvedValue({Errors: []});
    const existing = ['stale-1.md', 'keep.md', 'stale-2.md', 'stale-3.md'];
    const generated = new Set(['keep.md']);

    const result = await deleteStaleR2Objects({
      s3Client: {send},
      bucket: 'sentry-docs',
      existingKeys: existing,
      generatedKeys: generated,
      batchSize: 2,
    });

    expect(send).toHaveBeenCalledTimes(2);
    const firstCmd = send.mock.calls[0][0];
    const secondCmd = send.mock.calls[1][0];
    expect(firstCmd).toBeInstanceOf(DeleteObjectsCommand);
    expect(firstCmd.input).toEqual({
      Bucket: 'sentry-docs',
      Delete: {
        Objects: [{Key: 'stale-1.md'}, {Key: 'stale-2.md'}],
        Quiet: true,
      },
    });
    expect(secondCmd.input).toEqual({
      Bucket: 'sentry-docs',
      Delete: {
        Objects: [{Key: 'stale-3.md'}],
        Quiet: true,
      },
    });
    expect(result).toEqual({staleCount: 3, deletedCount: 3, errors: []});
  });

  it('reports partial batch errors returned by R2', async () => {
    const send = vi.fn().mockResolvedValue({
      Errors: [{Key: 'stale-2.md', Code: 'AccessDenied', Message: 'Denied'}],
    });

    const result = await deleteStaleR2Objects({
      s3Client: {send},
      bucket: 'sentry-docs',
      existingKeys: ['stale-1.md', 'stale-2.md'],
      generatedKeys: new Set(['keep.md']),
    });

    expect(result.staleCount).toBe(2);
    expect(result.deletedCount).toBe(1);
    expect(result.errors).toEqual([
      {Key: 'stale-2.md', Code: 'AccessDenied', Message: 'Denied'},
    ]);
  });
});
