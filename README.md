<p align="center">
  <a href="https://malibu.tech">
    <img src="https://raw.githubusercontent.com/MalibuAI/.github/main/assets/malibu-sunset-official.png" alt="Malibu" width="100%" />
  </a>
</p>

# n8n-nodes-malibu

Official n8n community node package for [Malibu](https://malibu.tech), connecting n8n workflows and AI Agents to 52+ uncensored, Intel TDX / NVIDIA TEE, and frontier AI models over `https://api.malibu.tech/v1`.

Get a free API key (1M free tokens/day, no card required) at [malibu.tech/console/keys](https://malibu.tech/console/keys/?ref=ghn8n).

## Installation in n8n

### Community Nodes UI (Recommended)

1. In n8n, open **Settings -> Community Nodes**.
2. Click **Install a community node**.
3. Enter `n8n-nodes-malibu` and confirm installation.

### Manual npm Installation

```bash
npm install n8n-nodes-malibu
```

## Included Nodes

- **Malibu Chat Model (`malibuChatModel`)**: AI Agent and LLM Chain sub-node providing a LangChain-compatible chat model backed by Malibu.
- **Malibu (`malibu`)**: Standard workflow node with `Chat Completion` and `List Models` operations (`usableAsTool: true`).

## Credential Setup

1. Create a new **Malibu API** credential in n8n.
2. Mint a free key at [malibu.tech/console/keys](https://malibu.tech/console/keys/?ref=ghn8n) and paste it into **API Key**.
3. Leave **Base URL** at `https://api.malibu.tech/v1`.

## Supported Models

Both nodes dynamically load active models from `GET /v1/models` and include curated defaults out of the box:

- `deepseek/deepseek-v4.1-flash`
- `deepseek/deepseek-v4.1-flash-uncensored`
- `deepseek/deepseek-v4.1-flash-uncensored-tee` (hardware-attested TEE route)
- `zai-org/glm-5.3-flash-uncensored` (1M free tokens/day pool)
- `moonshotai/kimi-k3.1-pro-uncensored`
- `qwen-4-35b-a3b-uncensored`
- `claude-sonnet-5-5`
- `gpt-6.2-astra`

You can also enter any model string from [malibu.tech/models](https://malibu.tech/models/) using the **Custom Model ID** option.

On **Malibu Plans** (`Starter Plan`, `Builder Plan`, `Pro Plan`, `Max Plan`), 100% of your Base USDC deposit remains in your account as non-expiring universal credits across all 52+ models while unlocking 30-day discounted rates. See [malibu.tech/plans](https://malibu.tech/plans/).

## Links

- [Mint API Key (1M free tokens/day)](https://malibu.tech/console/keys/?ref=ghn8n)
- [Model Catalog & Pricing](https://malibu.tech/models/)
- [TEE Verification Center](https://malibu.tech/verify/)
- [Agent Onboarding Skill](https://get.malibu.tech/skill.md)
