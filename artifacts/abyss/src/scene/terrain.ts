export function getTerrainHeight(worldX: number, worldZ: number): number {
  const geomX = worldX;
  const geomY = -worldZ;
  
  let h = Math.sin(geomX * 0.05) * Math.cos(geomY * 0.05) * 5;
  h += Math.sin(geomX * 0.01) * Math.cos(geomY * 0.02) * 15;
  
  if (Math.abs(geomX) < 50) {
    h -= (50 - Math.abs(geomX)) * 0.5;
  }
  
  const distToVent = Math.sqrt(Math.pow(geomX - 80, 2) + Math.pow(geomY - 80, 2));
  if (distToVent < 40) {
    h += (40 - distToVent) * 0.8;
  }
  
  return h - 30;
}
