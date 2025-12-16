import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { PlayerColor, Position, useGameStore } from '../store'

const HEX_SIZE = 1.6
function hexToPixel(q: number, r: number) {
    const x = HEX_SIZE * Math.sqrt(3) * (q + r / 2)
    const z = HEX_SIZE * (3 / 2) * r
    return [x, 0, z] as const
}

const COLORS: Record<PlayerColor | 'Red' | 'Yellow', string> = {
    Green: '#4ade80',
    Orange: '#fb923c',
    Purple: '#c084fc',
    Yellow: '#facc15',
    Red: '#ef4444',
    Predator: '#000000', // Should not happen directly
}

export function Frog({ color, position, id }: { color: PlayerColor; position: Position | 'den' | 'dead'; id: string }) {
    const meshRef = useRef<THREE.Group>(null)
    const { selectFrog, selectedFrogId } = useGameStore()
    const isSelected = selectedFrogId === id
    const [hovered, setHovered] = useState(false)

    // Animation: Bobbing + Hover scale
    useFrame(({ clock }) => {
        if (meshRef.current) {
            // Bobbing logic
            const yOffset = Math.sin(clock.getElapsedTime() * 3) * 0.05
            // Target scale based on selection/hover
            const targetScale = isSelected ? 1.2 : (hovered ? 1.1 : 1)

            // Lerp position relative to base
            meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, 0.4 + yOffset + (isSelected ? 0.3 : 0), 0.1)

            // Lerp scale
            meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1)

            // Rotate slightly when selected
            if (isSelected) {
                meshRef.current.rotation.y += 0.02
            } else {
                meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, 0, 0.1)
            }
        }
    })

    if (position === 'dead') return null
    // TODO: Handle 'den' position visuals separately roughly off-board

    let x = 0, z = 0
    if (position === 'den') {
        const OFFSET = 6.5 // Slightly closer to board
        if (color === 'Green') { x = -OFFSET; z = -OFFSET }
        else if (color === 'Orange') { x = OFFSET; z = -OFFSET }
        else if (color === 'Purple') { x = -OFFSET; z = OFFSET }
        else { x = OFFSET; z = OFFSET }
    } else {
        [x, , z] = hexToPixel(position.q, position.r)
    }

    return (
        <group
            position={[x, 0.4, z]}
            ref={meshRef}
            onClick={(e) => {
                e.stopPropagation()
                selectFrog(id)
            }}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onPointerMissed={() => selectFrog(null)}
        >
            {/* Selection Ring */}
            {isSelected && (
                <mesh position={[0, -0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[0.5, 0.6, 64]} />
                    <meshBasicMaterial color="white" opacity={0.8} transparent />
                </mesh>
            )}

            {/* Body - Translucent Glassy Material */}
            <mesh castShadow receiveShadow>
                <dodecahedronGeometry args={[0.45, 0]} />
                <meshPhysicalMaterial
                    color={COLORS[color]}
                    transmission={0.85} // Glass-like transmission
                    opacity={1}
                    metalness={0.1}
                    roughness={0.05} // Very smooth
                    ior={1.6} // High refraction like glass/plastic
                    thickness={1.5} // Volume thickness
                    attenuationColor={COLORS[color]} // Color tint inside
                    attenuationDistance={1}
                    clearcoat={1} // Shiny coating
                    clearcoatRoughness={0}
                />
            </mesh>
            {/* Eyes - Pop out more */}
            <mesh position={[0.2, 0.25, 0.15]} castShadow>
                <sphereGeometry args={[0.16]} />
                <meshStandardMaterial color="white" roughness={0.2} />
            </mesh>
            <mesh position={[-0.2, 0.25, 0.15]} castShadow>
                <sphereGeometry args={[0.16]} />
                <meshStandardMaterial color="white" roughness={0.2} />
            </mesh>
            <mesh position={[0.22, 0.3, 0.28]}>
                <sphereGeometry args={[0.06]} />
                <meshStandardMaterial color="black" />
            </mesh>
            <mesh position={[-0.22, 0.3, 0.28]}>
                <sphereGeometry args={[0.06]} />
                <meshStandardMaterial color="black" />
            </mesh>
        </group>
    )
}

export function PredatorToken({ type, position, id }: { type: 'Red' | 'Yellow'; position: Position; id: string }) {
    const { selectPredator, selectedPredatorId } = useGameStore()
    const isSelected = selectedPredatorId === id

    const [x, , z] = hexToPixel(position.q, position.r)
    return (
        <group
            position={[x, 0.15, z]}
            onClick={(e) => {
                e.stopPropagation()
                selectPredator(id)
            }}
            onPointerMissed={() => selectPredator(null)}
        >
            {/* Selection Ring */}
            {isSelected && (
                <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[0.6, 0.7, 32]} />
                    <meshBasicMaterial color="white" />
                </mesh>
            )}
            <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.6, 0.6, 0.2, 32]} />
                <meshStandardMaterial color={COLORS[type]} />
            </mesh>
            {/* Icon/Symbol on top */}
            <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.3, 0.4, 32]} />
                <meshBasicMaterial color="#333" />
            </mesh>
        </group>
    )
}

export function TadpoleDice({ count, position, color }: { count: number; position: Position; color: PlayerColor }) {
    const [x, , z] = hexToPixel(position.q, position.r)
    return (
        <group position={[x, 0.4, z]}>
            <mesh castShadow receiveShadow>
                <boxGeometry args={[0.6, 0.6, 0.6]} />
                <meshStandardMaterial color="white" />
            </mesh>
            <Text
                position={[0, 0, 0.31]}
                color={COLORS[color]}
                fontSize={0.4}
                fontWeight="bold"
            >
                {count}
            </Text>
        </group>
    )
}
