import { z } from 'zod'

export const GameIdSchema = z.enum([
  'higher',
  'price',
  'takes',
  'herd',
  'cards',
  'hues',
  'song',
  'cups',
  'year',
  'roll',
  'sketch',
  'age',
  'frames',
])
export const PlayableIdSchema = z.enum([
  'higher',
  'price',
  'takes',
  'herd',
  'hues',
  'song',
  'cups',
  'year',
  'roll',
  'sketch',
  'age',
  'frames',
])
export const IntermezzoVariantSchema = z.enum(['off', 'chests', 'bandSlot'])
export const PartyLengthSchema = z.enum(['short', 'hour'])

export const ModeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('party') }),
  z.object({ kind: z.literal('single'), game: PlayableIdSchema }),
])

export const SessionRequestSchema = z.discriminatedUnion('action', [
  z.object({
    commandId: z.string().min(1).max(128),
    action: z.literal('start'),
    mode: ModeSchema,
    questionCount: z.number().int().min(1).max(20).optional(),
    partyGames: z.array(PlayableIdSchema).min(1).max(12).optional(),
    partyLength: PartyLengthSchema.optional(),
    intermezzo: IntermezzoVariantSchema.optional(),
    comebackBonus: z.boolean().optional(),
    enableFinale: z.boolean().optional(),
  }),
  z.object({
    commandId: z.string().min(1).max(128),
    action: z.literal('resumeSession'),
    sessionId: z.string().min(1).max(128),
  }),
  z.object({
    commandId: z.string().min(1).max(128),
    action: z.literal('rematch'),
    sessionId: z.string().min(1).max(128),
  }),
  z.object({
    commandId: z.string().min(1).max(128),
    action: z.literal('returnToLobby'),
    sessionId: z.string().min(1).max(128),
    purgeMedia: z.boolean().optional(),
  }),
  z.object({
    commandId: z.string().min(1).max(128),
    action: z.literal('renameSession'),
    sessionId: z.string().min(1).max(128),
    label: z.string().max(40),
  }),
  z.object({
    commandId: z.string().min(1).max(128),
    action: z.literal('deleteSession'),
    sessionId: z.string().min(1).max(128),
  }),
  z.object({
    commandId: z.string().min(1).max(128),
    action: z.literal('clearSavedSessions'),
  }),
])

export const PriceAnswerPayloadSchema = z.object({
  cents: z.number().int().min(1).max(100_000_000),
})

export const AnswerSchema = z.object({
  kind: z.literal('answer'),
  game: GameIdSchema,
  sessionId: z.string().min(1).max(128),
  roundId: z.string().min(1).max(128),
  stepId: z.string().min(1).max(128),
  commandId: z.string().min(1).max(128),
  payload: z.unknown(),
})

export const ControlSchema = z.discriminatedUnion('action', [
  z.object({
    kind: z.literal('admin'),
    sessionId: z.string().min(1).max(128),
    commandId: z.string().min(1).max(128),
    expectedRevision: z.number().int().min(0),
    action: z.enum([
      'pause',
      'resume',
      'example',
      'skip',
      'extendReveal10',
      'extend15',
      'finishAtBreak',
      'discardTake',
      'startRound',
    ]),
  }),
  z.object({
    kind: z.literal('admin'),
    sessionId: z.string().min(1).max(128),
    commandId: z.string().min(1).max(128),
    expectedRevision: z.number().int().min(0),
    action: z.literal('muteJokes'),
    value: z.boolean(),
  }),
  z.object({
    kind: z.literal('admin'),
    sessionId: z.string().min(1).max(128),
    commandId: z.string().min(1).max(128),
    expectedRevision: z.number().int().min(0),
    action: z.literal('toggleQr'),
    value: z.boolean(),
  }),
  z.object({
    kind: z.literal('admin'),
    sessionId: z.string().min(1).max(128),
    commandId: z.string().min(1).max(128),
    expectedRevision: z.number().int().min(0),
    action: z.literal('merge'),
    roundId: z.string().min(1).max(128),
    groupIds: z.array(z.string().min(1)).min(2),
  }),
])

export const JoinRequestSchema = z.object({
  color: z.number().int().min(0).max(7).optional(),
  name: z.string().trim().min(1).max(28),
  avatarId: z.string().trim().min(1).max(32),
  selfieUrl: z.string().trim().max(256).nullable().optional(),
  resumeToken: z.string().trim().min(1).max(128).optional(),
  sessionId: z.string().trim().min(1).max(128).optional(),
})

export const GuestTakeSchema = z.object({
  statement: z.string().trim().min(6).max(140),
})

export const RebindRequestSchema = z.object({
  code: z.string().trim().min(4).max(12),
})

export const ClaimRequestSchema = z.object({
  playerId: z.string().trim().min(1).max(128),
  confirmTakeover: z.boolean().optional(),
})

export const SpectatorToggleSchema = z.object({
  spectator: z.boolean(),
})

export const PairRequestSchema = z.object({
  code: z.string().trim().min(1).max(32).optional().default(''),
  adminToken: z.string().trim().min(1).max(128).optional(),
})

export const ResyncRequestSchema = z.object({
  role: z.enum(['tv', 'player', 'admin']),
  sessionId: z.string().trim().min(1).max(128).optional(),
})

export const AudioSignalSchema = z.object({
  sessionId: z.string().min(1).max(128),
  roundId: z.string().min(1).max(128),
  status: z.enum(['started', 'failed']),
})
