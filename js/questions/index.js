import { primeirosPassos } from './primeiros-passos.js';
import { fundamentos } from './fundamentos.js';
import { transformers } from './transformers.js';
import { promptEngineering } from './prompt-engineering.js';
import { custoCache } from './custo-cache.js';
import { inferencia } from './inferencia.js';
import { toolCalling } from './tool-calling.js';
import { harness } from './harness.js';
import { multiAgentes } from './multi-agentes.js';
import { contexto } from './contexto.js';
import { memoria } from './memoria.js';
import { rag } from './rag.js';
import { evals } from './evals.js';
import { classificadores } from './classificadores.js';
import { fineTuning } from './fine-tuning.js';
import { systemDesign } from './system-design.js';
import { producao } from './producao.js';

export const TOPICS = [
  primeirosPassos,
  fundamentos,
  transformers,
  promptEngineering,
  custoCache,
  inferencia,
  toolCalling,
  harness,
  multiAgentes,
  contexto,
  memoria,
  rag,
  evals,
  classificadores,
  fineTuning,
  systemDesign,
  producao,
];

export const ALL_QUESTIONS = TOPICS.flatMap((topic) =>
  topic.questions.map((question) => ({ ...question, topicId: topic.id })),
);
