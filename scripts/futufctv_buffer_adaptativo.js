const IRACEMA_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36';

function criarBufferAdaptativo(overrides = {}) {
  return {
    initialBufferSec: 2,
    oscillationBufferSec: 5,
    maxBufferSec: 8,
    minBufferToPlaySec: 2,
    stallBufferSec: 5,
    adaptiveOnStall: true,
    reconnectOnError: true,
    keepAlive: true,
    ...overrides,
  };
}

function criarConfigAudioEstavel(overrides = {}) {
  return {
    keepAudioFocus: true,
    unmuteOnStart: true,
    preventMuteOnBuffer: true,
    preferredCodec: 'aac',
    preferredChannels: 2,
    preferredSampleRate: 48000,
    ...overrides,
  };
}

function montarHeadersStream(streamUrl = '', extraHeaders = {}) {
  let origin = '';
  let referer = '';
  try {
    const parsed = new URL(streamUrl);
    origin = `${parsed.protocol}//${parsed.host}`;
    referer = `${origin}/`;
  } catch {}

  return {
    'User-Agent': IRACEMA_UA,
    'Accept': '*/*',
    'Connection': 'keep-alive',
    ...(referer ? { Referer: referer } : {}),
    ...(origin ? { Origin: origin } : {}),
    ...extraHeaders,
  };
}

function criarDispatcherUndici() {
  try {
    const { Agent } = require('undici');
    return new Agent({
      keepAliveTimeout: 10000,
      keepAliveMaxTimeout: 60000,
      connections: 32,
      pipelining: 1,
    });
  } catch {
    return null;
  }
}

module.exports = {
  IRACEMA_UA,
  criarBufferAdaptativo,
  criarConfigAudioEstavel,
  montarHeadersStream,
  criarDispatcherUndici,
};
