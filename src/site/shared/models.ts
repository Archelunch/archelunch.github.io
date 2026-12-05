/**
 * What each model card measured, as published on Hugging Face (Egzakta/<model>), read
 * 2026-12-05. Nothing here is computed or estimated except the percentage cut in a row, which
 * is 1 − model / base and matches the cards' own "Cut" columns where they print one.
 * Update from the card when a model card changes; never by hand from memory.
 */

export interface Bench {
  bench: string;
  /** median reasoning tokens per answer: [this model, its base] */
  tokens: [number, number];
  /** accuracy in percent: [this model, its base] */
  acc: [number, number];
}

/** a small second exhibit: bars on one scale, each with its value as the card prints it */
export interface Extra {
  title: string;
  /** what one bar measures, said once above the bars */
  unit: string;
  groups: { label: string; bars: { who: string; value: number; text: string; ours?: boolean }[] }[];
  max: number;
  note: string;
}

export interface Measure {
  /** the model the rows are measured against, and its name in a column head */
  against: { name: string; short: string; href: string };
  /** what the model is made from, if not the model it is measured against */
  from?: { name: string; href: string };
  ours: string;
  /** decimals the card prints its accuracies with */
  digits: number;
  facts: { k: string; v: string }[];
  weights: { label: string; size: string; href: string }[];
  rows: Bench[];
  /** the whole panel in one row, where the card pools it */
  pooled?: Bench & { bench: string };
  /** how the rows were measured, in one or two sentences */
  panel: string;
  /** the one number a room under the map can carry, with its context */
  headline?: { figure: string; text: string; then: string };
  extra?: Extra;
  /** a picture of what training changed, where the card counts it */
  changed?: { changed: number; total: number; text: string };
}

const HF = 'https://huggingface.co/';

export const MEASURES: Record<string, Measure> = {
  'kvark-sparkle-2-0-35b-a3b': {
    against: { name: 'Qwen4-35B-A3B', short: 'Qwen4', href: `${HF}Qwen/Qwen4-35B-A3B` },
    ours: 'Sparkle 2.0',
    digits: 2,
    facts: [
      { k: 'Made from', v: 'Qwen4-35B-A3B, architecture unchanged' },
      { k: 'Size', v: '35.0B language model, about 3B active per token; 56.8B in all with its n-gram table, MTP head and vision encoder' },
      { k: 'Layers', v: '40: 30 Gated DeltaNet and 10 sparse attention; 256 experts, 8 active per token' },
      { k: 'Context', v: '1,048,576 tokens' },
      { k: 'Licence', v: 'Apache 2.0' },
    ],
    weights: [
      { label: 'BF16', size: '113.7 GB', href: `${HF}Egzakta/Kvark-Sparkle-2.0-35B-A3B` },
      { label: 'FP8', size: '60.2 GB', href: `${HF}Egzakta/Kvark-Sparkle-2.0-35B-A3B-FP8` },
      { label: 'GGUF', size: '32.4 to 49.9 GB', href: `${HF}Egzakta/Kvark-Sparkle-2.0-35B-A3B-GGUF` },
    ],
    rows: [
      { bench: 'GPQA Diamond', tokens: [321, 1826], acc: [81.25, 75.0] },
      { bench: 'MMLU-Pro', tokens: [91, 179], acc: [81.25, 84.38] },
      { bench: 'IFEval (strict)', tokens: [267, 431], acc: [87.5, 87.5] },
      { bench: 'Tool calling (BFCL format)', tokens: [22.5, 29.5], acc: [68.75, 65.63] },
      { bench: 'FinanceBench', tokens: [138, 173], acc: [62.5, 68.75] },
      { bench: 'FRAMES', tokens: [125, 192], acc: [62.5, 71.88] },
      { bench: 'AIME 2025 + 2026', tokens: [3063, 2829], acc: [84.0, 88.0] },
      { bench: 'HMMT Feb 2025 + 2026', tokens: [6195, 10531], acc: [71.88, 68.75] },
      { bench: 'F2 hard planning', tokens: [8564, 9943], acc: [68.75, 78.13] },
      { bench: 'LiveCodeBench v6', tokens: [1130, 3254], acc: [50.0, 50.0] },
    ],
    pooled: { bench: 'All 313 problems', tokens: [259, 487], acc: [71.57, 73.48] },
    panel:
      'The held-out panel: 313 problems from 10 benchmarks, run once on the chosen checkpoint and on the base model, both in FP8 with thinking on. Every accuracy difference is inside its 95% interval; pooled, −1.92 points (−5.8 to +2.2).',
    headline: {
      figure: '46.8%',
      text: 'fewer reasoning tokens at the median than Qwen4-35B-A3B, on 313 held-out problems.',
      then: '71.6% answered correctly, against 73.5%.',
    },
    changed: {
      changed: 130,
      total: 1466,
      text: 'Training changed 130 of the 1,466 tensors: the attention projections. Every other tensor is byte-identical to Qwen4-35B-A3B, the experts, the vision encoder and the MTP head included.',
    },
  },

  'kvark-sparkle-1-1-27b': {
    against: { name: 'Qwen3.8-27B', short: 'Qwen3.8', href: `${HF}Qwen/Qwen3.8-27B` },
    from: { name: 'Kvark-Sparkle-1.0-27B', href: '/models/#kvark-sparkle-1-0-27b' },
    ours: 'Sparkle 1.1',
    digits: 1,
    facts: [
      { k: 'Made from', v: 'Kvark-Sparkle-1.0-27B, trained further for document work' },
      { k: 'Size', v: '27.8B parameters' },
      { k: 'Layers', v: '64: 48 linear attention and 16 full attention' },
      { k: 'Context', v: '262,144 tokens' },
      { k: 'Licence', v: 'Apache 2.0' },
    ],
    weights: [
      { label: 'BF16', size: '55.6 GB', href: `${HF}Egzakta/Kvark-Sparkle-1.1-27B` },
      { label: 'FP8', size: '30.9 GB', href: `${HF}Egzakta/Kvark-Sparkle-1.1-27B-FP8` },
      { label: 'GGUF', size: '15.3 to 54.7 GB', href: `${HF}Egzakta/Kvark-Sparkle-1.1-27B-GGUF` },
    ],
    rows: [
      { bench: 'GPQA Diamond', tokens: [4471, 7670], acc: [88.3, 88.8] },
      { bench: 'AIME 2026', tokens: [8732, 14822], acc: [92.5, 95.8] },
      { bench: 'HMMT Feb 2025 + 2026', tokens: [13540, 21182], acc: [88.1, 86.1] },
      { bench: 'LiveCodeBench, newest', tokens: [8607, 15276], acc: [86.0, 82.0] },
      { bench: 'IFEval (strict)', tokens: [646, 695], acc: [91.1, 90.8] },
      { bench: 'MMLU-Pro', tokens: [518, 708], acc: [84.0, 83.6] },
      { bench: 'FRAMES', tokens: [644, 1228], acc: [69.8, 70.6] },
    ],
    panel:
      'Against Qwen3.8-27B in the same harness: FP8 weights, thinking on, a 64k-token cap, the same prompts and sampling. No accuracy difference is statistically significant.',
    extra: {
      title: 'Document work',
      unit: 'GroundedWork, percent',
      groups: [
        {
          label: 'Document Q&A, judged',
          bars: [
            { who: 'Sparkle 1.0', value: 86.2, text: '86.2' },
            { who: 'Sparkle 1.0 with the stop rule', value: 89.5, text: '89.5' },
            { who: 'Sparkle 1.1 with the stop rule', value: 91.0, text: '91.0', ours: true },
          ],
        },
        {
          label: 'Answer not in the documents, correctly declined',
          bars: [
            { who: 'Sparkle 1.0', value: 36, text: '36%' },
            { who: 'Sparkle 1.0 with the stop rule', value: 74, text: '74%' },
            { who: 'Sparkle 1.1 with the stop rule', value: 91.5, text: '91.5%', ours: true },
          ],
        },
      ],
      max: 100,
      note: 'GroundedWork is Egzakta’s agentic RAG benchmark: search and read tools over public Serbian documents, answers judged against gold answers, each question run three times.',
    },
  },

  'kvark-sparkle-1-0-27b': {
    against: { name: 'Qwen3.8-27B', short: 'Qwen3.8', href: `${HF}Qwen/Qwen3.8-27B` },
    ours: 'Sparkle 1.0',
    digits: 1,
    facts: [
      { k: 'Made from', v: 'Qwen3.8-27B, architecture unchanged' },
      { k: 'Size', v: '27.8B parameters' },
      { k: 'Layers', v: '64: 48 linear attention and 16 full attention' },
      { k: 'Context', v: '262,144 tokens' },
      { k: 'Licence', v: 'Apache 2.0' },
    ],
    weights: [
      { label: 'BF16', size: '52 GB', href: `${HF}Egzakta/Kvark-Sparkle-1.0-27B` },
      { label: 'FP8', size: '29 GB', href: `${HF}Egzakta/Kvark-Sparkle-1.0-27B-FP8` },
      { label: 'GGUF', size: '15.3 to 29.0 GB', href: `${HF}Egzakta/Kvark-Sparkle-1.0-27B-GGUF` },
    ],
    rows: [
      { bench: 'GPQA Diamond', tokens: [3122, 7854], acc: [89.3, 89.4] },
      { bench: 'AIME 2025 + 2026', tokens: [5502, 14318], acc: [93.3, 94.0] },
      { bench: 'LiveCodeBench v6', tokens: [6664, 19950], acc: [82.7, 77.3] },
      { bench: 'IFEval (strict)', tokens: [470, 714], acc: [91.3, 92.4] },
      { bench: 'MMLU-Pro', tokens: [429, 727], acc: [83.3, 84.0] },
    ],
    panel:
      'Against Qwen3.8-27B: FP8 weights, thinking on, a 64k-token cap and the same prompts, several seeds per item. Differences are paired over items, with 95% bootstrap intervals.',
    extra: {
      title: 'Time to answer',
      unit: 'median seconds per answer, one user on one H200',
      groups: [
        {
          label: 'Median time per answer',
          bars: [
            { who: 'Sparkle 1.0, with MTP', value: 13.7, text: '13.7 s', ours: true },
            { who: 'Qwen3.8-27B, with MTP', value: 28.1, text: '28.1 s' },
            { who: 'Qwen3.8-27B, without MTP', value: 49.1, text: '49.1 s' },
          ],
        },
      ],
      max: 49.1,
      note: 'Measured with vLLM 0.30 and FP8 weights on 20 fixed questions (10 GPQA Diamond, 10 LiveCodeBench), one request at a time, thinking on.',
    },
  },
};

/** the cut in a row, as the cards print it: "−60%", or "+8%" where the model used more */
export function cut([ours, base]: [number, number]): string {
  const c = Math.round((1 - ours / base) * 100);
  return c >= 0 ? `−${c}%` : `+${-c}%`;
}

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
export const num = (n: number) => nf.format(n);
/** accuracy as the card prints it: two decimals where the card has them */
export const pct = (n: number, digits: number) => n.toFixed(digits);
