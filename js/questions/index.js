import { fundamentos } from './fundamentos.js';
import { custoCache } from './custo-cache.js';
import { toolCalling } from './tool-calling.js';
import { harness } from './harness.js';
import { contexto } from './contexto.js';
import { memoria } from './memoria.js';
import { evals } from './evals.js';
import { classificadores } from './classificadores.js';
import { rag } from './rag.js';
import { producao } from './producao.js';

export const TOPICS = [fundamentos, custoCache, toolCalling, harness, contexto, memoria, evals, classificadores, rag, producao];

export const ALL_QUESTIONS = TOPICS.flatMap((topic) =>
  topic.questions.map((question) => ({ ...question, topicId: topic.id })),
);
