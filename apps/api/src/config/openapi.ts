import { z } from 'zod';
import { AssetSource, AssetType } from 'shared';
import { extractionRequestSchema } from '../schemas/extraction-schema.js';

const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const json = (schema: string) => ({
  'application/json': { schema: ref(schema) },
});
const error = (description: string) => ({
  description,
  content: json('Error'),
});
const date = { type: 'string', format: 'date-time' };
const nullableText = { type: ['string', 'null'] };
const textList = { type: 'array', items: { type: 'string' } };

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Web Asset Extractor',
    version: '0.1.0',
    description:
      'Synchronous static asset discovery from a public page or supplied HTML.',
  },
  paths: {
    '/api/v1/health': {
      get: {
        operationId: 'getHealth',
        summary: 'Check API liveness',
        responses: {
          '200': {
            description: 'Process is serving requests.',
            content: json('Health'),
          },
        },
      },
    },
    '/api/v1/extract': {
      post: {
        operationId: 'extractAssets',
        summary: 'Discover, normalize and classify assets',
        description:
          'URL mode accepts public HTTP(S), ports 80/443, up to three redirects, a 15-second deadline and 5 MiB of decoded response data. HTML mode resolves relative references against baseUrl when supplied.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: ref('ExtractionRequest'),
              examples: {
                html: {
                  value: {
                    inputType: 'HTML',
                    html: '<img src="/logo.png">',
                    baseUrl: 'https://example.org/',
                  },
                },
                url: {
                  value: { inputType: 'URL', url: 'https://example.org/' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Distinct assets and nonfatal discovery warnings.',
            content: json('ExtractionResponse'),
          },
          '400': error(
            'Invalid JSON, input fields, or disallowed destination.',
          ),
          '413': error('Request body or remote page exceeds its byte limit.'),
          '502': error('DNS, connection, remote HTTP or redirect failure.'),
          '504': error('Remote fetch deadline expired.'),
          '500': error('Unexpected internal error.'),
        },
      },
    },
  },
  components: {
    schemas: {
      ExtractionRequest: z.toJSONSchema(extractionRequestSchema, {
        target: 'draft-2020-12',
        io: 'input',
      }),
      Asset: {
        type: 'object',
        required: [
          'id',
          'url',
          'originalUrl',
          'name',
          'type',
          'extension',
          'mimeType',
          'sources',
        ],
        properties: {
          id: {
            type: 'string',
            description: 'Identifier derived from the normalized URL.',
          },
          url: {
            type: 'string',
            format: 'uri',
            description: 'Absolute URL without fragment.',
          },
          originalUrl: {
            type: 'string',
            description: 'First discovered reference before URL resolution.',
          },
          name: { type: 'string' },
          type: { type: 'string', enum: Object.values(AssetType) },
          extension: nullableText,
          mimeType: {
            ...nullableText,
            description: 'Inferred from extension.',
          },
          sources: {
            type: 'array',
            uniqueItems: true,
            items: { type: 'string', enum: Object.values(AssetSource) },
          },
        },
      },
      ExtractionResponse: {
        type: 'object',
        required: ['assets', 'metadata', 'warnings'],
        properties: {
          assets: { type: 'array', items: ref('Asset') },
          warnings: textList,
          metadata: {
            type: 'object',
            required: ['totalAssets', 'durationMs', 'sourceUrl', 'extractedAt'],
            properties: {
              totalAssets: { type: 'integer', minimum: 0 },
              durationMs: { type: 'integer', minimum: 0 },
              sourceUrl: {
                ...nullableText,
                description: 'Final fetched URL or supplied HTML base URL.',
              },
              extractedAt: date,
            },
          },
        },
      },
      Health: {
        type: 'object',
        required: ['status', 'service', 'timestamp'],
        properties: {
          status: { const: 'ok' },
          service: { const: 'asset-extractor-api' },
          timestamp: date,
        },
      },
      Error: {
        type: 'object',
        required: ['error'],
        properties: {
          error: { type: 'string' },
          details: {
            type: 'object',
            description: 'Present on input schema errors.',
            properties: {
              formErrors: textList,
              fieldErrors: { type: 'object', additionalProperties: textList },
            },
          },
        },
      },
    },
  },
};
