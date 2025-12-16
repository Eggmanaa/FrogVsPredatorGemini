import { Canvas } from '@react-three/fiber'
import { GameScene } from './components/GameScene'
import { UIOverlay } from './components/UIOverlay'


function App() {
    return (
        <div className="w-full h-full relative">
            <div className="absolute top-4 left-4 z-10 text-white font-bold text-xl pointer-events-none drop-shadow-md opacity-50">
                FROG VS PREDATOR
            </div>
            <UIOverlay />
            <Canvas shadows camera={{ position: [0, 15, 10], fov: 45 }}>
                <GameScene />
            </Canvas>
        </div>
    )
}

export default App
