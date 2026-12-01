// One Minecraft 1.7 NoiseGeneratorImproved octave, in Java RNG draw order.
export function improvedOctave(random) {
  const ox=random.nextDouble()*256, oy=random.nextDouble()*256, oz=random.nextDouble()*256;
  const p=new Uint8Array(512);
  for(let i=0;i<256;i++)p[i]=i;
  for(let i=0;i<256;i++) {
    const j=i+random.nextInt(256-i);
    [p[i],p[j]]=[p[j],p[i]];
    p[i+256]=p[i];
  }
  return {ox,oy,oz,p};
}
