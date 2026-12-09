import type { ILoadOptionsFunctions, INodePropertyOptions } from 'n8n-workflow';

export const MALIBU_DEFAULT_BASE_URL = 'https://api.malibu.tech/v1';

export const CURATED_MALIBU_MODELS: INodePropertyOptions[] = [
  {
    name: 'DeepSeek V4.1 Flash (deepseek/deepseek-v4.1-flash)',
    value: 'deepseek/deepseek-v4.1-flash',
    description: 'Fast coding and reasoning model ($0.020 / $0.120 per 1M tokens)',
  },
  {
    name: 'DeepSeek V4.1 Flash Uncensored (deepseek/deepseek-v4.1-flash-uncensored)',
    value: 'deepseek/deepseek-v4.1-flash-uncensored',
    description: 'Uncensored DeepSeek V4.1 Flash (#4 on BasedBench)',
  },
  {
    name: 'DeepSeek V4.1 Flash Uncensored TEE (deepseek/deepseek-v4.1-flash-uncensored-tee)',
    value: 'deepseek/deepseek-v4.1-flash-uncensored-tee',
    description: 'Hardware-attested Intel TDX / NVIDIA TEE uncensored route',
  },
  {
    name: 'GLM 5.3 Flash Uncensored (zai-org/glm-5.3-flash-uncensored)',
    value: 'zai-org/glm-5.3-flash-uncensored',
    description: 'Uncensored GLM 5.3 Flash (1M free tokens/day pool)',
  },
  {
    name: 'Kimi K3.1 Pro Uncensored (moonshotai/kimi-k3.1-pro-uncensored)',
    value: 'moonshotai/kimi-k3.1-pro-uncensored',
    description: 'Uncensored Kimi K3.1 Pro long-context model',
  },
  {
    name: 'Qwen 4 35B A3B Uncensored (qwen-4-35b-a3b-uncensored)',
    value: 'qwen-4-35b-a3b-uncensored',
    description: 'Uncensored Qwen 4 35B MoE',
  },
  {
    name: 'Claude Sonnet 5.5 (claude-sonnet-5-5)',
    value: 'claude-sonnet-5-5',
    description: 'Frontier Claude Sonnet 5.5 via unified Malibu credits',
  },
  {
    name: 'GPT 6.2 Astra (gpt-6.2-astra)',
    value: 'gpt-6.2-astra',
    description: 'Frontier GPT 6.2 Astra via unified Malibu credits',
  },
];

export function normalizeBaseUrl(raw?: unknown): string {
  const s = typeof raw === 'string' && raw.trim() ? raw.trim() : MALIBU_DEFAULT_BASE_URL;
  return s.replace(/\/+$/, '');
}

export async function loadMalibuModels(
  ctx: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
  const byValue = new Map<string, INodePropertyOptions>();
  for (const item of CURATED_MALIBU_MODELS) {
    byValue.set(String(item.value), item);
  }

  try {
    const credentials = await ctx.getCredentials('malibuApi');
    const baseUrl = normalizeBaseUrl(credentials?.baseUrl);
    const response = (await ctx.helpers.httpRequestWithAuthentication.call(ctx, 'malibuApi', {
      method: 'GET',
      url: `${baseUrl}/models`,
      json: true,
    })) as { data?: Array<{ id?: string; name?: string }> };

    const remote = Array.isArray(response?.data) ? response.data : [];
    for (const entry of remote) {
      const id = typeof entry?.id === 'string' ? entry.id.trim() : '';
      if (!id || byValue.has(id)) continue;
      const label = typeof entry?.name === 'string' && entry.name.trim() ? entry.name.trim() : id;
      byValue.set(id, {
        name: label === id ? id : `${label} (${id})`,
        value: id,
      });
    }
  } catch {
    // Return curated defaults if credentials are not yet saved or /models is unreachable.
  }

  return [...byValue.values()];
}
