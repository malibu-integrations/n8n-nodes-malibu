import {
  NodeConnectionTypes,
  NodeOperationError,
  type IDataObject,
  type IExecuteFunctions,
  type ILoadOptionsFunctions,
  type INodeExecutionData,
  type INodeType,
  type INodeTypeDescription,
} from 'n8n-workflow';
import { loadMalibuModels, normalizeBaseUrl } from '../shared/models';

export class Malibu implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Malibu',
    name: 'malibu',
    icon: {
      light: 'file:malibu.png',
      dark: 'file:malibu.dark.png',
    },
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description:
      'Call Malibu 52+ uncensored, Intel TDX / NVIDIA TEE, and frontier AI models',
    defaults: {
      name: 'Malibu',
    },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: 'malibuApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'Chat Completion',
            value: 'chat',
            description: 'Generate a completion via POST /v1/chat/completions',
            action: 'Create a chat completion',
          },
          {
            name: 'List Models',
            value: 'listModels',
            description: 'List models available via GET /v1/models',
            action: 'List available models',
          },
        ],
        default: 'chat',
      },
      {
        displayName: 'Model',
        name: 'model',
        type: 'options',
        typeOptions: {
          loadOptionsMethod: 'getModels',
        },
        default: 'deepseek/deepseek-v4.1-flash',
        displayOptions: {
          show: {
            operation: ['chat'],
          },
        },
        description:
          'Select a Malibu model or override with Custom Model ID under Options.',
      },
      {
        displayName: 'System Prompt',
        name: 'systemPrompt',
        type: 'string',
        typeOptions: {
          rows: 3,
        },
        default: '',
        displayOptions: {
          show: {
            operation: ['chat'],
          },
        },
        description: 'Optional system instruction prepended to the conversation.',
      },
      {
        displayName: 'Prompt',
        name: 'prompt',
        type: 'string',
        typeOptions: {
          rows: 4,
        },
        default: '',
        required: true,
        displayOptions: {
          show: {
            operation: ['chat'],
          },
        },
        description: 'User message sent to the selected Malibu model.',
      },
      {
        displayName: 'Options',
        name: 'options',
        type: 'collection',
        placeholder: 'Add Option',
        default: {},
        displayOptions: {
          show: {
            operation: ['chat'],
          },
        },
        options: [
          {
            displayName: 'Custom Model ID',
            name: 'customModel',
            type: 'string',
            default: '',
            placeholder: 'deepseek/deepseek-v4.1-flash-uncensored',
            description: 'Optional model ID override.',
          },
          {
            displayName: 'Temperature',
            name: 'temperature',
            type: 'number',
            default: 0.7,
            typeOptions: { minValue: 0, maxValue: 2, numberPrecision: 2 },
          },
          {
            displayName: 'Max Tokens',
            name: 'maxTokens',
            type: 'number',
            default: 1024,
            typeOptions: { minValue: 1 },
          },
          {
            displayName: 'JSON Mode',
            name: 'jsonMode',
            type: 'boolean',
            default: false,
            description: 'Whether to request response_format={"type":"json_object"}.',
          },
        ],
      },
    ],
  };

  methods = {
    loadOptions: {
      async getModels(this: ILoadOptionsFunctions) {
        return loadMalibuModels(this);
      },
    },
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];
    const credentials = await this.getCredentials('malibuApi');
    const baseUrl = normalizeBaseUrl(credentials?.baseUrl);

    for (let i = 0; i < items.length; i++) {
      try {
        const operation = this.getNodeParameter('operation', i) as string;

        if (operation === 'listModels') {
          const response = (await this.helpers.httpRequestWithAuthentication.call(
            this,
            'malibuApi',
            {
              method: 'GET',
              url: `${baseUrl}/models`,
              json: true,
            },
          )) as IDataObject;

          returnData.push({
            json: response,
            pairedItem: { item: i },
          });
          continue;
        }

        const selectedModel = String(this.getNodeParameter('model', i) || '').trim();
        const systemPrompt = String(this.getNodeParameter('systemPrompt', i, '') || '').trim();
        const prompt = String(this.getNodeParameter('prompt', i) || '');
        const options = (this.getNodeParameter('options', i, {}) || {}) as {
          customModel?: string;
          temperature?: number;
          maxTokens?: number;
          jsonMode?: boolean;
        };

        const model =
          options.customModel?.trim() || selectedModel || 'deepseek/deepseek-v4.1-flash';

        const messages: Array<{ role: string; content: string }> = [];
        if (systemPrompt) {
          messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        const body: IDataObject = {
          model,
          messages,
          stream: false,
        };
        if (options.temperature !== undefined) body.temperature = options.temperature;
        if (options.maxTokens !== undefined && options.maxTokens > 0) {
          body.max_tokens = options.maxTokens;
        }
        if (options.jsonMode) {
          body.response_format = { type: 'json_object' };
        }

        const response = (await this.helpers.httpRequestWithAuthentication.call(
          this,
          'malibuApi',
          {
            method: 'POST',
            url: `${baseUrl}/chat/completions`,
            body,
            json: true,
          },
        )) as IDataObject & {
          choices?: Array<{ message?: { content?: string } }>;
        };

        const content = response.choices?.[0]?.message?.content ?? '';
        returnData.push({
          json: {
            ...response,
            content,
          },
          pairedItem: { item: i },
        });
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: {
              error: error instanceof Error ? error.message : String(error),
            },
            pairedItem: { item: i },
          });
          continue;
        }
        throw new NodeOperationError(
          this.getNode(),
          error instanceof Error ? error : new Error(String(error)),
          { itemIndex: i },
        );
      }
    }

    return [returnData];
  }
}
