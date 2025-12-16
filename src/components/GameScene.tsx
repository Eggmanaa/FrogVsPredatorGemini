import { OrbitControls, Environment, ContactShadows } from '@react-three/drei'
import { Board } from './Board'
import { Frog, PredatorToken, TadpoleDice } from './Pieces'
import { useGameStore } from '../store'

export function GameScene() {
    const frogs = useGameStore((state: any) => state.frogs)
    const predators = useGameStore((state: any) => state.predators)
    const tadpoles = useGameStore((state: any) => state.tadpoles)

    return (
        <>
            <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 2.5} />

            <Environment preset="forest" background blur={0.6} />

            <directionalLight position={[10, 20, 10]} intensity={1.5} castShadow shadow-mapSize={[1024, 1024]} />
            <ambientLight intensity={0.4} />

            <group position={[0, -0.5, 0]}>
                <Board />

                {frogs.map((frog: any) => (
                    <Frog key={frog.id} id={frog.id} color={frog.color} position={frog.position} />
                ))}

                {predators.map((predator: any) => (
                    <PredatorToken key={predator.id} id={predator.id} type={predator.type} position={predator.position} />
                ))}

                {tadpoles.map((group: any) => (
                    <TadpoleDice key={group.id} count={group.count} position={group.position as any} color={group.color} />
                ))}
            </group>

            <ContactShadows position={[0, -0.6, 0]} opacity={0.5} scale={40} blur={2} far={4} />
        </>
    )
}
