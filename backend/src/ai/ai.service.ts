import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { AskAiDto, TtsAiDto } from './ai.dto.js';

export interface AskAiResult {
  answer: string;
  model: string;
  suggestedOrganSlug?: string;
  suggestedMicroSpecimen?: 'cell' | 'dna';
}

export interface TtsAiResult {
  audioBase64: string;
  mimeType: 'audio/wav';
  model: string;
}

const DEFAULT_TTS_MODEL = 'gemini-2.5-flash-preview-tts';

const DEFAULT_FALLBACK_MODELS = [
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite-preview',
  'gemini-flash-latest',
];

const ORGAN_KEYWORDS: Array<{ slug: string; keywords: string[] }> = [
  { slug: 'heart', keywords: ['yurak', 'heart', 'сердц', 'aorta', 'ventricle', 'qorincha'] },
  { slug: 'lungs', keywords: ['o‘pka', 'opka', 'lung', 'лёгк', 'легк', 'alveol', 'bronx'] },
  { slug: 'brain', keywords: ['miya', 'brain', 'мозг', 'neyron', 'neuron', 'cerebr'] },
  { slug: 'liver', keywords: ['jigar', 'liver', 'печен', 'hepat'] },
  { slug: 'stomach', keywords: ['oshqozon', 'stomach', 'желуд', 'gastr'] },
  { slug: 'kidneys', keywords: ['buyrak', 'kidney', 'почк', 'nefron', 'nephron'] },
  { slug: 'bladder', keywords: ['siydik pufagi', 'qovuq', 'bladder', 'мочев'] },
  { slug: 'esophagus', keywords: ['qizilo‘ngach', 'esophagus', 'пищевод'] },
  { slug: 'pancreas', keywords: ['oshqozon osti', 'pancreas', 'поджелуд', 'insulin'] },
  { slug: 'small-intestine', keywords: ['ingichka ichak', 'small intestine', 'тонк'] },
  { slug: 'large-intestine', keywords: ['yo‘g‘on ichak', 'large intestine', 'толст'] },
  { slug: 'spleen', keywords: ['taloq', 'spleen', 'селезен'] },
  { slug: 'thymus', keywords: ['timus', 'thymus', 'вилочков'] },
  { slug: 'thyroid', keywords: ['qalqonsimon', 'thyroid', 'щитовид'] },
];

@Injectable()
export class AiService {
  private readonly timeoutMs = 15000;

  getModelName(): string {
    return process.env.GEMINI_MODEL?.trim() || DEFAULT_FALLBACK_MODELS[0];
  }

  isConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY?.trim());
  }

  private getModelCandidates(): string[] {
    const primary = this.getModelName();
    return [primary, ...DEFAULT_FALLBACK_MODELS.filter((m) => m !== primary)];
  }

  private buildSystemInstruction(dto: AskAiDto): string {
    const langHint =
      dto.lang === 'ru'
        ? 'Отвечай на русском языке.'
        : dto.lang === 'en'
          ? 'Respond in English.'
          : 'Respond in the exact language of the user question (Uzbek, Russian, or English; default to Uzbek if unclear).';

    const organCtx = dto.selectedOrgan?.nameUz
      ? `Currently selected 3D organ: ${dto.selectedOrgan.nameUz} (${dto.selectedOrgan.nameLatin ?? ''}). Location: ${dto.selectedOrgan.locationUz ?? 'N/A'}. Function: ${dto.selectedOrgan.functionUz ?? 'N/A'}.`
      : 'No specific 3D organ is currently selected.';

    return [
      'You are "BIOLOGIYA 3D Lab AI Ustoz", an expert human anatomy, physiology, and biology tutor.',
      'Give accurate, clear, student-friendly explanations in 2-5 concise sentences (ideal for both reading and voice narration).',
      'Stay focused on biology, human anatomy, organs, bones, muscles, nervous system, cells, and genetics.',
      langHint,
      organCtx,
    ].join(' ');
  }

  private detectSuggestedTargets(
    question: string,
    answer: string,
    selectedSlug?: string,
  ): { suggestedOrganSlug?: string; suggestedMicroSpecimen?: 'cell' | 'dna' } {
    const combined = `${question} ${answer}`.toLowerCase();
    if (combined.includes('dnk') || combined.includes('dna') || combined.includes('днк')) {
      return { suggestedMicroSpecimen: 'dna' };
    }
    if (
      combined.includes('hujayra') ||
      combined.includes('mitoxondri') ||
      combined.includes('клетк') ||
      combined.includes('mitochondri')
    ) {
      return { suggestedMicroSpecimen: 'cell' };
    }
    for (const entry of ORGAN_KEYWORDS) {
      if (entry.keywords.some((kw) => combined.includes(kw))) {
        return { suggestedOrganSlug: entry.slug };
      }
    }
    return selectedSlug ? { suggestedOrganSlug: selectedSlug } : {};
  }

  async askBiologyTutor(dto: AskAiDto): Promise<AskAiResult> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'GEMINI_API_KEY is not configured on the server.',
      );
    }

    const contents = [
      ...(dto.history ?? []).slice(-6).map((h) => ({
        role: h.role,
        parts: [{ text: h.text }],
      })),
      {
        role: 'user' as const,
        parts: [{ text: dto.question.trim() }],
      },
    ];

    const payload = {
      systemInstruction: {
        parts: [{ text: this.buildSystemInstruction(dto) }],
      },
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 512,
      },
    };

    const models = this.getModelCandidates();
    let lastStatus = 0;
    let lastErrorText = '';

    for (const model of models) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify(payload),
            signal: controller.signal,
          },
        );

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const text =
            data.candidates?.[0]?.content?.parts
              ?.map((p) => p.text ?? '')
              .join('')
              .trim() ?? '';

          if (!text) {
            throw new BadGatewayException(
              'Gemini API returned an empty response.',
            );
          }

          const targets = this.detectSuggestedTargets(
            dto.question,
            text,
            dto.selectedOrgan?.slug,
          );

          return {
            answer: text,
            model,
            ...targets,
          };
        }

        lastStatus = res.status;
        lastErrorText = await res.text().catch(() => '');

        if (res.status === 401 || res.status === 403) {
          throw new BadGatewayException(
            'Gemini API authentication failed. Check server GEMINI_API_KEY.',
          );
        }
        if (res.status === 429) {
          throw new HttpException(
            'Gemini API rate limit exceeded. Please try again shortly.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        // Try next fallback model on 404 or 503
        if (res.status === 404 || res.status === 503) {
          continue;
        }

        throw new BadGatewayException(
          `Gemini API error (${res.status}): ${lastErrorText.slice(0, 180)}`,
        );
      } catch (err) {
        if (err instanceof HttpException) {
          throw err;
        }
        if (err instanceof Error && err.name === 'AbortError') {
          throw new GatewayTimeoutException(
            'Gemini API request timed out. Please try again.',
          );
        }
        throw new BadGatewayException(
          'Failed to connect to Gemini API service.',
        );
      } finally {
        clearTimeout(timer);
      }
    }

    throw new BadGatewayException(
      `All Gemini models unavailable (${lastStatus}): ${lastErrorText.slice(0, 180)}`,
    );
  }

  private wrapPcm16AsWav(
    pcmBuffer: Buffer,
    sampleRate = 24000,
    channels = 1,
    bitsPerSample = 16,
  ): Buffer {
    const byteRate = (sampleRate * channels * bitsPerSample) / 8;
    const blockAlign = (channels * bitsPerSample) / 8;
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + pcmBuffer.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36);
    header.writeUInt32LE(pcmBuffer.length, 40);
    return Buffer.concat([header, pcmBuffer]);
  }

  async synthesizeSpeech(dto: TtsAiDto): Promise<TtsAiResult> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'GEMINI_API_KEY is not configured on the server.',
      );
    }

    const model = process.env.GEMINI_TTS_MODEL?.trim() || DEFAULT_TTS_MODEL;
    const voiceName = dto.voiceName || 'Kore';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: dto.text.trim() }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          }),
          signal: controller.signal,
        },
      );

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        if (res.status === 401 || res.status === 403) {
          throw new BadGatewayException(
            'Gemini TTS authentication failed. Check server GEMINI_API_KEY.',
          );
        }
        if (res.status === 429) {
          throw new HttpException(
            'Gemini TTS rate limit exceeded. Please try again shortly.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        throw new BadGatewayException(
          `Gemini TTS error (${res.status}): ${errTxt.slice(0, 180)}`,
        );
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { mimeType?: string; data?: string };
            }>;
          };
        }>;
      };
      const inlineData = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inlineData?.data) {
        throw new BadGatewayException('Gemini TTS returned empty audio.');
      }

      const rateMatch = inlineData.mimeType?.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      const pcmBuffer = Buffer.from(inlineData.data, 'base64');
      const wavBuffer = this.wrapPcm16AsWav(pcmBuffer, sampleRate);

      return {
        audioBase64: wavBuffer.toString('base64'),
        mimeType: 'audio/wav',
        model,
      };
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      if (err instanceof Error && err.name === 'AbortError') {
        throw new GatewayTimeoutException('Gemini TTS request timed out.');
      }
      throw new BadGatewayException('Failed to connect to Gemini TTS service.');
    } finally {
      clearTimeout(timer);
    }
  }
}

