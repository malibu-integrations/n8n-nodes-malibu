import { ChatOpenAI } from '@langchain/openai';
import {
  NodeConnectionTypes,
  NodeOperationError,
  type ILoadOptionsFunctions,
  type INodeType,
  type INodeTypeDescription,
  type ISupplyDataFunctions,
  type SupplyData,
} from 'n8n-workflow';
import { loadMalibuModels, normalizeBaseUrl } from '../shared/models';

export class MalibuChatModel implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Malibu Chat Model',
    name: 'malibuChatModel',
    icon: {
      light: 'file:malibu.png',
      dark: 'file:malibu.dark.png',
    },
    group: ['transform'],
    version: 1,
    description:
      'Use Malibu 52+ uncensored, Intel TDX / NVIDIA TEE, and frontier models with n8n AI Agents and Chains',
    defaults: {
      name: 'Malibu Chat Model',
    },
    codex: {
      categories: ['AI'],
      subcategories: {
        AI: ['Language Models', 'Root Nodes'],
        'Language Models': ['Chat Models (Recommended)'],
      },
      resources: {
        primaryDocumentation: [
          {
            url: 'https://malibu.tech/console/keys/?ref=ghn8n',
          },
        ],
      },
    },
    inputs: [],
    outputs: [NodeConnectionTypes.AiLanguageModel],
    outputNames: ['Model'],
    credentials: [
      {
        name: 'malibuApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Model',
        name: 'model',
        type: 'options',
        typeOptions: {
          loadOptionsMethod: 'getModels',
        },
        default: 'deepseek/deepseek-v4.1-flash',
        description:
          'Choose from Malibu models (loaded from /v1/models) or specify a custom ID under Options. Get a key at https://malibu.tech/console/keys/?ref=ghn8n',
      },
      {
        displayName: 'Options',
        name: 'options',
        placeholder: 'Add Option',
        description: 'Additional model configuration options',
        type: 'collection',
        default: {},
        options: [
          {
            displayName: 'Custom Model ID',
            name: 'customModel',
            type: 'string',
            default: '',
            placeholder: 'deepseek/deepseek-v4.1-flash-uncensored-tee',
            description: 'Optional model ID override from https://malibu.tech/models/',
          },
          {
            displayName: 'Frequency Penalty',
            name: 'frequencyPenalty',
            type: 'number',
            default: 0,
            typeOptions: { minValue: -2, maxValue: 2, numberPrecision: 2 },
            description: 'Penalize repeated tokens based on existing frequency.',
          },
          {
            displayName: 'Maximum Number of Tokens',
            name: 'maxTokens',
            type: 'number',
            default: -1,
            description: 'Maximum completion tokens (-1 uses provider default).',
          },
          {
            displayName: 'Max Retries',
            name: 'maxRetries',
            type: 'number',
            default: 2,
            description: 'Maximum retry attempts on transient network failures.',
          },
          {
            displayName: 'Presence Penalty',
            name: 'presencePenalty',
            type: 'number',
            default: 0,
            typeOptions: { minValue: -2, maxValue: 2, numberPrecision: 2 },
            description: 'Encourage discussing new topics.',
          },
          {
            displayName: 'Sampling Temperature',
            name: 'temperature',
            type: 'number',
            default: 0.7,
            typeOptions: { minValue: 0, maxValue: 2, numberPrecision: 2 },
            description: 'Controls randomness between 0 and 2.',
          },
          {
            displayName: 'Timeout (ms)',
            name: 'timeout',
            type: 'number',
            default: 60000,
            description: 'Request timeout in milliseconds.',
          },
          {
            displayName: 'Top P',
            name: 'topP',
            type: 'number',
            default: 1,
            typeOptions: { minValue: 0, maxValue: 1, numberPrecision: 2 },
            description: 'Nucleus sampling probability mass.',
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

  async supplyData(this: ISupplyDataFunctions, itemIndex: number): Promise<SupplyData> {
    const credentials = await this.getCredentials('malibuApi');
    const apiKey = typeof credentials?.apiKey === 'string' ? credentials.apiKey.trim() : '';
    if (!apiKey) {
      throw new NodeOperationError(
        this.getNode(),
        'Malibu API key is required. Mint a free key at https://malibu.tech/console/keys/?ref=ghn8n',
      );
    }

    const selectedModel = String(this.getNodeParameter('model', itemIndex) || '').trim();
    const options = (this.getNodeParameter('options', itemIndex, {}) || {}) as {
      customModel?: string;
      frequencyPenalty?: number;
      maxTokens?: number;
      maxRetries?: number;
      presencePenalty?: number;
      temperature?: number;
      timeout?: number;
      topP?: number;
    };

    const modelName = options.customModel?.trim() || selectedModel || 'deepseek/deepseek-v4.1-flash';
    const baseURL = normalizeBaseUrl(credentials?.baseUrl);

    const model = new ChatOpenAI({
      apiKey,
      model: modelName,
      useResponsesApi: false,
      temperature: options.temperature,
      topP: options.topP,
      frequencyPenalty: options.frequencyPenalty,
      presencePenalty: options.presencePenalty,
      maxTokens: options.maxTokens !== undefined && options.maxTokens > 0 ? options.maxTokens : undefined,
      timeout: options.timeout,
      maxRetries: options.maxRetries ?? 2,
      configuration: {
        baseURL,
      },
    });

    return {
      response: model,
    };
  }
}
