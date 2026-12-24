let proPromise = null;
let javaPromise = null;
let jsPromise = null;
let allGeneratorsPromise = null;

export function ensureProModules() {
  if (!proPromise) {
    proPromise = import('./proModulesLoader.js');
  }
  return proPromise;
}

export async function ensureLanguageModules(language = 'python', { proMode = false } = {}) {
  const tasks = [];
  if (language === 'java') {
    if (!javaPromise) javaPromise = import('./javaModulesLoader.js');
    tasks.push(javaPromise);
  } else if (language === 'javascript') {
    if (!jsPromise) jsPromise = import('./jsModulesLoader.js');
    tasks.push(jsPromise);
  }
  if (proMode) {
    tasks.push(ensureProModules());
  }
  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
}

/**
 * Ensures Python, JavaScript, Java, and the cross-language Polyglot Bridge generators
 * are all loaded so any single workspace emits all 3 target languages simultaneously.
 */
export async function ensureAllLanguageGenerators({ proMode = false } = {}) {
  if (!javaPromise) javaPromise = import('./javaModulesLoader.js');
  if (!jsPromise) jsPromise = import('./jsModulesLoader.js');

  const tasks = [javaPromise, jsPromise];
  if (proMode) {
    tasks.push(ensureProModules());
  }
  await Promise.all(tasks);

  if (!allGeneratorsPromise) {
    allGeneratorsPromise = import('../generators/polyglotBridge.js').then((mod) => {
      mod.installPolyglotBridgeGenerators?.();
      return mod;
    });
  }
  await allGeneratorsPromise;
}
