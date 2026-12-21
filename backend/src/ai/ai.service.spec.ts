import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiService } from './ai.service.js';

describe('AiService', () => {
  let service: AiService;
  const origKey = process.env.GEMINI_API_KEY;
  const origModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    service = new AiService();
    process.env.GEMINI_API_KEY = 'test-secret-key-never-leak';
    process.env.GEMINI_MODEL = 'gemini-3-flash-preview';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (origKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = origKey;
    }
    if (origModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = origModel;
    }
  });

  it('throws ServiceUnavailableException when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(
      service.askBiologyTutor({ question: 'Yurak nima?' }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('returns Uzbek biology answer and detects organ slug', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: 'Yurak qonni arteriyalar orqali butun tanaga haydaydi.',
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const res = await service.askBiologyTutor({
      question: 'Yurak qanday ishlaydi?',
      lang: 'uz',
      selectedOrgan: {
        slug: 'heart',
        nameUz: 'Yurak',
        nameLatin: 'Cor',
      },
    });

    expect(res.answer).toContain('Yurak');
    expect(res.model).toBe('gemini-3-flash-preview');
    expect(res.suggestedOrganSlug).toBe('heart');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0];
    expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe(
      'test-secret-key-never-leak',
    );
  });

  it('handles Russian and English questions cleanly', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: 'Лёгкие обеспечивают газообмен.' }],
                },
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: 'DNA stores genetic information.' }],
                },
              },
            ],
          }),
          { status: 200 },
        ),
      );

    const ru = await service.askBiologyTutor({
      question: 'Как работают лёгкие?',
      lang: 'ru',
    });
    expect(ru.answer).toContain('Лёгкие');
    expect(ru.suggestedOrganSlug).toBe('lungs');

    const en = await service.askBiologyTutor({
      question: 'What is DNA?',
      lang: 'en',
    });
    expect(en.answer).toContain('DNA');
    expect(en.suggestedMicroSpecimen).toBe('dna');
  });

  it('throws BadGatewayException on invalid API key without leaking the key', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('API key not valid', { status: 401 }),
    );

    try {
      await service.askBiologyTutor({ question: 'Miya nima?' });
      expect.unreachable('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(BadGatewayException);
      expect((err as Error).message).not.toContain('test-secret-key-never-leak');
    }
  });

  it('throws 429 HttpException when Gemini rate limit is exceeded', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Quota exceeded', { status: 429 }),
    );

    try {
      await service.askBiologyTutor({ question: 'Buyrak nima?' });
      expect.unreachable('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  });

  it('throws GatewayTimeoutException when request aborts on timeout', async () => {
    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(abortErr);

    await expect(
      service.askBiologyTutor({ question: 'Jigar nima?' }),
    ).rejects.toBeInstanceOf(GatewayTimeoutException);
  });

  it('synthesizes PCM audio from Gemini TTS and wraps it as valid WAV', async () => {
    const pcm = Buffer.from([1, 0, 2, 0, 3, 0, 4, 0]).toString('base64');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'audio/L16;codec=pcm;rate=24000',
                      data: pcm,
                    },
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const res = await service.synthesizeSpeech({
      text: 'Yurak qon haydaydi.',
      voiceName: 'Kore',
    });

    expect(res.mimeType).toBe('audio/wav');
    expect(res.model).toBe('gemini-2.5-flash-preview-tts');
    const wav = Buffer.from(res.audioBase64, 'base64');
    expect(wav.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(wav.subarray(8, 12).toString('ascii')).toBe('WAVE');
    expect(wav.length).toBe(44 + 8);
  });
});

