
import { EffectComposer, Noise, Outline, HueSaturation, Scanline, Bloom, ColorDepth } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { useAbyssStore } from '../store/useAbyssStore';

import { Submarine } from './Submarine';
import { OceanFloor } from './OceanFloor';
import { WaterEffects } from './WaterEffects';
import { MarineLife } from './MarineLife';
import { PollutionSystem } from './PollutionSystem';
import { ExpandedMarineLife } from './ExpandedMarineLife';
import { FishSchools } from './FishSchools';
import { CameraControls } from './CameraControls';
import { WASDController } from './WASDController';
import { WorldBoundaries } from './WorldBoundaries';
import { OceanFloorDecoration } from './OceanFloorDecoration';
import { SmallSeaLife } from './SmallSeaLife';
import { BioluminescentLife } from './BioluminescentLife';
import { Shipwreck } from './Shipwreck';
import { CrashedPlane } from './CrashedPlane';
import { AmbientLife } from './AmbientLife';
import { RegionAmbience } from './RegionAmbience';
import { HydrothermalVents } from './HydrothermalVents';

export function OceanScene() {
  const visionMode = useAbyssStore(s => s.visionMode);
  
  return (
    <>
      <RegionAmbience />
      <directionalLight position={[0, 100, 0]} color="#ffffff" intensity={0.2} />
      
      <CameraControls />
      <WASDController />
      <Submarine />
      <OceanFloor />
      <WorldBoundaries />
      <OceanFloorDecoration />
      <SmallSeaLife />
      <BioluminescentLife />
      <Shipwreck />
      <CrashedPlane />
      <HydrothermalVents />
      <WaterEffects />
      <MarineLife />
      <ExpandedMarineLife />
      <FishSchools />
      <AmbientLife />
      <PollutionSystem />
      
      {visionMode === 'sonar' && (
        <EffectComposer>
          <Scanline blendFunction={BlendFunction.OVERLAY} density={1.5} />
          <HueSaturation saturation={-1} />
          <ColorDepth blendFunction={BlendFunction.NORMAL} bits={16} />
          <Noise opacity={0.3} />
        </EffectComposer>
      )}
      
      {visionMode === 'thermal' && (
        <EffectComposer>
          <HueSaturation hue={3} saturation={2} />
          <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} intensity={2.5} />
        </EffectComposer>
      )}
      
      {visionMode === 'nightvision' && (
        <EffectComposer>
          <HueSaturation hue={1.8} saturation={1} />
          <Noise opacity={0.6} />
          <Scanline blendFunction={BlendFunction.OVERLAY} density={1} />
        </EffectComposer>
      )}
      
      {visionMode === 'ai' && (
        <EffectComposer>
          <Outline edgeStrength={3} pulseSpeed={0} visibleEdgeColor={0x00E5FF} hiddenEdgeColor={0x00E5FF} />
          <Bloom luminanceThreshold={0.5} intensity={1} />
        </EffectComposer>
      )}
      
      {visionMode === 'normal' && (
        <EffectComposer>
          <Bloom luminanceThreshold={0.8} luminanceSmoothing={0.1} intensity={0.5} />
        </EffectComposer>
      )}
    </>
  );
}
