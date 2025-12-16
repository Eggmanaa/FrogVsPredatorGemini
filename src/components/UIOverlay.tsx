import { useGameStore } from '../store'
import clsx from 'clsx'

export function UIOverlay() {
    const {
        round, activePlayer, turnPhase, dice,
        rollDice, assignDice
    } = useGameStore()

    const frogs = useGameStore(state => state.frogs)

    return (
        <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between">
            {/* Top Bar */}
            <div className="flex justify-between items-start">
                <div className="bg-black/50 backdrop-blur-md p-4 rounded-xl text-white border border-white/10">
                    <h2 className="text-xl font-bold text-green-400">Round {round}/8</h2>
                    <p className="text-sm opacity-80">Current Turn: <span className="font-bold" style={{ color: activePlayer === 'Green' ? '#4ade80' : '#fb923c' }}>{activePlayer}</span></p>
                    <p className="text-xs mt-1 uppercase tracking-wider text-slate-300">Phase: {turnPhase}</p>
                </div>

                <div className="bg-black/50 backdrop-blur-md p-4 rounded-xl text-white border border-white/10">
                    <h3 className="font-bold mb-2">My Frogs</h3>
                    <div className="flex gap-2">
                        {frogs.filter(f => f.color === activePlayer).map(f => (
                            <div key={f.id} className="w-8 h-8 rounded-full bg-green-400/20 border border-green-400 flex items-center justify-center">
                                🐸
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="flex justify-center items-end gap-4 pointer-events-auto">
                <div className="bg-black/60 backdrop-blur-lg p-6 rounded-2xl flex flex-col items-center gap-4 border border-white/10 shadow-xl transition-all">

                    {turnPhase === 'ROLL' && (
                        <button
                            onClick={rollDice}
                            className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-8 rounded-full shadow-lg transition-all transform hover:scale-105 active:scale-95"
                        >
                            Roll Dice
                        </button>
                    )}

                    {turnPhase === 'ASSIGN' && (
                        <div className="flex flex-col items-center gap-2">
                            <p className="text-white font-bold mb-2">Select Movement Die</p>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => assignDice(0)}
                                    className={clsx(
                                        "w-16 h-16 bg-white rounded-xl shadow-inner flex items-center justify-center text-4xl font-bold text-slate-800 hover:bg-emerald-100 ring-4 ring-transparent hover:ring-emerald-500 transition-all"
                                    )}
                                >
                                    {dice[0]}
                                </button>
                                <button
                                    onClick={() => assignDice(1)}
                                    className={clsx(
                                        "w-16 h-16 bg-white rounded-xl shadow-inner flex items-center justify-center text-4xl font-bold text-slate-800 hover:bg-emerald-100 ring-4 ring-transparent hover:ring-emerald-500 transition-all"
                                    )}
                                >
                                    {dice[1]}
                                </button>
                            </div>
                        </div>
                    )}

                    {(turnPhase !== 'ROLL' && turnPhase !== 'ASSIGN' && turnPhase !== 'COMBAT') && (
                        <div className="flex gap-4">
                            <div className="flex flex-col items-center">
                                <span className="text-white text-xs mb-1">Move</span>
                                <div className="w-16 h-16 bg-emerald-100 rounded-xl shadow-inner flex items-center justify-center text-4xl font-bold text-emerald-800 border-4 border-emerald-500">
                                    {useGameStore(s => s.selectedMovementDie)}
                                </div>
                            </div>
                            <div className="flex flex-col items-center opacity-75">
                                <span className="text-white text-xs mb-1">Predator</span>
                                <div className="w-16 h-16 bg-red-100 rounded-xl shadow-inner flex items-center justify-center text-4xl font-bold text-red-800 border-4 border-red-500">
                                    {useGameStore(s => s.selectedPredatorDie)}
                                </div>
                            </div>
                        </div>
                    )}

                    {turnPhase === 'MOVE_PREDATOR' && (
                        <div className="text-white text-center">
                            <p className="font-bold mb-2 text-red-400">Predator Phase</p>
                            <p className="text-xs max-w-xs">Select the predator closest to a moved frog and move it.</p>
                            <button
                                onClick={() => useGameStore.getState().endTurn()}
                                className="mt-2 text-xs opacity-50 hover:opacity-100 underline"
                            >
                                Skip Predator (Debug)
                            </button>
                        </div>
                    )}

                    {turnPhase === 'COMBAT' && (
                        <div className="flex flex-col items-center gap-2 animate-pulse">
                            <h3 className="text-2xl font-black text-red-500 uppercase tracking-widest drop-shadow-lg">Combat!</h3>

                            {!useGameStore(s => s.combatState?.result) || useGameStore(s => s.combatState?.result) === 'pending' ? (
                                <button
                                    onClick={() => useGameStore.getState().resolveCombat()}
                                    className="bg-red-600 hover:bg-red-500 text-white font-bold py-3 px-8 rounded-full shadow-lg border-2 border-red-400"
                                >
                                    Reflex Roll!
                                </button>
                            ) : (
                                <div className="flex flex-col items-center gap-2">
                                    <div className="flex gap-4 mb-2">
                                        <div className="bg-red-900 border border-red-500 p-2 rounded text-center">
                                            <div className="text-xs text-red-300">Attack</div>
                                            <div className="text-2xl font-bold text-white">{useGameStore(s => s.combatState?.attackRoll)}</div>
                                        </div>
                                        <div className="bg-green-900 border border-green-500 p-2 rounded text-center">
                                            <div className="text-xs text-green-300">Defense</div>
                                            <div className="text-2xl font-bold text-white">{useGameStore(s => s.combatState?.defenseRoll)}</div>
                                        </div>
                                    </div>
                                    <p className="text-white font-bold text-lg">
                                        {useGameStore(s => s.combatState?.result) === 'frog_died' ? '☠️ Frog Eaten!' : '🛡️ Safe!'}
                                    </p>
                                    <button
                                        onClick={() => useGameStore.getState().acknowledgeCombatResult()}
                                        className="bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-6 rounded-full mt-2"
                                    >
                                        Continue
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                </div>
            </div>

            {/* Insect Stash (Corner) - NOW TADPOLE STASH */}
            <div className="absolute bottom-6 right-6 bg-amber-900/80 backdrop-blur-sm p-4 rounded-full w-24 h-24 flex flex-col items-center justify-center border-4 border-amber-700 shadow-2xl">
                <span className="text-3xl">🌰</span>
                <span className="text-white font-bold">
                    x {useGameStore(s => s.tadpoles.find(t => t.color === s.activePlayer && t.position === 'waiting')?.count || 0)}
                </span>
                <span className="text-[10px] text-amber-200">Tadpoles</span>
            </div>

            {/* Spawn Notification */}
            {dice[0] === dice[1] && turnPhase === 'ASSIGN' && (
                <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 animate-bounce bg-yellow-400 text-black font-bold px-6 py-2 rounded-full shadow-xl border-2 border-white">
                    Doubles! Tadpole Spawned!
                </div>
            )}
            {/* Game Over Modal */}
            {useGameStore(s => s.gameStatus) === 'finished' && (
                <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-50 pointer-events-auto">
                    <div className="bg-slate-900 border-4 border-amber-500 rounded-2xl p-8 max-w-md w-full text-center shadow-2xl animate-bounce-in">
                        <h1 className="text-4xl font-black text-amber-500 mb-2 uppercase tracking-widest">Game Over</h1>
                        <p className="text-white text-xl mb-6">
                            Winner: <span className="font-bold text-green-400 text-2xl ml-2">{useGameStore.getState().winner}</span>
                        </p>

                        <div className="flex justify-center">
                            <button
                                onClick={() => useGameStore.getState().restartGame()}
                                className="bg-amber-600 hover:bg-amber-500 text-white font-bold py-4 px-10 rounded-full shadow-[0_0_20px_rgba(245,158,11,0.5)] transition-all transform hover:scale-105 active:scale-95 text-lg"
                            >
                                Play Again
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
