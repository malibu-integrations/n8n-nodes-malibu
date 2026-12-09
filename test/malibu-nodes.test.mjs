import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { MalibuApi, Malibu, MalibuChatModel } = require('../dist/index.js');

test('MalibuApi credential defines Bearer auth, /models test, and ?ref=ghn8n', () => {
  const cred = new MalibuApi();
  assert.equal(cred.name, 'malibuApi');
  assert.equal(cred.documentationUrl, 'https://malibu.tech/console/keys/?ref=ghn8n');
  assert.equal(cred.authenticate.properties.headers.Authorization, '=Bearer {{$credentials.apiKey}}');
  assert.equal(cred.test.request.url, '/models');
  const baseUrlProp = cred.properties.find((p) => p.name === 'baseUrl');
  assert.equal(baseUrlProp.default, 'https://api.malibu.tech/v1');
});

test('MalibuChatModel exposes AiLanguageModel output and returns ChatOpenAI', async () => {
  const node = new MalibuChatModel();
  assert.deepEqual(node.description.outputs, ['ai_languageModel']);
  assert.equal(node.description.codex.resources.primaryDocumentation[0].url, 'https://malibu.tech/console/keys/?ref=ghn8n');

  const modelOptions = await node.methods.loadOptions.getModels.call({
    getCredentials: async () => {
      throw new Error('no credentials');
    },
  });
  const values = modelOptions.map((m) => m.value);
  for (const expected of [
    'deepseek/deepseek-v4.1-flash',
    'deepseek/deepseek-v4.1-flash-uncensored',
    'zai-org/glm-5.3-flash-uncensored',
    'claude-sonnet-5-5',
    'gpt-6.2-astra',
  ]) {
    assert.ok(values.includes(expected), `missing curated model ${expected}`);
  }

  const fakeCtx = {
    getCredentials: async () => ({
      apiKey: 'mp_test_key',
      baseUrl: 'https://api.malibu.tech/v1/',
    }),
    getNodeParameter: (name) => {
      if (name === 'model') return 'deepseek/deepseek-v4.1-flash';
      if (name === 'options') return { customModel: 'zai-org/glm-5.3-flash-uncensored', temperature: 0.2 };
      return undefined;
    },
    getNode: () => ({ name: 'Malibu Chat Model' }),
  };

  const supplied = await node.supplyData.call(fakeCtx, 0);
  assert.ok(supplied.response);
  assert.equal(supplied.response.model, 'zai-org/glm-5.3-flash-uncensored');
  assert.equal(supplied.response.useResponsesApi, false);
});

test('Malibu action node executes chat completions against configured baseUrl', async () => {
  const node = new Malibu();
  let capturedReq = null;

  const fakeCtx = {
    getInputData: () => [{ json: {} }],
    getCredentials: async () => ({
      apiKey: 'mp_test_key',
      baseUrl: 'https://api.malibu.tech/v1',
    }),
    getNodeParameter: (name) => {
      if (name === 'operation') return 'chat';
      if (name === 'model') return 'deepseek/deepseek-v4.1-flash-uncensored';
      if (name === 'systemPrompt') return 'Be concise.';
      if (name === 'prompt') return 'Ping';
      if (name === 'options') return {};
      return undefined;
    },
    continueOnFail: () => false,
    getNode: () => ({ name: 'Malibu' }),
    helpers: {
      httpRequestWithAuthentication: async (_credName, req) => {
        capturedReq = req;
        return {
          id: 'chatcmpl-n8n',
          choices: [{ message: { content: 'Pong' } }],
        };
      },
    },
  };

  const out = await node.execute.call(fakeCtx);
  assert.equal(capturedReq.method, 'POST');
  assert.equal(capturedReq.url, 'https://api.malibu.tech/v1/chat/completions');
  assert.equal(capturedReq.body.model, 'deepseek/deepseek-v4.1-flash-uncensored');
  assert.equal(capturedReq.body.messages.length, 2);
  assert.equal(out[0][0].json.content, 'Pong');
});
