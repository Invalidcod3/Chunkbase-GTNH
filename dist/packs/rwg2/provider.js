// Direct imports and older pack loaders use the same implementation as workers.
const [{createProvider}, engine, response] = await Promise.all([
  import('./factory.js'), import('./selection.js'), fetch(new URL('./profile.json', import.meta.url)),
]);
if (!response.ok) throw new Error('Cannot load RWG2 Smooth profile');
export const provider = createProvider(engine, await response.json());
