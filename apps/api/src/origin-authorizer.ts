import { timingSafeEqual } from 'node:crypto';
import type {
  APIGatewayRequestAuthorizerEventV2,
  APIGatewaySimpleAuthorizerResult,
} from 'aws-lambda';

export async function handler(
  event: APIGatewayRequestAuthorizerEventV2,
): Promise<APIGatewaySimpleAuthorizerResult> {
  const expected = process.env['GATEWAY_ORIGIN_KEY'];
  const supplied = event.identitySource?.[0];
  if (!expected || !supplied || !/^[a-fA-F0-9]{64}$/.test(expected)) {
    return { isAuthorized: false };
  }
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return {
    isAuthorized: suppliedBytes.length === expectedBytes.length &&
      timingSafeEqual(suppliedBytes, expectedBytes),
  };
}
