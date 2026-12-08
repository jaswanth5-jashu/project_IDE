import { useEffect, useState } from 'react';
import {
  LVM,
  LVM_EMBED,
  checkEmbeddingModel,
  fetchProviderModels,
  keyHas,
  keyKeep,
  keyWipe,
  verifyApiKey,
} from '../../engines/aiEngine.js';
import { AlertIcon, CheckIcon, KeyIcon, SparkIcon } from '../Icons.jsx';

export function ApiKeyVault({
  aiConfig,
  onChangeAiConfig,
  hasKey,
  onKeyChanged,
  vaultMsg,
  onClearVaultMsg,
  isOpen = true,
  onClose,
  errorInfo,
  onRetryAi,
}) {
  const [keyInput, setKeyInput] = useState('');
  const [localMsg, setLocalMsg] = useState('');
  const [testingKey, setTestingKey] = useState(false);
  const [testingEmbed, setTestingEmbed] = useState(false);
  const [refreshingModels, setRefreshingModels] = useState(false);

  const [chatModelsMap, setChatModelsMap] = useState(LVM);
  const [embedModelsMap, setEmbedModelsMap] = useState(LVM_EMBED);
  const [embedModel, setEmbedModel] = useState(LVM_EMBED[aiConfig.provider][0]);

  useEffect(() => {
    const list = embedModelsMap[aiConfig.provider] || LVM_EMBED[aiConfig.provider] || [];
    if (!list.includes(embedModel)) {
      setEmbedModel(list[0] || '');
    }
  }, [aiConfig.provider, embedModelsMap]);

  if (!isOpen) return null;

  const handleSave = async () => {
    const k = keyInput.trim();
    if (!k) return;
    if (!(window.crypto && window.crypto.subtle)) {
      setLocalMsg('This browser context has no WebCrypto, so the key cannot be encrypted.');
      return;
    }
    await keyKeep(k);
    setKeyInput('');
    setLocalMsg('');
    onKeyChanged(keyHas());
  };

  const handleRefreshModels = async () => {
    if (!hasKey && !keyHas()) {
      setLocalMsg('Save your API key first to fetch all live models.');
      return;
    }
    setRefreshingModels(true);
    setLocalMsg(`Fetching all live ${aiConfig.provider} chat & embedding models…`);
    try {
      const { chatModels, embedModels } = await fetchProviderModels(aiConfig.provider);
      setChatModelsMap((p) => ({ ...p, [aiConfig.provider]: chatModels }));
      setEmbedModelsMap((p) => ({ ...p, [aiConfig.provider]: embedModels }));
      if (embedModels.length) setEmbedModel(embedModels[0]);
      if (chatModels.length && !chatModels.includes(aiConfig.model)) {
        onChangeAiConfig({ ...aiConfig, model: chatModels[0] });
      }
      setLocalMsg(`Loaded ${chatModels.length} chat model(s) and ${embedModels.length} embedding model(s) from ${aiConfig.provider}.`);
    } catch (e) {
      setLocalMsg(`Could not list live models: ${e.msg || e.message || 'unknown error'}`);
    } finally {
      setRefreshingModels(false);
    }
  };

  const handleTestKey = async () => {
    if (!hasKey && !keyHas()) {
      setLocalMsg('Paste and encrypt your API key first.');
      return;
    }
    setTestingKey(true);
    setLocalMsg(`Checking chat model ${aiConfig.model}…`);
    try {
      const reply = await verifyApiKey(aiConfig.provider, aiConfig.model);
      setLocalMsg(`Chat key verified (${aiConfig.model}) — reply: "${reply}"`);
    } catch (e) {
      setLocalMsg(`Key test failed: ${e.msg || e.message || e.kind || 'unknown error'}`);
    } finally {
      setTestingKey(false);
    }
  };

  const handleTestEmbedding = async () => {
    if (!hasKey && !keyHas()) {
      setLocalMsg('Paste and encrypt your API key first to test embeddings.');
      return;
    }
    setTestingEmbed(true);
    setLocalMsg(`Checking embedding model ${embedModel}…`);
    try {
      const res = await checkEmbeddingModel(aiConfig.provider, embedModel);
      setLocalMsg(`Embedding verified (${res.model}) -> ${res.dimensions}-D vector [${res.sample.join(', ')}…]`);
    } catch (e) {
      setLocalMsg(`Embedding test failed (${embedModel}): ${e.msg || e.message || 'error'}`);
    } finally {
      setTestingEmbed(false);
    }
  };

  const handleWipe = () => {
    keyWipe();
    setKeyInput('');
    setLocalMsg('');
    onKeyChanged(false);
    onClearVaultMsg && onClearVaultMsg();
  };

  const models = chatModelsMap[aiConfig.provider] || LVM[aiConfig.provider] || [];
  const embedList = embedModelsMap[aiConfig.provider] || LVM_EMBED[aiConfig.provider] || [];
  const otherProv = aiConfig.provider === 'gemini' ? 'OpenRouter' : 'Gemini';

  return (
    <div className="card check-vault-card fi">
      <div className="ch">
        <KeyIcon size={13} /> Encrypted API Key Vault · Gemini or OpenRouter
        <span className="sp" />
        {hasKey && (
          <span className="ai-encrypted-pill">
            <CheckIcon size={12} /> Your API key is encrypted
          </span>
        )}
        {onClose && <button onClick={onClose}>Close</button>}
      </div>

      <div className="vault-body" style={{ paddingTop: 10 }}>
        {!hasKey ? (
          <div className="lrow">
            <select
              value={aiConfig.provider}
              onChange={(e) => {
                const nextProv = e.target.value;
                keyWipe();
                onKeyChanged(false);
                onChangeAiConfig({
                  provider: nextProv,
                  model: (LVM[nextProv] && LVM[nextProv][0]) || '',
                });
              }}
            >
              <option value="gemini">Google Gemini</option>
              <option value="openrouter">OpenRouter</option>
            </select>

            <input
              list="tl-ai-models"
              placeholder="chat model name"
              size={22}
              value={aiConfig.model}
              onChange={(e) => onChangeAiConfig({ ...aiConfig, model: e.target.value })}
            />
            <datalist id="tl-ai-models">
              {models.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>

            <select
              value={embedModel}
              onChange={(e) => setEmbedModel(e.target.value)}
              title="Embedding model (Google / OpenRouter)"
            >
              {embedList.map((em) => (
                <option key={em} value={em}>
                  Embed: {em}
                </option>
              ))}
            </select>

            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="Paste your Gemini or OpenRouter API key"
              size={24}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
            />
            <button className="p" onClick={handleSave}>
              <KeyIcon size={13} /> Encrypt &amp; Save
            </button>
          </div>
        ) : (
          <div className="ai-encrypted-done">
            <select
              value={aiConfig.model}
              onChange={(e) => onChangeAiConfig({ ...aiConfig, model: e.target.value })}
              title="Active chat model"
            >
              {models.map((m) => (
                <option key={m} value={m}>
                  {aiConfig.provider}: {m}
                </option>
              ))}
            </select>
            <select
              value={embedModel}
              onChange={(e) => setEmbedModel(e.target.value)}
              title="Active embedding model"
            >
              {embedList.map((em) => (
                <option key={em} value={em}>
                  Embed: {em}
                </option>
              ))}
            </select>
            <button onClick={handleRefreshModels} disabled={refreshingModels} title="Fetch all live chat & embedding models">
              <SparkIcon size={12} /> {refreshingModels ? 'Fetching…' : 'Fetch All Models'}
            </button>
            <span className="sp" />
            <button onClick={handleTestKey} disabled={testingKey}>
              {testingKey ? 'Testing…' : 'Test Chat Key'}
            </button>
            <button onClick={handleTestEmbedding} disabled={testingEmbed}>
              {testingEmbed ? 'Embedding…' : 'Check Embeddings'}
            </button>
            <button className="btn-danger-outline" onClick={handleWipe}>
              Clear Key
            </button>
          </div>
        )}

        {errorInfo && (
          <div className="card vault-out" style={{ padding: 10 }}>
            <div className="fi">
              <p className="err">
                <AlertIcon size={14} /> <b>{errorInfo.t}</b>
              </p>
              <ul>
                {errorInfo.tips.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
              {errorInfo.raw && (
                <div className="sw">
                  <b>Message from the provider</b>
                  <pre>{errorInfo.raw}</pre>
                </div>
              )}
              <div className="lrow">
                <button className="p" onClick={onRetryAi}>
                  Retry
                </button>
                <button
                  onClick={() => {
                    const idx = models.indexOf(aiConfig.model);
                    onChangeAiConfig({ ...aiConfig, model: models[(idx + 1) % models.length] });
                    setTimeout(() => onRetryAi && onRetryAi(), 50);
                  }}
                >
                  Try next model
                </button>
                <button
                  onClick={() => {
                    const nextProv = aiConfig.provider === 'gemini' ? 'openrouter' : 'gemini';
                    keyWipe();
                    onKeyChanged(false);
                    onChangeAiConfig({ provider: nextProv, model: LVM[nextProv][0] });
                  }}
                >
                  Use {otherProv} instead
                </button>
              </div>
            </div>
          </div>
        )}

        {!errorInfo && (localMsg || (hasKey && vaultMsg)) && (
          <p className="note" style={{ margin: 0, color: 'var(--ac)' }}>
            {localMsg || vaultMsg}
          </p>
        )}
      </div>
    </div>
  );
}
