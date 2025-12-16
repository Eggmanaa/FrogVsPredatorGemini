import { create } from 'zustand'

export type PlayerColor = 'Green' | 'Orange' | 'Purple' | 'Yellow' | 'Predator'

export interface Position {
    q: number
    r: number
}

export interface Frog {
    id: string
    color: PlayerColor
    position: Position | 'den' | 'dead' // 'den' = starting/hibernation
    isParent: boolean // True if it's a frog, false if it's a tadpole group? No, tadpoles are separate.
}

export interface TadpoleGroup {
    id: string
    color: PlayerColor
    position: Position | 'waiting' | 'dead'
    count: number // 1-6
}

export interface Predator {
    id: string
    type: 'Red' | 'Yellow' // Land or Water
    position: Position
}

export type TurnPhase = 'ROLL' | 'ASSIGN' | 'MOVE_FROG' | 'MOVE_PREDATOR' | 'COMBAT' | 'END'

export interface GameState {
    frogs: Frog[]
    tadpoles: TadpoleGroup[]
    predators: Predator[]

    // Game Progress
    round: number
    activePlayer: PlayerColor
    turnPhase: TurnPhase

    // Turn State
    dice: [number, number]
    selectedMovementDie: number | null // Value of the die
    selectedPredatorDie: number | null // Value of the die
    remainingMovement: number
    selectedFrogId: string | null
    piecesMovedThisTurn: string[]
    selectedPredatorId: string | null
    // Combat state
    combatState: {
        attackerId: string
        defenderId: string
        attackRoll: number | null
        defenseRoll: number | null
        result: 'pending' | 'frog_died' | 'predator_died' | 'safe' | null
    } | null

    gameStatus: 'active' | 'finished'
    winner: PlayerColor | 'Draw' | null

    // Actions
    rollDice: () => void
    assignDice: (movementDieIndex: 0 | 1) => void
    selectFrog: (id: string | null) => void
    selectPredator: (id: string | null) => void
    moveFrog: (frogId: string, q: number, r: number) => void
    movePredator: (predatorId: string, q: number, r: number) => void
    resolveCombat: () => void
    acknowledgeCombatResult: () => void
    metamorphose: (tadpoleGroupId: string) => void
    endTurn: () => void
    restartGame: () => void
}

const INITIAL_FROGS: Frog[] = [
    { id: 'p1_f1', color: 'Green', position: 'den', isParent: true },
    { id: 'p2_f1', color: 'Orange', position: 'den', isParent: true },
]
const INITIAL_PREDATORS: Predator[] = [
    { id: 'pred_1', type: 'Red', position: { q: 0, r: -3 } }, // Land predator
    { id: 'pred_2', type: 'Yellow', position: { q: 2, r: 2 } }, // Water predator
]

const PLAYERS: PlayerColor[] = ['Green', 'Orange']

export const useGameStore = create<GameState>((set, get) => ({
    frogs: INITIAL_FROGS,
    tadpoles: [],
    predators: INITIAL_PREDATORS,

    round: 1,
    activePlayer: 'Green',
    turnPhase: 'ROLL',

    dice: [0, 0],
    selectedMovementDie: null,
    selectedPredatorDie: null,
    remainingMovement: 0,
    selectedFrogId: null,

    // New state for predator logic
    piecesMovedThisTurn: [],
    selectedPredatorId: null,
    combatState: null,
    gameStatus: 'active',
    winner: null,

    selectFrog: (id) => set({ selectedFrogId: id, selectedPredatorId: null }),
    selectPredator: (id) => set({ selectedPredatorId: id, selectedFrogId: null }),

    rollDice: () => {
        const d1 = Math.ceil(Math.random() * 6)
        const d2 = Math.ceil(Math.random() * 6)
        const isDoubles = d1 === d2

        // Spawn logic: If doubles, spawn tadpole at den if available?
        // Or just grant extra resource?
        // Let's implement: Doubles = Spawn 1 Tadpole at Den (if empty) or increment stash?
        // For MVP: Doubles = Add to 'tadpoles'

        let newTadpoles = get().tadpoles
        if (isDoubles) {
            const player = get().activePlayer
            // Simple spawn: Create new group or add to existing 'waiting' group
            const existing = newTadpoles.find(t => t.color === player && t.position === 'waiting')
            if (existing) {
                newTadpoles = newTadpoles.map(t => t.id === existing.id ? { ...t, count: Math.min(t.count + 1, 6) } : t)
            } else {
                newTadpoles = [...newTadpoles, { id: `tad_${Date.now()}`, color: player, position: 'waiting', count: 1 }]
            }
        }

        set({
            dice: [d1, d2],
            turnPhase: 'ASSIGN',
            selectedMovementDie: null,
            selectedPredatorDie: null,
            piecesMovedThisTurn: [],
            tadpoles: newTadpoles
        })
    },

    assignDice: (movementDieIndex) => {
        const { dice } = get()
        const movementVal = dice[movementDieIndex]
        const predatorVal = dice[movementDieIndex === 0 ? 1 : 0]

        set({
            selectedMovementDie: movementVal,
            selectedPredatorDie: predatorVal,
            remainingMovement: movementVal,
            turnPhase: 'MOVE_FROG'
        })
    },

    moveFrog: (id, q, r) => {
        const {
            turnPhase, frogs, activePlayer, remainingMovement, piecesMovedThisTurn
        } = get()

        if (turnPhase !== 'MOVE_FROG') return
        const frog = frogs.find(f => f.id === id)
        if (!frog || frog.color !== activePlayer) return
        if (frog.position === 'den' || frog.position === 'dead') return

        const currentQ = frog.position.q
        const currentR = frog.position.r

        const dist = (Math.abs(currentQ - q) + Math.abs(currentR - r) + Math.abs((currentQ + currentR) - (q + r))) / 2

        if (dist !== 1) return
        if (remainingMovement < 1) return

        let cost = 1

        const newPiecesMoved = piecesMovedThisTurn.includes(id) ? piecesMovedThisTurn : [...piecesMovedThisTurn, id]

        set((state) => ({
            frogs: state.frogs.map(f => f.id === id ? { ...f, position: { q, r } } : f),
            remainingMovement: state.remainingMovement - cost,
            piecesMovedThisTurn: newPiecesMoved
        }))

        // Auto-transition to Predator phase if out of movement
        if (remainingMovement - cost <= 0) {
            set({ turnPhase: 'MOVE_PREDATOR' })
        }
    },

    metamorphose: (tadpoleGroupId: string) => {
        const { tadpoles, activePlayer } = get()
        const group = tadpoles.find(t => t.id === tadpoleGroupId)
        if (!group || group.color !== activePlayer || group.position === 'waiting' || group.position === 'dead') return

        // Logic: Consumes group to create Frog?
        // Or consumes 1 count to create Frog?
        // Let's say: Costs 6 tadpoles to make a Frog? 
        // Or simpler: Reaching the "Pond Center" turns into Frog?
        // Let's go with: Any group > 0 size can turn into a frog if at Den? 
        // No, they start at Den (or 'waiting'). 
        // Let's assume: Double-click tadpole to grow if Count >= 3?

        if (group.count >= 3) {
            set(state => ({
                tadpoles: state.tadpoles.filter(t => t.id !== tadpoleGroupId),
                frogs: [...state.frogs, {
                    id: `frog_${Date.now()}`,
                    color: activePlayer,
                    position: group.position as Position,
                    isParent: true
                }]
            }))
        }
    },

    resolveCombat: () => {
        const { combatState } = get()
        if (!combatState) return

        const attackRoll = Math.ceil(Math.random() * 6)
        const defenseRoll = Math.ceil(Math.random() * 6)
        let result: 'frog_died' | 'predator_died' | 'safe' = 'safe'

        if (attackRoll > defenseRoll) {
            result = 'frog_died'
            // Kill frog
            set(state => ({
                frogs: state.frogs.map(f => f.id === combatState.defenderId ? { ...f, position: 'den' } : f)
            }))
        }

        set({
            combatState: {
                ...combatState,
                attackRoll,
                defenseRoll,
                result
            }
        })

        // Auto-end turn after short delay or require click? 
        // Let's require click on "End Combat"
    },

    acknowledgeCombatResult: () => {
        set({
            turnPhase: 'END',
            combatState: null
        })
    },

    movePredator: (id, q, r) => {
        const { turnPhase, predators, selectedPredatorDie, piecesMovedThisTurn, frogs } = get()
        if (turnPhase !== 'MOVE_PREDATOR') return

        // TODO: VALIDATE CLOSEST LOGIC USING piecesMovedThisTurn
        console.log('Moved pieces:', piecesMovedThisTurn)

        const predator = predators.find(p => p.id === id)
        if (!predator) return

        // Validation: Distance matches die? 
        // Actually, predator moves UP TO die value? Or exact? 
        // Rules usually say "Move x spaces". 
        // Let's assume up to selectedPredatorDie value for now, or exact?
        // Rules: "Move the predator... a number of spaces EQUAL TO the value on the Predator Die."

        // For now, let's just teleport for simplicity of implementation step-by-step
        // But we should validate distance.

        const currentQ = predator.position.q
        const currentR = predator.position.r
        const dist = (Math.abs(currentQ - q) + Math.abs(currentR - r) + Math.abs((currentQ + currentR) - (q + r))) / 2

        if (dist > (selectedPredatorDie || 0)) return // Use simple check for now

        // Update position
        set(state => ({
            predators: state.predators.map(p => p.id === id ? { ...p, position: { q, r } } : p),
        }))

        // Check Combat
        const overlappingFrog = frogs.find(f =>
            (f.position as Position).q === q && (f.position as Position).r === r && f.position !== 'den' && f.position !== 'dead'
        )

        if (overlappingFrog) {
            set({
                turnPhase: 'COMBAT',
                combatState: {
                    attackerId: id,
                    defenderId: overlappingFrog.id,
                    attackRoll: null,
                    defenseRoll: null,
                    result: 'pending'
                }
            })
        } else {
            set({ turnPhase: 'END' })
        }
    },



    restartGame: () => {
        set({
            frogs: INITIAL_FROGS,
            tadpoles: [],
            predators: INITIAL_PREDATORS,
            round: 1,
            activePlayer: 'Green',
            turnPhase: 'ROLL',
            dice: [0, 0],
            selectedMovementDie: null,
            selectedPredatorDie: null,
            selectedFrogId: null,
            selectedPredatorId: null,
            piecesMovedThisTurn: [],
            combatState: null,
            gameStatus: 'active',
            winner: null,
            remainingMovement: 0
        })
    },

    endTurn: () => {
        const { activePlayer, round, frogs } = get()
        const nextIdx = (PLAYERS.indexOf(activePlayer) + 1) % PLAYERS.length
        const nextRound = nextIdx === 0 ? round + 1 : round

        // Game Over Check: After Round 8
        if (nextRound > 8) {
            const scores = PLAYERS.reduce((acc, player) => {
                const count = frogs.filter(f => f.color === player && f.position !== 'dead').length
                acc[player] = count
                return acc
            }, {} as Record<PlayerColor, number>)

            let winner: PlayerColor | 'Draw' = 'Draw'
            const p1Score = scores[PLAYERS[0]]
            const p2Score = scores[PLAYERS[1]]

            if (p1Score > p2Score) winner = PLAYERS[0]
            else if (p2Score > p1Score) winner = PLAYERS[1]
            else winner = 'Draw'

            set({
                gameStatus: 'finished',
                winner,
                turnPhase: 'END'
            })
            return
        }

        set({
            activePlayer: PLAYERS[nextIdx],
            round: nextRound,
            turnPhase: 'ROLL',
            dice: [0, 0],
            selectedMovementDie: null,
            selectedPredatorDie: null,
            selectedFrogId: null,
            selectedPredatorId: null,
            piecesMovedThisTurn: [],
            combatState: null
        })
    }
}))
