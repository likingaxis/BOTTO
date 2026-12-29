import type { TakesQuestionPrivate } from './server.js'

export function loadDemoTakesQuestions(): TakesQuestionPrivate[] {
  return [
    {
      id: 'takes-demo-01',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      statement: 'La pizza con l’ananas non è così terribile come si dice.',
      isGuestSubmitted: false,
    },
    {
      id: 'takes-demo-02',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      statement: 'I messaggi vocali più lunghi di 1 minuto dovrebbero essere vietati per legge.',
      isGuestSubmitted: false,
    },
    {
      id: 'takes-demo-03',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      statement: 'Il pandoro è oggettivamente superiore al panettone.',
      isGuestSubmitted: false,
    },
  ]
}
