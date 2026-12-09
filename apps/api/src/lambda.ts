import { configure } from '@codegenie/serverless-express';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { createApp } from './app.js';

export const handler = configure<APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2>({
  // API Gateway writes one access log per request, including its request ID.
  app: createApp(undefined, { logHttpRequests: false }),
  binarySettings: { contentTypes: ['image/*', 'application/octet-stream'] },
});
