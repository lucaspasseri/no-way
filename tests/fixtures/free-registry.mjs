import { selectedModels } from '../../scripts/openrouter.mjs';

export const fixtureRegistry = {
  select() {
    const models = selectedModels();
    return { models, discovered: models, confirmed: [], expires: Date.now() + 60000,
      eligible: models.map(model => ({ model, tag: 'fixture', input: 100000, context: 100000, output: 8000 })) };
  },
  observe() {},
  invalidate() {},
};
