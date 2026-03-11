import './app.css'
import { Application } from '@pixi/react'
import { BaseRepairDialog } from './features/BaseRepairDialog'
import { ControlsHud } from './features/ControlsHud'
import { PopulationPyramid } from './features/PopulationPyramid'
import { ResourceHud } from './features/ResourceHud'
import { SquadConscriptDialog } from './features/SquadConscriptDialog'
import { GameScene } from './pixi/GameScene'

export const App = () => {
  return (
    <div className="fixed inset-0">
      <div className="absolute left-2 top-2 z-10 flex flex-col gap-2">
        <ResourceHud />
        <ControlsHud />
      </div>
      <div className="absolute right-2 top-2 z-10">
        <PopulationPyramid />
      </div>
      <Application
        autoDensity
        resizeTo={window}
        className="block w-full h-full"
      >
        <GameScene />
      </Application>
      <BaseRepairDialog />
      <SquadConscriptDialog />
    </div>
  )
}
