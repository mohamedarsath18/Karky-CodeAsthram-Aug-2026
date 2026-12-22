let proPromise = null;
let javaPromise = null;
let jsPromise = null;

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
