import {createProvider as createRwg2Provider} from '../rwg2/factory.js';

export function createProvider(engine, profile) {
  return createRwg2Provider(engine, profile, new URL('./selection.js', import.meta.url));
}
