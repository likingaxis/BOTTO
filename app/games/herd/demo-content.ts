import type { HerdQuestionPrivate } from './server.js'

export function loadDemoHerdQuestions(): HerdQuestionPrivate[] {
  return [
    {
      id: 'herd-demo-01',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      variant: 'gregge',
      promptText: 'Un gusto di pizza classico',
      synonyms: {
        'pizza margherita': 'margherita',
        'la margherita': 'margherita',
        'pizza diavola': 'diavola',
      },
    },
    {
      id: 'herd-demo-02',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      variant: 'gemello',
      promptText: 'Una città italiana famosa (punta a una coppia esatta di 2!)',
      synonyms: {},
    },
    {
      id: 'herd-demo-03',
      version: 1,
      language: 'it',
      reviewStatus: 'demo',
      isDemo: true,
      variant: 'gregge',
      promptText: 'Qualcosa che porti sempre in valigia',
      synonyms: {
        'lo spazzolino': 'spazzolino',
        'spazzolino da denti': 'spazzolino',
      },
    },
  ]
}
