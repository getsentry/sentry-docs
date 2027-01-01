import {DeleteObjectsCommand} from '@aws-sdk/client-s3';
import pLimit from 'p-limit';

const S3_DELETE_BATCH_SIZE = 1000;

/**
 * Returns sorted R2 object keys that were not produced by the current build.
 * Returns an empty array if `generatedKeys` is empty to guard against wiping
 * the bucket on a failed or empty build.
 *
 * @param {Iterable<string>} existingKeys
 * @param {ReadonlySet<string>} generatedKeys
 * @returns {string[]}
 */
export function findStaleR2Keys(existingKeys, generatedKeys) {
  if (generatedKeys.size === 0) {
    return [];
  }
  const stale = [];
  for (const key of existingKeys) {
    if (!generatedKeys.has(key)) {
      stale.push(key);
    }
  }
  return stale.sort();
}

/**
 * Deletes stale R2 objects in S3-compliant batches of up to 1000 keys.
 *
 * @param {{
 *   s3Client: { send: (command: unknown) => Promise<{ Errors?: Array<{ Key?: string, Code?: string, Message?: string }> }> },
 *   bucket: string,
 *   existingKeys: Iterable<string>,
 *   generatedKeys: ReadonlySet<string>,
 *   batchSize?: number,
 *   concurrency?: number,
 * }} options
 * @returns {Promise<{ staleCount: number, deletedCount: number, errors: Array<{ Key?: string, Code?: string, Message?: string }> }>}
 */
export async function deleteStaleR2Objects({
  s3Client,
  bucket,
  existingKeys,
  generatedKeys,
  batchSize = S3_DELETE_BATCH_SIZE,
  concurrency = 10,
}) {
  const staleKeys = findStaleR2Keys(existingKeys, generatedKeys);
  if (staleKeys.length === 0) {
    return {staleCount: 0, deletedCount: 0, errors: []};
  }

  const batches = [];
  for (let i = 0; i < staleKeys.length; i += batchSize) {
    batches.push(staleKeys.slice(i, i + batchSize));
  }

  const limit = pLimit(concurrency);
  const errors = [];
  await Promise.all(
    batches.map(batch =>
      limit(async () => {
        const response = await s3Client.send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: {
              Objects: batch.map(Key => ({Key})),
              Quiet: true,
            },
          })
        );
        if (response?.Errors?.length) {
          errors.push(...response.Errors);
        }
      })
    )
  );

  return {
    staleCount: staleKeys.length,
    deletedCount: staleKeys.length - errors.length,
    errors,
  };
}
