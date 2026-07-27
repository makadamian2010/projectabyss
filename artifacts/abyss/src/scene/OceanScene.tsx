
import { EffectComposer, Noise, Outline, HueSaturation, Scanline, Bloom, ColorDepth } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { useAbyssStore } from '../store/useAbyssStore';
import { useQuality } from '../hooks/useQuality';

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
import { SunkenCity } from './SunkenCity';
import { AmbientLife } from './AmbientLife';
import { RegionAmbience } from './RegionAmbience';
import { HydrothermalVents } from './HydrothermalVents';
import { PerformanceMonitor } from './PerformanceMonitor';
import { SpatialAudio } from './SpatialAudio';

export function OceanScene() {
  const visionMode = useAbyssStore(s => s.visionMode);
  const quality = useAbyssStore(s => s.quality);
  const device = useQuality();
  
  return (
    <>
      <PerformanceMonitor />
      <SpatialAudio />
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
      <SunkenCity />
      <HydrothermalVents />
      <WaterEffects />
      <MarineLife />
      <ExpandedMarineLife />
      <FishSchools />
      <AmbientLife />
      <PollutionSystem />
      
      {visionMode === 'sonar' && (
        <EffectComposer multisampling={quality === 'high' ? 8 : 0}>
          <Scanline blendFunction={BlendFunction.OVERLAY} density={1.5} />
          <HueSaturation saturation={-1} />
          {quality !== 'low' ? <ColorDepth blendFunction={BlendFunction.NORMAL} bits={16} /> : <></>}
          {quality === 'high' ? <Noise opacity={0.3} /> : <></>}
        </EffectComposer>
      )}
      
      {visionMode === 'nightvision' && (
        <EffectComposer multisampling={quality === 'high' ? 8 : 0}>
          <HueSaturation hue={1.8} saturation={1} />
          {quality !== 'low' ? <Noise opacity={0.6} /> : <></>}
          <Scanline blendFunction={BlendFunction.OVERLAY} density={1} />
        </EffectComposer>
      )}
      
      {visionMode === 'ai' && (
        <EffectComposer multisampling={quality === 'high' ? 8 : 0}>
          <Outline edgeStrength={3} pulseSpeed={0} visibleEdgeColor={0x00E5FF} hiddenEdgeColor={0x00E5FF} />
          {quality !== 'low' ? <Bloom luminanceThreshold={0.5} intensity={1} resolutionScale={quality === 'high' ? 1 : 0.5} /> : <></>}
        </EffectComposer>
      )}
      
      {visionMode === 'normal' && quality !== 'low' && device.bloomEnabled && (
        <EffectComposer multisampling={quality === 'high' ? 8 : 0}>
          <Bloom luminanceThreshold={0.8} luminanceSmoothing={0.1} intensity={0.5} resolutionScale={quality === 'high' ? 1 : 0.5} />
        </EffectComposer>
      )}
    </>
  );
}
