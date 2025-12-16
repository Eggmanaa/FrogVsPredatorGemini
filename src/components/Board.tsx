import { useRef } from 'react'
import { Group } from 'three'
import * as THREE from 'three'
import { useGameStore } from '../store'

const HEX_SIZE = 1.6
const GRID_RADIUS = 4

// Convert axial to pixel (Pointy topped)
function hexToPixel(q: number, r: number) {
    const x = HEX_SIZE * Math.sqrt(3) * (q + r / 2)
    const z = HEX_SIZE * (3 / 2) * r
    return [x, 0, z] as const
}

// Map generation
const hexes: { q: number; r: number; type: 'Water' | 'Land' | 'Den' }[] = []
for (let q = -GRID_RADIUS; q <= GRID_RADIUS; q++) {
    const r1 = Math.max(-GRID_RADIUS, -q - GRID_RADIUS)
    const r2 = Math.min(GRID_RADIUS, -q + GRID_RADIUS)
    for (let r = r1; r <= r2; r++) {
        const dist = (Math.abs(q) + Math.abs(q + r) + Math.abs(r)) / 2
        let type: 'Water' | 'Land' | 'Den' = 'Land'

        // Central pond approximation
        if (dist <= 1) type = 'Water'
        else if (dist === 2 && (q === 0 || r === 0 || q === -r)) type = 'Water' // Extended fingers?

        // Dens at corners?
        if (dist === 4) {
            // Just marking corners as Dens for now
            // Corners are where one coord is +/- 4 and others are 0 or +/-4
            // For now, default land
        }

        hexes.push({ q, r, type })
    }
}

export function Board() {
    const groupRef = useRef<Group>(null)
    const { selectedFrogId, selectedPredatorId, moveFrog, movePredator } = useGameStore()

    const handleHexClick = (q: number, r: number) => {
        if (selectedFrogId) {
            moveFrog(selectedFrogId, q, r)
        } else if (selectedPredatorId) {
            movePredator(selectedPredatorId, q, r)
        }
    }

    return (
        <group ref={groupRef}>
            {hexes.map((hex) => {
                const [x, y, z] = hexToPixel(hex.q, hex.r)
                return (
                    <mesh
                        key={`${hex.q},${hex.r}`}
                        position={[x, y, z]}
                        rotation={[-Math.PI / 2, 0, 0]} // Rotate to lie flat? No, cylinder default is y-up.
                        onClick={(e) => {
                            e.stopPropagation()
                            handleHexClick(hex.q, hex.r)
                        }}
                    // Cylinder: radiusTop, radiusBottom, height, segments
                    // Pointy topped hex is just a cylinder with 6 segments rotated 30 degrees (PI/6)
                    >
                        <cylinderGeometry args={[HEX_SIZE * 0.95, HEX_SIZE * 0.95, 0.2, 6]} />
                        <meshStandardMaterial
                            color={hex.type === 'Water' ? '#4da6ff' : hex.type === 'Den' ? '#8B4513' : '#7ec850'}
                            roughness={0.8}
                        />
                        {/* Outline */}
                        <lineSegments position={[0, 0.11, 0]}>
                            <edgesGeometry args={[new THREE.CylinderGeometry(HEX_SIZE * 0.95, HEX_SIZE * 0.95, 0.2, 6)]} />
                            <lineBasicMaterial color="#333" />
                        </lineSegments>
                    </mesh>
                )
            })}
        </group>
    )
}
