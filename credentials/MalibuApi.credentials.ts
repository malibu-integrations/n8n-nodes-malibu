import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class MalibuApi implements ICredentialType {
  name = 'malibuApi';
  displayName = 'Malibu API';
  documentationUrl = 'https://malibu.tech/console/keys/?ref=ghn8n';
  icon = {
    light: 'file:../nodes/Malibu/malibu.png',
    dark: 'file:../nodes/Malibu/malibu.dark.png',
  } as const;

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      description:
        'Your Malibu API key (1M free tokens/day, no card required). Mint one at https://malibu.tech/console/keys/?ref=ghn8n',
    },
    {
      displayName: 'Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://api.malibu.tech/v1',
      required: true,
      description: 'OpenAI-compatible Malibu API base URL.',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials?.baseUrl || "https://api.malibu.tech/v1"}}',
      url: '/models',
      method: 'GET',
    },
  };
}
